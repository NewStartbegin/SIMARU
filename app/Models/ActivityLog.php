<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;

class ActivityLog extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'activity_logs';

    protected $fillable = [
        'user_id',
        'aksi',
        'keterangan',
        'ip_address',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public static function record(string $aksi, string $keterangan, ?int $userId = null, ?Request $request = null): self
    {
        $req = $request ?? (app()->bound('request') ? request() : null);

        return self::create([
            'user_id' => $userId ?? auth()->id(),
            'aksi' => $aksi,
            'keterangan' => $keterangan,
            'ip_address' => $req?->ip(),
            'created_at' => now(),
        ]);
    }
}
