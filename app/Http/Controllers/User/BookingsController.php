<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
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

        $user = $request->user();
        $status = trim((string) $request->query('status', ''));
        $search = trim((string) $request->query('search', ''));

        $bookings = Booking::with([
            'room:id,kode,nama,tipe,lokasi,kapasitas',
            'dosenPj:id,name,nrp_nip',
            'approver:id,name',
        ])
            ->where('user_id', $user->id)
            ->when(in_array($status, Booking::STATUS_LIST, true), fn ($q) => $q->where('status', $status))
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('keperluan', 'like', "%{$search}%")
                    ->orWhereHas('room', fn ($r) => $r->where('kode', 'like', "%{$search}%")->orWhere('nama', 'like', "%{$search}%"));
            }))
            ->latest()
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Booking $b) => [
                ...$b->toArray(),
                'jam_mulai_short' => substr((string) $b->jam_mulai, 0, 5),
                'jam_selesai_short' => substr((string) $b->jam_selesai, 0, 5),
                'can_edit' => $b->canBeEditedByUser($user),
                'can_cancel' => $b->canBeCancelledByUser($user),
            ]);

        return Inertia::render('User/Bookings/Index', [
            'bookings' => $bookings,
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $minDate = Carbon::today()->addDays((int) config('simaru.min_lead_days', 1))->format('Y-m-d');

        return Inertia::render('User/Bookings/Create', [
            'rooms' => Room::where('status', Room::STATUS_TERSEDIA)
                ->orderBy('kode')
                ->get(['id', 'kode', 'nama', 'tipe', 'lokasi', 'kapasitas', 'fasilitas']),
            'dosens' => User::dosen()->orderBy('name')->get(['id', 'name', 'nrp_nip']),
            'prefill' => [
                'room_id' => $request->query('room_id') ? (string) $request->query('room_id') : '',
                'tanggal' => $request->query('tanggal') ?: $minDate,
                'jam_mulai' => $request->query('jam_mulai') ?: '09:00',
                'jam_selesai' => $request->query('jam_selesai') ?: '11:00',
            ],
            'minDate' => $minDate,
        ]);
    }

    public function store(Request $request, BookingService $bookingService): RedirectResponse
    {
        $validated = $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'dosen_pj_id' => ['nullable', 'exists:users,id'],
            'tanggal' => ['required', 'date'],
            'jam_mulai' => ['required', 'date_format:H:i'],
            'jam_selesai' => ['required', 'date_format:H:i'],
            'keperluan' => ['required', 'string', 'min:5', 'max:500'],
            'jumlah_peserta' => ['required', 'integer', 'min:1'],
        ], [
            'room_id.required' => 'Ruangan wajib dipilih.',
            'tanggal.required' => 'Tanggal peminjaman wajib diisi.',
            'jam_mulai.required' => 'Jam mulai wajib diisi.',
            'jam_selesai.required' => 'Jam selesai wajib diisi.',
            'keperluan.required' => 'Keperluan peminjaman wajib diisi.',
            'keperluan.min' => 'Keperluan minimal 5 karakter.',
            'jumlah_peserta.required' => 'Jumlah peserta wajib diisi.',
        ]);

        $user = $request->user();
        $room = Room::findOrFail($validated['room_id']);

        $bookingService->validateBusinessRules(
            borrower: $user,
            room: $room,
            tanggal: $validated['tanggal'],
            jamMulai: $validated['jam_mulai'],
            jamSelesai: $validated['jam_selesai'],
            jumlahPeserta: (int) $validated['jumlah_peserta'],
            dosenPjId: ! empty($validated['dosen_pj_id']) ? (int) $validated['dosen_pj_id'] : null,
            ignoreBookingId: null,
            isAdminBypass: false
        );

        $booking = Booking::create([
            'user_id' => $user->id,
            'room_id' => $room->id,
            'dosen_pj_id' => ! empty($validated['dosen_pj_id']) ? $validated['dosen_pj_id'] : null,
            'tanggal' => $validated['tanggal'],
            'jam_mulai' => $bookingService->normalizeTime($validated['jam_mulai']),
            'jam_selesai' => $bookingService->normalizeTime($validated['jam_selesai']),
            'keperluan' => trim($validated['keperluan']),
            'jumlah_peserta' => (int) $validated['jumlah_peserta'],
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        // Kirim notifikasi ke semua admin aktif
        $adminIds = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->pluck('id');
        foreach ($adminIds as $adminId) {
            Notification::sendTo(
                $adminId,
                'Pengajuan Peminjaman Baru',
                "{$user->name} ({$user->nrp_nip}) mengajukan peminjaman {$room->nama} pada {$booking->tanggal->format('d/m/Y')} ({$validated['jam_mulai']}–{$validated['jam_selesai']}).",
                $booking->id
            );
        }

        ActivityLog::record(
            'create_booking',
            "Mengajukan peminjaman #{$booking->id} untuk {$room->kode} pada {$validated['tanggal']} ({$validated['jam_mulai']}–{$validated['jam_selesai']}).",
            $user->id,
            $request
        );

        return redirect()->route('user.bookings.index')
            ->with('success', 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan Admin.');
    }

    public function edit(Request $request, Booking $booking, BookingService $bookingService): Response|RedirectResponse
    {
        $bookingService->syncStatuses();
        $booking->refresh();

        $user = $request->user();
        abort_unless($booking->user_id === $user->id, 403);

        if (! $booking->canBeEditedByUser($user)) {
            return redirect()->route('user.bookings.index')
                ->with('error', 'Hanya pengajuan berstatus Menunggu sebelum waktu pemakaian yang dapat diedit.');
        }

        $minDate = Carbon::today()->addDays((int) config('simaru.min_lead_days', 1))->format('Y-m-d');

        return Inertia::render('User/Bookings/Edit', [
            'booking' => [
                'id' => $booking->id,
                'room_id' => $booking->room_id,
                'dosen_pj_id' => $booking->dosen_pj_id,
                'tanggal' => $booking->tanggal->format('Y-m-d'),
                'jam_mulai' => substr((string) $booking->jam_mulai, 0, 5),
                'jam_selesai' => substr((string) $booking->jam_selesai, 0, 5),
                'keperluan' => $booking->keperluan,
                'jumlah_peserta' => $booking->jumlah_peserta,
                'status' => $booking->status,
            ],
            'rooms' => Room::where('status', Room::STATUS_TERSEDIA)
                ->orWhere('id', $booking->room_id)
                ->orderBy('kode')
                ->get(['id', 'kode', 'nama', 'tipe', 'lokasi', 'kapasitas', 'fasilitas', 'status']),
            'dosens' => User::dosen()->orderBy('name')->get(['id', 'name', 'nrp_nip']),
            'minDate' => $minDate,
        ]);
    }

    public function update(Request $request, Booking $booking, BookingService $bookingService): RedirectResponse
    {
        $bookingService->syncStatuses();
        $booking->refresh();

        $user = $request->user();
        abort_unless($booking->user_id === $user->id, 403);

        if (! $booking->canBeEditedByUser($user)) {
            throw ValidationException::withMessages([
                'booking' => 'Hanya pengajuan berstatus Menunggu yang dapat diperbarui.',
            ]);
        }

        $validated = $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'dosen_pj_id' => ['nullable', 'exists:users,id'],
            'tanggal' => ['required', 'date'],
            'jam_mulai' => ['required', 'date_format:H:i'],
            'jam_selesai' => ['required', 'date_format:H:i'],
            'keperluan' => ['required', 'string', 'min:5', 'max:500'],
            'jumlah_peserta' => ['required', 'integer', 'min:1'],
        ]);

        $room = Room::findOrFail($validated['room_id']);

        $bookingService->validateBusinessRules(
            borrower: $user,
            room: $room,
            tanggal: $validated['tanggal'],
            jamMulai: $validated['jam_mulai'],
            jamSelesai: $validated['jam_selesai'],
            jumlahPeserta: (int) $validated['jumlah_peserta'],
            dosenPjId: ! empty($validated['dosen_pj_id']) ? (int) $validated['dosen_pj_id'] : null,
            ignoreBookingId: $booking->id,
            isAdminBypass: false
        );

        $booking->update([
            'room_id' => $room->id,
            'dosen_pj_id' => ! empty($validated['dosen_pj_id']) ? $validated['dosen_pj_id'] : null,
            'tanggal' => $validated['tanggal'],
            'jam_mulai' => $bookingService->normalizeTime($validated['jam_mulai']),
            'jam_selesai' => $bookingService->normalizeTime($validated['jam_selesai']),
            'keperluan' => trim($validated['keperluan']),
            'jumlah_peserta' => (int) $validated['jumlah_peserta'],
        ]);

        ActivityLog::record(
            'update_booking',
            "Memperbarui pengajuan peminjaman #{$booking->id} untuk {$room->kode} pada {$validated['tanggal']}.",
            $user->id,
            $request
        );

        return redirect()->route('user.bookings.index')
            ->with('success', 'Pengajuan peminjaman berhasil diperbarui.');
    }

    public function cancel(Request $request, Booking $booking, BookingService $bookingService): RedirectResponse
    {
        $bookingService->syncStatuses();
        $user = $request->user();
        abort_unless($booking->user_id === $user->id, 403);

        DB::transaction(function () use ($request, $booking, $user, $bookingService) {
            $locked = Booking::with('room')->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if (! $locked->canBeCancelledByUser($user)) {
                throw ValidationException::withMessages([
                    'booking' => 'Peminjaman ini tidak dapat dibatalkan karena sudah berlangsung atau telah selesai/ditolak.',
                ]);
            }

            $locked->update([
                'status' => Booking::STATUS_DIBATALKAN,
            ]);

            $adminIds = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->pluck('id');
            foreach ($adminIds as $adminId) {
                Notification::sendTo(
                    $adminId,
                    'Peminjaman Dibatalkan Peminjam',
                    "{$user->name} ({$user->nrp_nip}) membatalkan peminjaman {$locked->room->nama} pada {$locked->tanggal->format('d/m/Y')} ({$bookingService->shortTime($locked->jam_mulai)}–{$bookingService->shortTime($locked->jam_selesai)}).",
                    $locked->id
                );
            }

            ActivityLog::record(
                'cancel_booking',
                "Membatalkan peminjaman #{$locked->id} ({$locked->room->kode}) pada {$locked->tanggal->format('Y-m-d')}.",
                $user->id,
                $request
            );
        });

        return back()->with('success', 'Pengajuan peminjaman berhasil dibatalkan.');
    }
}
