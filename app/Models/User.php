<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory;

    public const ROLE_ADMIN = 'admin';
    public const ROLE_USER = 'user';

    public const KATEGORI_MAHASISWA = 'mahasiswa';
    public const KATEGORI_DOSEN = 'dosen';
    public const KATEGORI_TENDIK = 'tendik';
    public const KATEGORI_ORGANISASI = 'organisasi';

    public const KATEGORI_LIST = [
        self::KATEGORI_MAHASISWA,
        self::KATEGORI_DOSEN,
        self::KATEGORI_TENDIK,
        self::KATEGORI_ORGANISASI,
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'nrp_nip',
        'email',
        'password',
        'role',
        'kategori',
        'no_hp',
        'is_active',
        'must_change_password',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'must_change_password' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function requiresDosenPj(): bool
    {
        return in_array($this->kategori, [self::KATEGORI_MAHASISWA, self::KATEGORI_ORGANISASI], true);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'user_id');
    }

    public function supervisedBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'dosen_pj_id');
    }

    public function approvedBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'approved_by');
    }

    public function appNotifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'user_id');
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(ActivityLog::class, 'user_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeDosen($query)
    {
        return $query->where('kategori', self::KATEGORI_DOSEN)->where('is_active', true);
    }
}
