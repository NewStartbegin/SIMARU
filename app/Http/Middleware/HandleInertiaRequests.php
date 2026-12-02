<?php

namespace App\Http\Middleware;

use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return array_merge(parent::share($request), [
            'name' => config('app.name', 'SIMARU'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'nrp_nip' => $user->nrp_nip,
                    'email' => $user->email,
                    'role' => $user->role,
                    'kategori' => $user->kategori,
                    'no_hp' => $user->no_hp,
                    'is_active' => $user->is_active,
                    'must_change_password' => $user->must_change_password,
                    'requires_dosen_pj' => $user->requiresDosenPj(),
                ] : null,
            ],
            'notifications' => fn () => $user ? [
                'unread_count' => Notification::where('user_id', $user->id)->where('is_read', false)->count(),
                'recent' => Notification::where('user_id', $user->id)
                    ->latest()
                    ->limit(5)
                    ->get(['id', 'booking_id', 'judul', 'pesan', 'is_read', 'created_at']),
            ] : ['unread_count' => 0, 'recent' => []],
            'simaruPolicy' => [
                'min_lead_days' => (int) config('simaru.min_lead_days', 1),
                'min_duration_minutes' => (int) config('simaru.min_duration_minutes', 30),
                'max_duration_hours' => (int) config('simaru.max_duration_hours', 4),
                'operating_start' => config('simaru.operating_start', '07:00'),
                'operating_end' => config('simaru.operating_end', '21:00'),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'status' => fn () => $request->session()->get('status'),
            ],
        ]);
    }
}
