<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class ReportsController extends Controller
{
    public function index(Request $request, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $filters = $this->extractFilters($request);
        $data = $this->buildReportData($filters);

        return Inertia::render('Admin/Reports/Index', [
            ...$data,
            'rooms' => Room::orderBy('kode')->get(['id', 'kode', 'nama']),
            'filters' => $filters,
        ]);
    }

    public function exportPdf(Request $request, BookingService $bookingService)
    {
        $bookingService->syncStatuses();

        $filters = $this->extractFilters($request);
        $data = $this->buildReportData($filters);

        ActivityLog::record(
            'export_report_pdf',
            "Mengekspor laporan peminjaman PDF periode {$filters['tanggal_dari']} s/d {$filters['tanggal_sampai']}.",
            $request->user()->id,
            $request
        );

        $viewData = [
            ...$data,
            'filters' => $filters,
            'generatedAt' => now()->format('d/m/Y H:i'),
            'generatedBy' => $request->user()->name,
        ];

        if (class_exists(\Barryvdh\DomPDF\Facade\Pdf::class)) {
            $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('reports.bookings-pdf', $viewData)
                ->setPaper('a4', 'landscape');

            return $pdf->download("laporan-simaru-{$filters['tanggal_dari']}-sd-{$filters['tanggal_sampai']}.pdf");
        }

        return response()
            ->view('reports.bookings-pdf', [...$viewData, 'printMode' => true])
            ->header('Content-Type', 'text/html; charset=UTF-8');
    }

    public function exportExcel(Request $request, BookingService $bookingService): HttpResponse
    {
        $bookingService->syncStatuses();

        $filters = $this->extractFilters($request);
        $data = $this->buildReportData($filters);

        ActivityLog::record(
            'export_report_excel',
            "Mengekspor laporan peminjaman Excel periode {$filters['tanggal_dari']} s/d {$filters['tanggal_sampai']}.",
            $request->user()->id,
            $request
        );

        $filename = "laporan-simaru-{$filters['tanggal_dari']}-sd-{$filters['tanggal_sampai']}.xls";
        $xml = $this->generateSpreadsheetXml($data, $filters);

        return response($xml, 200, [
            'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Cache-Control' => 'max-age=0',
        ]);
    }

    private function extractFilters(Request $request): array
    {
        return [
            'tanggal_dari' => trim((string) $request->query('tanggal_dari', Carbon::today()->startOfMonth()->format('Y-m-d'))),
            'tanggal_sampai' => trim((string) $request->query('tanggal_sampai', Carbon::today()->endOfMonth()->format('Y-m-d'))),
            'room_id' => trim((string) $request->query('room_id', '')),
            'kategori' => trim((string) $request->query('kategori', '')),
            'status' => trim((string) $request->query('status', '')),
        ];
    }

    private function buildReportData(array $filters): array
    {
        $bookings = Booking::with([
            'user:id,name,nrp_nip,kategori',
            'room:id,kode,nama,tipe',
            'dosenPj:id,name,nrp_nip',
            'approver:id,name',
        ])
            ->when($filters['tanggal_dari'] !== '', fn ($q) => $q->whereDate('tanggal', '>=', $filters['tanggal_dari']))
            ->when($filters['tanggal_sampai'] !== '', fn ($q) => $q->whereDate('tanggal', '<=', $filters['tanggal_sampai']))
            ->when($filters['room_id'] !== '', fn ($q) => $q->where('room_id', $filters['room_id']))
            ->when(in_array($filters['kategori'], User::KATEGORI_LIST, true), fn ($q) => $q->whereHas('user', fn ($u) => $u->where('kategori', $filters['kategori'])))
            ->when(in_array($filters['status'], Booking::STATUS_LIST, true), fn ($q) => $q->where('status', $filters['status']))
            ->orderByDesc('tanggal')
            ->orderBy('jam_mulai')
            ->get();

        $summary = [
            'total' => $bookings->count(),
            'disetujui' => $bookings->where('status', Booking::STATUS_DISETUJUI)->count(),
            'selesai' => $bookings->where('status', Booking::STATUS_SELESAI)->count(),
            'menunggu' => $bookings->where('status', Booking::STATUS_MENUNGGU)->count(),
            'ditolak' => $bookings->where('status', Booking::STATUS_DITOLAK)->count(),
            'dibatalkan' => $bookings->where('status', Booking::STATUS_DIBATALKAN)->count(),
            'kedaluwarsa' => $bookings->where('status', Booking::STATUS_KEDALUWARSA)->count(),
        ];

        $byRoom = $bookings
            ->groupBy('room_id')
            ->map(function ($group) {
                $room = $group->first()->room;

                return [
                    'room_id' => $room?->id,
                    'kode' => $room?->kode ?? '-',
                    'nama' => $room?->nama ?? '-',
                    'tipe' => $room?->tipe ?? '-',
                    'total' => $group->count(),
                    'terlaksana' => $group->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])->count(),
                    'ditolak' => $group->where('status', Booking::STATUS_DITOLAK)->count(),
                ];
            })
            ->sortByDesc('total')
            ->values();

        $byKategori = $bookings
            ->groupBy(fn ($b) => $b->user?->kategori ?? 'lainnya')
            ->map(fn ($group, $kategori) => [
                'kategori' => $kategori,
                'total' => $group->count(),
                'terlaksana' => $group->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])->count(),
            ])
            ->sortByDesc('total')
            ->values();

        return [
            'summary' => $summary,
            'byRoom' => $byRoom,
            'byKategori' => $byKategori,
            'bookings' => $bookings,
        ];
    }

    private function generateSpreadsheetXml(array $data, array $filters): string
    {
        $esc = fn ($v) => htmlspecialchars((string) $v, ENT_XML1 | ENT_QUOTES, 'UTF-8');

        $rows = '';
        foreach ($data['bookings'] as $idx => $b) {
            $tanggal = $b->tanggal instanceof Carbon ? $b->tanggal->format('Y-m-d') : (string) $b->tanggal;
            $jam = substr((string) $b->jam_mulai, 0, 5).' - '.substr((string) $b->jam_selesai, 0, 5);
            $rows .= '<Row>'
                .'<Cell><Data ss:Type="Number">'.($idx + 1).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($tanggal).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($jam).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc(($b->room?->kode ?? '').' - '.($b->room?->nama ?? '')).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($b->user?->name ?? '-').'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($b->user?->nrp_nip ?? '-').'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc(ucfirst($b->user?->kategori ?? '-')).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($b->dosenPj?->name ?? '-').'</Data></Cell>'
                .'<Cell><Data ss:Type="Number">'.((int) $b->jumlah_peserta).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($b->keperluan).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc(ucfirst($b->status)).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($b->catatan_admin ?? '-').'</Data></Cell>'
                .'</Row>';
        }

        $roomRows = '';
        foreach ($data['byRoom'] as $r) {
            $roomRows .= '<Row>'
                .'<Cell><Data ss:Type="String">'.$esc($r['kode']).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc($r['nama']).'</Data></Cell>'
                .'<Cell><Data ss:Type="String">'.$esc(str_replace('_', ' ', ucfirst($r['tipe']))).'</Data></Cell>'
                .'<Cell><Data ss:Type="Number">'.((int) $r['total']).'</Data></Cell>'
                .'<Cell><Data ss:Type="Number">'.((int) $r['terlaksana']).'</Data></Cell>'
                .'<Cell><Data ss:Type="Number">'.((int) $r['ditolak']).'</Data></Cell>'
                .'</Row>';
        }

        $periode = $esc("{$filters['tanggal_dari']} s/d {$filters['tanggal_sampai']}");

        return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Title"><Font ss:Bold="1" ss:Size="13"/></Style>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#10253F" ss:Pattern="Solid"/></Style>
 </Styles>
 <Worksheet ss:Name="Detail Peminjaman">
  <Table>
   <Row><Cell ss:StyleID="Title"><Data ss:Type="String">LAPORAN PEMINJAMAN RUANGAN SIMARU PRODI INFORMATIKA</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Periode: {$periode}</Data></Cell></Row>
   <Row/>
   <Row>
    <Cell ss:StyleID="Header"><Data ss:Type="String">No</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Tanggal</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Waktu</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Ruangan</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Peminjam</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">NRP/NIP</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Kategori</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Dosen PJ</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Peserta</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Keperluan</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Status</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Catatan Admin</Data></Cell>
   </Row>
   {$rows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Rekap Per Ruangan">
  <Table>
   <Row><Cell ss:StyleID="Title"><Data ss:Type="String">REKAP PEMINJAMAN PER RUANGAN</Data></Cell></Row>
   <Row/>
   <Row>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Kode</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Nama Ruangan</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Tipe</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Total Pengajuan</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Disetujui/Selesai</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Ditolak</Data></Cell>
   </Row>
   {$roomRows}
  </Table>
 </Worksheet>
</Workbook>
XML;
    }
}
