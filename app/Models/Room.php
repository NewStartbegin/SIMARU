<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Room extends Model
{
    use HasFactory;

    public const TIPE_KELAS = 'kelas';
    public const TIPE_LAB = 'lab';
    public const TIPE_RUANG_RAPAT = 'ruang_rapat';

    public const TIPE_LIST = [
        self::TIPE_KELAS,
        self::TIPE_LAB,
        self::TIPE_RUANG_RAPAT,
    ];

    public const STATUS_TERSEDIA = 'tersedia';
    public const STATUS_MAINTENANCE = 'maintenance';

    protected $fillable = [
        'kode',
        'nama',
        'tipe',
        'lokasi',
        'kapasitas',
        'fasilitas',
        'foto',
        'status',
        'deskripsi',
    ];

    protected $appends = ['foto_url'];

    protected function casts(): array
    {
        return [
            'kapasitas' => 'integer',
            'fasilitas' => 'array',
        ];
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'room_id');
    }

    public function getFotoUrlAttribute(): ?string
    {
        if (! $this->foto) {
            return null;
        }

        if (str_starts_with($this->foto, 'http://') || str_starts_with($this->foto, 'https://')) {
            return $this->foto;
        }

        return Storage::disk('public')->url($this->foto);
    }

    public function isAvailable(): bool
    {
        return $this->status === self::STATUS_TERSEDIA;
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', self::STATUS_TERSEDIA);
    }

    public function scopeAtFloor(Builder $query, string $floor): Builder
    {
        if (! in_array($floor, ['1', '2', '3', '4'], true)) {
            return $query;
        }

        $labels = ["lantai {$floor}", "lt. {$floor}", "lt {$floor}"];
        $patterns = [];

        foreach ($labels as $label) {
            $patterns[] = "%{$label}";
            $patterns[] = "%{$label} %";
            $patterns[] = "%{$label}(%";
            $patterns[] = "%{$label},%";
            $patterns[] = "%{$label}-%";
        }

        return $query->where(function (Builder $locationQuery) use ($patterns) {
            foreach ($patterns as $pattern) {
                $locationQuery->orWhereRaw('LOWER(lokasi) LIKE ?', [$pattern]);
            }
        });
    }
}
