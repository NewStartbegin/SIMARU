<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BookingsController extends Controller
{
    public function index(Request $request, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $roomId = $request->query('room_id');
        $kategori = trim((string) $request->query('kategori', ''));
        $tanggalDari = trim((string) $request->query('tanggal_dari', ''));
        $tanggalSampai = trim((string) $request->query('tanggal_sampai', ''));
        $perPageParam = (int) $request->query('per_page', 15);
        $perPage = in_array($perPageParam, [10, 15, 25, 50], true) ? $perPageParam : 15;

        $bookings = Booking::with([
            'user:id,name,nrp_nip,email,kategori,no_hp',
            'room:id,kode,nama,tipe,lokasi,kapasitas,status',
            'dosenPj:id,name,nrp_nip,email,no_hp',
            'approver:id,name,nrp_nip',
        ])
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('keperluan', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('nrp_nip', 'like', "%{$search}%"))
                    ->orWhereHas('room', fn ($r) => $r->where('kode', 'like', "%{$search}%")->orWhere('nama', 'like', "%{$search}%"));
            }))
            ->when(in_array($status, Booking::STATUS_LIST, true), fn ($q) => $q->where('status', $status))
            ->when($roomId, fn ($q) => $q->where('room_id', $roomId))
            ->when(in_array($kategori, User::KATEGORI_LIST, true), fn ($q) => $q->whereHas('user', fn ($u) => $u->where('kategori', $kategori)))
            ->when($tanggalDari !== '', fn ($q) => $q->whereDate('tanggal', '>=', $tanggalDari))
            ->when($tanggalSampai !== '', fn ($q) => $q->whereDate('tanggal', '<=', $tanggalSampai))
            ->orderByRaw("CASE WHEN status = 'menunggu' THEN 0 WHEN status = 'disetujui' THEN 1 ELSE 2 END")
            ->orderByDesc('tanggal')
            ->orderBy('jam_mulai')
            ->paginate($perPage)
            ->withQueryString();

        // Deteksi konflik jadwal hanya untuk pengajuan berstatus menunggu pada halaman saat ini
        $conflictsByBooking = [];
        foreach ($bookings->items() as $item) {
            if ($item->status === Booking::STATUS_MENUNGGU) {
                $itemConflicts = $bookingService->findApprovedConflicts(
                    $item->room_id,
                    $item->tanggal->format('Y-m-d'),
                    $item->jam_mulai,
                    $item->jam_selesai,
                    $item->id
                )->load('user:id,name,nrp_nip');

                if ($itemConflicts->isNotEmpty()) {
                    $conflictsByBooking[$item->id] = $itemConflicts->values();
                }
            }
        }

        $statusCounts = Booking::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $counts = [
            'all' => (int) $statusCounts->sum(),
            'menunggu' => (int) ($statusCounts[Booking::STATUS_MENUNGGU] ?? 0),
            'disetujui' => (int) ($statusCounts[Booking::STATUS_DISETUJUI] ?? 0),
            'selesai' => (int) ($statusCounts[Booking::STATUS_SELESAI] ?? 0),
            'ditolak' => (int) ($statusCounts[Booking::STATUS_DITOLAK] ?? 0),
            'dibatalkan' => (int) ($statusCounts[Booking::STATUS_DIBATALKAN] ?? 0),
            'kedaluwarsa' => (int) ($statusCounts[Booking::STATUS_KEDALUWARSA] ?? 0),
        ];

        return Inertia::render('Admin/Bookings/Index', [
            'bookings' => $bookings,
            'conflictsByBooking' => $conflictsByBooking,
            'rooms' => Room::orderBy('kode')->get(['id', 'kode', 'nama']),
            'counts' => $counts,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'room_id' => $roomId ? (string) $roomId : '',
                'kategori' => $kategori,
                'tanggal_dari' => $tanggalDari,
                'tanggal_sampai' => $tanggalSampai,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Bookings/Create', [
            'rooms' => Room::where('status', Room::STATUS_TERSEDIA)->orderBy('kode')->get(['id', 'kode', 'nama', 'tipe', 'kapasitas', 'lokasi']),
            'users' => User::where('is_active', true)->orderBy('name')->get(['id', 'name', 'nrp_nip', 'role', 'kategori']),
            'dosens' => User::dosen()->orderBy('name')->get(['id', 'name', 'nrp_nip']),
        ]);
    }

    public function store(Request $request, BookingService $bookingService): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'room_id' => ['required', 'exists:rooms,id'],
            'dosen_pj_id' => ['nullable', 'exists:users,id'],
            'tanggal' => ['required', 'date'],
            'jam_mulai' => ['required', 'date_format:H:i'],
            'jam_selesai' => ['required', 'date_format:H:i'],
            'keperluan' => ['required', 'string', 'max:500'],
            'jumlah_peserta' => ['required', 'integer', 'min:1'],
            'catatan_admin' => ['nullable', 'string', 'max:500'],
        ], [
            'user_id.required' => 'Peminjam / pemilik jadwal wajib dipilih.',
            'room_id.required' => 'Ruangan wajib dipilih.',
            'tanggal.required' => 'Tanggal wajib diisi.',
            'jam_mulai.required' => 'Jam mulai wajib diisi.',
            'jam_selesai.required' => 'Jam selesai wajib diisi.',
            'keperluan.required' => 'Keperluan / nama kegiatan wajib diisi.',
            'jumlah_peserta.required' => 'Jumlah peserta wajib diisi.',
        ]);

        $borrower = User::findOrFail($validated['user_id']);
        $room = Room::findOrFail($validated['room_id']);

        $bookingService->validateBusinessRules(
            borrower: $borrower,
            room: $room,
            tanggal: $validated['tanggal'],
            jamMulai: $validated['jam_mulai'],
            jamSelesai: $validated['jam_selesai'],
            jumlahPeserta: (int) $validated['jumlah_peserta'],
            dosenPjId: ! empty($validated['dosen_pj_id']) ? (int) $validated['dosen_pj_id'] : null,
            ignoreBookingId: null,
            isAdminBypass: true
        );

        $booking = DB::transaction(function () use ($request, $validated, $room, $bookingService) {
            if ($bookingService->hasConflict($room->id, $validated['tanggal'], $validated['jam_mulai'], $validated['jam_selesai'], null, true)) {
                throw ValidationException::withMessages([
                    'jam_mulai' => 'Jadwal bentrok dengan peminjaman yang sudah disetujui pada ruangan dan waktu tersebut.',
                ]);
            }

            return Booking::create([
                'user_id' => $validated['user_id'],
                'room_id' => $room->id,
                'dosen_pj_id' => ! empty($validated['dosen_pj_id']) ? $validated['dosen_pj_id'] : null,
                'tanggal' => $validated['tanggal'],
                'jam_mulai' => $bookingService->normalizeTime($validated['jam_mulai']),
                'jam_selesai' => $bookingService->normalizeTime($validated['jam_selesai']),
                'keperluan' => trim($validated['keperluan']),
                'jumlah_peserta' => (int) $validated['jumlah_peserta'],
                'status' => Booking::STATUS_DISETUJUI,
                'catatan_admin' => $validated['catatan_admin'] ?: 'Dibuat & disetujui langsung oleh Admin.',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);
        });

        if ($booking->user_id !== $request->user()->id) {
            Notification::sendTo(
                $booking->user_id,
                'Peminjaman Ruangan Terjadwal',
                "Admin menambahkan jadwal peminjaman {$room->nama} pada {$booking->tanggal->format('d/m/Y')} ({$validated['jam_mulai']}–{$validated['jam_selesai']}) untuk keperluan: {$booking->keperluan}.",
                $booking->id
            );
        }

        ActivityLog::record(
            'admin_create_booking',
            "Admin membuat peminjaman langsung (Disetujui) #{$booking->id} untuk {$room->kode} pada {$validated['tanggal']} ({$validated['jam_mulai']}–{$validated['jam_selesai']}).",
            $request->user()->id,
            $request
        );

        return redirect()->route('admin.bookings.index')
            ->with('success', 'Peminjaman / jadwal ruangan berhasil ditambahkan dengan status Disetujui.');
    }

    public function show(Booking $booking, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();
        $booking->refresh();
        $booking->load([
            'user:id,name,nrp_nip,email,kategori,no_hp',
            'room',
            'dosenPj:id,name,nrp_nip,email,no_hp',
            'approver:id,name,nrp_nip',
        ]);

        $conflicts = [];
        if ($booking->status === Booking::STATUS_MENUNGGU) {
            $conflicts = $bookingService->findApprovedConflicts(
                $booking->room_id,
                $booking->tanggal->format('Y-m-d'),
                $booking->jam_mulai,
                $booking->jam_selesai,
                $booking->id
            )->load('user:id,name,nrp_nip');
        }

        return Inertia::render('Admin/Bookings/Show', [
            'booking' => $booking,
            'conflicts' => $conflicts,
        ]);
    }

    public function approve(Request $request, Booking $booking, BookingService $bookingService): RedirectResponse
    {
        $validated = $request->validate([
            'catatan_admin' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($request, $booking, $validated, $bookingService) {
            $locked = Booking::with('room')->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== Booking::STATUS_MENUNGGU) {
                throw ValidationException::withMessages([
                    'booking' => 'Hanya pengajuan berstatus Menunggu yang dapat disetujui.',
                ]);
            }

            if ($locked->startDateTime()->isPast()) {
                $locked->update(['status' => Booking::STATUS_KEDALUWARSA]);

                throw ValidationException::withMessages([
                    'booking' => 'Pengajuan sudah melewati waktu pemakaian dan otomatis berstatus Kedaluwarsa.',
                ]);
            }

            if (! $locked->room->isAvailable()) {
                throw ValidationException::withMessages([
                    'booking' => "Ruangan {$locked->room->nama} sedang berstatus maintenance sehingga tidak dapat disetujui.",
                ]);
            }

            if ($bookingService->hasConflict(
                $locked->room_id,
                $locked->tanggal->format('Y-m-d'),
                $locked->jam_mulai,
                $locked->jam_selesai,
                $locked->id,
                true
            )) {
                throw ValidationException::withMessages([
                    'booking' => 'Tidak dapat disetujui karena jadwal bentrok dengan peminjaman lain yang sudah disetujui.',
                ]);
            }

            $locked->update([
                'status' => Booking::STATUS_DISETUJUI,
                'catatan_admin' => $validated['catatan_admin'] ?: null,
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);

            $noteText = $locked->catatan_admin ? " Catatan Admin: {$locked->catatan_admin}" : '';
            Notification::sendTo(
                $locked->user_id,
                'Peminjaman Disetujui',
                "Pengajuan peminjaman {$locked->room->nama} pada {$locked->tanggal->format('d/m/Y')} ({$bookingService->shortTime($locked->jam_mulai)}–{$bookingService->shortTime($locked->jam_selesai)}) telah DISETUJUI.{$noteText}",
                $locked->id
            );

            ActivityLog::record(
                'approve_booking',
                "Menyetujui peminjaman #{$locked->id} ({$locked->room->kode}) pada {$locked->tanggal->format('Y-m-d')}.",
                $request->user()->id,
                $request
            );
        });

        return back()->with('success', 'Pengajuan peminjaman berhasil disetujui.');
    }

    public function reject(Request $request, Booking $booking, BookingService $bookingService): RedirectResponse
    {
        $validated = $request->validate([
            'catatan_admin' => ['required', 'string', 'max:500'],
        ], [
            'catatan_admin.required' => 'Alasan penolakan (catatan admin) wajib diisi.',
        ]);

        DB::transaction(function () use ($request, $booking, $validated, $bookingService) {
            $locked = Booking::with('room')->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== Booking::STATUS_MENUNGGU) {
                throw ValidationException::withMessages([
                    'booking' => 'Hanya pengajuan berstatus Menunggu yang dapat ditolak.',
                ]);
            }

            $locked->update([
                'status' => Booking::STATUS_DITOLAK,
                'catatan_admin' => trim($validated['catatan_admin']),
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);

            Notification::sendTo(
                $locked->user_id,
                'Peminjaman Ditolak',
                "Pengajuan peminjaman {$locked->room->nama} pada {$locked->tanggal->format('d/m/Y')} ({$bookingService->shortTime($locked->jam_mulai)}–{$bookingService->shortTime($locked->jam_selesai)}) DITOLAK. Catatan: {$locked->catatan_admin}",
                $locked->id
            );

            ActivityLog::record(
                'reject_booking',
                "Menolak peminjaman #{$locked->id} ({$locked->room->kode}). Catatan: {$locked->catatan_admin}",
                $request->user()->id,
                $request
            );
        });

        return back()->with('success', 'Pengajuan peminjaman telah ditolak.');
    }

    public function cancel(Request $request, Booking $booking, BookingService $bookingService): RedirectResponse
    {
        $validated = $request->validate([
            'catatan_admin' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($request, $booking, $validated, $bookingService) {
            $locked = Booking::with('room')->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if (! $locked->canBeCancelledByAdmin()) {
                throw ValidationException::withMessages([
                    'booking' => 'Peminjaman dengan status ini tidak dapat dibatalkan.',
                ]);
            }

            $reason = trim((string) ($validated['catatan_admin'] ?? ''));

            $locked->update([
                'status' => Booking::STATUS_DIBATALKAN,
                'catatan_admin' => $reason !== '' ? $reason : 'Dibatalkan oleh administrator.',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);

            Notification::sendTo(
                $locked->user_id,
                'Peminjaman Dibatalkan Admin',
                "Peminjaman {$locked->room->nama} pada {$locked->tanggal->format('d/m/Y')} ({$bookingService->shortTime($locked->jam_mulai)}–{$bookingService->shortTime($locked->jam_selesai)}) dibatalkan oleh administrator. Catatan: {$locked->catatan_admin}",
                $locked->id
            );

            ActivityLog::record(
                'admin_cancel_booking',
                "Admin membatalkan peminjaman #{$locked->id} ({$locked->room->kode}). Catatan: {$locked->catatan_admin}",
                $request->user()->id,
                $request
            );
        });

        return back()->with('success', 'Peminjaman berhasil dibatalkan.');
    }
}
