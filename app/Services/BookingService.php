<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class BookingService
{
    /**
     * Sinkronisasi status peminjaman secara otomatis:
     * - 'menunggu' yang sudah melewati jam mulai -> 'kedaluwarsa'
     * - 'disetujui' yang sudah melewati jam selesai -> 'selesai'
     */
    public function syncStatuses(): array
    {
        $now = Carbon::now();
        $today = $now->format('Y-m-d');
        $currentTime = $now->format('H:i:s');

        $expiredBookings = Booking::with('room')
            ->where('status', Booking::STATUS_MENUNGGU)
            ->where(function ($query) use ($today, $currentTime) {
                $query->where('tanggal', '<', $today)
                    ->orWhere(function ($q) use ($today, $currentTime) {
                        $q->where('tanggal', '=', $today)
                            ->where('jam_mulai', '<=', $currentTime);
                    });
            })
            ->get();

        foreach ($expiredBookings as $booking) {
            $booking->update(['status' => Booking::STATUS_KEDALUWARSA]);

            $roomName = $booking->room?->nama ?? 'Ruangan';
            $dateStr = $booking->tanggal instanceof Carbon
                ? $booking->tanggal->format('d/m/Y')
                : (string) $booking->tanggal;

            Notification::sendTo(
                $booking->user_id,
                'Pengajuan Kedaluwarsa',
                "Pengajuan peminjaman {$roomName} pada {$dateStr} ({$this->shortTime($booking->jam_mulai)}–{$this->shortTime($booking->jam_selesai)}) otomatis kedaluwarsa karena belum diproses hingga waktu pemakaian.",
                $booking->id
            );
        }

        $completedCount = Booking::where('status', Booking::STATUS_DISETUJUI)
            ->where(function ($query) use ($today, $currentTime) {
                $query->where('tanggal', '<', $today)
                    ->orWhere(function ($q) use ($today, $currentTime) {
                        $q->where('tanggal', '=', $today)
                            ->where('jam_selesai', '<=', $currentTime);
                    });
            })
            ->update(['status' => Booking::STATUS_SELESAI]);

        return [
            'expired' => $expiredBookings->count(),
            'completed' => $completedCount,
        ];
    }

    /**
     * Cek apakah terdapat bentrok dengan peminjaman berstatus 'disetujui' pada ruangan & tanggal sama.
     */
    public function findApprovedConflicts(
        int $roomId,
        string $tanggal,
        string $jamMulai,
        string $jamSelesai,
        ?int $ignoreBookingId = null,
        bool $lockForUpdate = false
    ): Collection {
        $start = $this->normalizeTime($jamMulai);
        $end = $this->normalizeTime($jamSelesai);

        $query = Booking::query()
            ->where('room_id', $roomId)
            ->whereDate('tanggal', $tanggal)
            ->where('status', Booking::STATUS_DISETUJUI)
            ->where('jam_mulai', '<', $end)
            ->where('jam_selesai', '>', $start);

        if ($ignoreBookingId !== null) {
            $query->where('id', '!=', $ignoreBookingId);
        }

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->get();
    }

    public function hasConflict(
        int $roomId,
        string $tanggal,
        string $jamMulai,
        string $jamSelesai,
        ?int $ignoreBookingId = null,
        bool $lockForUpdate = false
    ): bool {
        return $this->findApprovedConflicts($roomId, $tanggal, $jamMulai, $jamSelesai, $ignoreBookingId, $lockForUpdate)->isNotEmpty();
    }

    /**
     * Validasi seluruh aturan bisnis peminjaman ruangan SIMARU.
     *
     * @throws ValidationException
     */
    public function validateBusinessRules(
        User $borrower,
        Room $room,
        string $tanggal,
        string $jamMulai,
        string $jamSelesai,
        int $jumlahPeserta,
        ?int $dosenPjId,
        ?int $ignoreBookingId = null,
        bool $isAdminBypass = false
    ): void {
        $errors = [];

        // 1. Ruangan maintenance tidak boleh dipinjam
        if (! $room->isAvailable()) {
            $errors['room_id'] = "Ruangan {$room->nama} sedang dalam status maintenance dan tidak dapat dipinjam.";
        }

        // 2. Validasi tanggal & jam
        $startNorm = $this->normalizeTime($jamMulai);
        $endNorm = $this->normalizeTime($jamSelesai);

        $startAt = Carbon::parse($tanggal.' '.$startNorm);
        $endAt = Carbon::parse($tanggal.' '.$endNorm);

        if ($startAt->gte($endAt)) {
            $errors['jam_selesai'] = 'Jam selesai harus lebih lambat daripada jam mulai.';
        }

        if ($startAt->lte(Carbon::now())) {
            $errors['tanggal'] = 'Waktu peminjaman tidak boleh di waktu lampau.';
        }

        // Jam operasional
        $opStart = (string) config('simaru.operating_start', '07:00');
        $opEnd = (string) config('simaru.operating_end', '21:00');
        if (! $isAdminBypass) {
            if (substr($startNorm, 0, 5) < $opStart || substr($endNorm, 0, 5) > $opEnd) {
                $errors['jam_mulai'] = "Jam peminjaman harus berada dalam jam operasional ({$opStart} – {$opEnd}).";
            }
        }

        // 3. Batas minimal pengajuan (H-1) & durasi minimal/maksimal
        $minLeadDays = (int) config('simaru.min_lead_days', 1);
        $minDate = Carbon::today()->addDays($minLeadDays);
        if (! $isAdminBypass && Carbon::parse($tanggal)->lt($minDate)) {
            $errors['tanggal'] = "Pengajuan peminjaman minimal dilakukan H-{$minLeadDays} (paling cepat tanggal {$minDate->format('d/m/Y')}).";
        }

        $durationMinutes = $startAt->diffInMinutes($endAt, false);
        $minMinutes = (int) config('simaru.min_duration_minutes', 30);
        $maxHours = (int) config('simaru.max_duration_hours', 4);

        if ($durationMinutes > 0 && $durationMinutes < $minMinutes) {
            $errors['jam_selesai'] = "Durasi peminjaman minimal {$minMinutes} menit.";
        }

        if (! $isAdminBypass && $durationMinutes > ($maxHours * 60)) {
            $errors['jam_selesai'] = "Durasi peminjaman maksimal {$maxHours} jam per pengajuan.";
        }

        // 4. Jumlah peserta tidak boleh melebihi kapasitas ruangan
        if ($jumlahPeserta < 1) {
            $errors['jumlah_peserta'] = 'Jumlah peserta minimal 1 orang.';
        } elseif ($jumlahPeserta > $room->kapasitas) {
            $errors['jumlah_peserta'] = "Jumlah peserta ({$jumlahPeserta}) melebihi kapasitas ruangan {$room->nama} ({$room->kapasitas} orang).";
        }

        // 5. Dosen PJ wajib untuk mahasiswa & organisasi
        if (! $isAdminBypass && $borrower->requiresDosenPj()) {
            if (! $dosenPjId) {
                $errors['dosen_pj_id'] = 'Mahasiswa dan Organisasi wajib memilih Dosen Penanggung Jawab.';
            } else {
                $validDosen = User::whereKey($dosenPjId)
                    ->where('kategori', User::KATEGORI_DOSEN)
                    ->where('is_active', true)
                    ->exists();
                if (! $validDosen) {
                    $errors['dosen_pj_id'] = 'Dosen Penanggung Jawab yang dipilih tidak valid atau sedang nonaktif.';
                }
            }
        } elseif ($dosenPjId) {
            $validDosen = User::whereKey($dosenPjId)
                ->where('kategori', User::KATEGORI_DOSEN)
                ->where('is_active', true)
                ->exists();
            if (! $validDosen) {
                $errors['dosen_pj_id'] = 'Dosen Penanggung Jawab yang dipilih tidak valid atau sedang nonaktif.';
            }
        }

        // 6. Cek bentrok jadwal disetujui
        if (! isset($errors['room_id']) && ! isset($errors['jam_selesai']) && $startAt->lt($endAt)) {
            $conflicts = $this->findApprovedConflicts($room->id, $tanggal, $startNorm, $endNorm, $ignoreBookingId);
            if ($conflicts->isNotEmpty()) {
                $first = $conflicts->first();
                $errors['jam_mulai'] = sprintf(
                    'Jadwal bentrok dengan peminjaman yang sudah disetujui di %s pada pukul %s – %s.',
                    $room->nama,
                    $this->shortTime($first->jam_mulai),
                    $this->shortTime($first->jam_selesai)
                );
            }
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }
    }

    public function normalizeTime(string $time): string
    {
        $trimmed = trim($time);
        if (strlen($trimmed) === 5) {
            return $trimmed.':00';
        }

        return substr($trimmed, 0, 8);
    }

    public function shortTime(string $time): string
    {
        return substr(trim($time), 0, 5);
    }
}
