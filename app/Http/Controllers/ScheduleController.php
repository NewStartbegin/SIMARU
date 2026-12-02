<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Room;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    public function index(Request $request, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $view = in_array($request->query('view'), ['day', 'week'], true) ? $request->query('view') : 'week';
        $dateParam = trim((string) $request->query('date', Carbon::today()->format('Y-m-d')));
        try {
            $anchorDate = Carbon::parse($dateParam)->startOfDay();
        } catch (\Throwable) {
            $anchorDate = Carbon::today();
        }

        $roomId = trim((string) $request->query('room_id', ''));

        if ($view === 'day') {
            $startDate = $anchorDate->copy();
            $endDate = $anchorDate->copy();
        } else {
            $startDate = $anchorDate->copy()->startOfWeek(Carbon::MONDAY);
            $endDate = $startDate->copy()->addDays(6);
        }

        $bookings = Booking::with([
            'room:id,kode,nama,tipe,lokasi,kapasitas',
            'user:id,name,nrp_nip,kategori',
            'dosenPj:id,name',
        ])
            ->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_MENUNGGU, Booking::STATUS_SELESAI])
            ->whereDate('tanggal', '>=', $startDate->format('Y-m-d'))
            ->whereDate('tanggal', '<=', $endDate->format('Y-m-d'))
            ->when($roomId !== '', fn ($q) => $q->where('room_id', $roomId))
            ->orderBy('tanggal')
            ->orderBy('jam_mulai')
            ->get()
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'room_id' => $b->room_id,
                'room' => $b->room,
                'user_name' => $b->user?->name ?? '-',
                'user_kategori' => $b->user?->kategori ?? '-',
                'dosen_pj_name' => $b->dosenPj?->name,
                'tanggal' => $b->tanggal instanceof Carbon ? $b->tanggal->format('Y-m-d') : (string) $b->tanggal,
                'jam_mulai' => substr((string) $b->jam_mulai, 0, 5),
                'jam_selesai' => substr((string) $b->jam_selesai, 0, 5),
                'keperluan' => $b->keperluan,
                'jumlah_peserta' => $b->jumlah_peserta,
                'status' => $b->status,
            ]);

        $days = [];
        $cursor = $startDate->copy();
        while ($cursor->lte($endDate)) {
            $days[] = [
                'date' => $cursor->format('Y-m-d'),
                'day_short' => $cursor->locale('id')->isoFormat('ddd'),
                'day_full' => $cursor->locale('id')->isoFormat('dddd, D MMM YYYY'),
                'day_num' => $cursor->format('d'),
                'is_today' => $cursor->isToday(),
            ];
            $cursor->addDay();
        }

        return Inertia::render('Schedule/Calendar', [
            'view' => $view,
            'anchorDate' => $anchorDate->format('Y-m-d'),
            'startDate' => $startDate->format('Y-m-d'),
            'endDate' => $endDate->format('Y-m-d'),
            'prevDate' => $view === 'day'
                ? $anchorDate->copy()->subDay()->format('Y-m-d')
                : $startDate->copy()->subWeek()->format('Y-m-d'),
            'nextDate' => $view === 'day'
                ? $anchorDate->copy()->addDay()->format('Y-m-d')
                : $startDate->copy()->addWeek()->format('Y-m-d'),
            'days' => $days,
            'rooms' => Room::orderBy('kode')->get(['id', 'kode', 'nama', 'tipe', 'status', 'kapasitas']),
            'bookings' => $bookings,
            'selectedRoomId' => $roomId,
        ]);
    }
}
