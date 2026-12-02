<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    use HasFactory;

    public const STATUS_MENUNGGU = 'menunggu';
    public const STATUS_DISETUJUI = 'disetujui';
    public const STATUS_DITOLAK = 'ditolak';
    public const STATUS_DIBATALKAN = 'dibatalkan';
    public const STATUS_SELESAI = 'selesai';
    public const STATUS_KEDALUWARSA = 'kedaluwarsa';

    public const STATUS_LIST = [
        self::STATUS_MENUNGGU,
        self::STATUS_DISETUJUI,
        self::STATUS_DITOLAK,
        self::STATUS_DIBATALKAN,
        self::STATUS_SELESAI,
        self::STATUS_KEDALUWARSA,
    ];

    protected $fillable = [
        'user_id',
        'room_id',
        'dosen_pj_id',
        'tanggal',
        'jam_mulai',
        'jam_selesai',
        'keperluan',
        'jumlah_peserta',
        'status',
        'catatan_admin',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date:Y-m-d',
            'jumlah_peserta' => 'integer',
            'approved_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    public function dosenPj(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dosen_pj_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function startDateTime(): Carbon
    {
        $date = $this->tanggal instanceof Carbon
            ? $this->tanggal->format('Y-m-d')
            : (string) $this->tanggal;

        return Carbon::parse($date.' '.substr((string) $this->jam_mulai, 0, 8));
    }

    public function endDateTime(): Carbon
    {
        $date = $this->tanggal instanceof Carbon
            ? $this->tanggal->format('Y-m-d')
            : (string) $this->tanggal;

        return Carbon::parse($date.' '.substr((string) $this->jam_selesai, 0, 8));
    }

    public function canBeEditedByUser(User $user): bool
    {
        return $this->user_id === $user->id
            && $this->status === self::STATUS_MENUNGGU
            && $this->startDateTime()->isFuture();
    }

    public function canBeCancelledByUser(User $user): bool
    {
        return $this->user_id === $user->id
            && in_array($this->status, [self::STATUS_MENUNGGU, self::STATUS_DISETUJUI], true)
            && $this->startDateTime()->isFuture();
    }

    public function canBeCancelledByAdmin(): bool
    {
        return in_array($this->status, [self::STATUS_MENUNGGU, self::STATUS_DISETUJUI], true);
    }
}
