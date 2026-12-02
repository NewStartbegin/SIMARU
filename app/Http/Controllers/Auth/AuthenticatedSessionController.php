<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\ActivityLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function create(Request $request): Response
    {
        return Inertia::render('auth/login', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();

        ActivityLog::record(
            'login',
            "Pengguna {$user->name} ({$user->nrp_nip}) masuk ke sistem.",
            $user->id,
            $request
        );

        if ($user->must_change_password) {
            return redirect()->route('password.force.edit')
                ->with('status', 'Selamat datang! Demi keamanan, silakan ganti password awal Anda terlebih dahulu.');
        }

        $destination = $user->isAdmin() ? 'admin.dashboard' : 'user.dashboard';

        return redirect()->intended(route($destination));
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user) {
            ActivityLog::record(
                'logout',
                "Pengguna {$user->name} ({$user->nrp_nip}) keluar dari sistem.",
                $user->id,
                $request
            );
        }

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('status', 'Anda berhasil keluar dari SIMARU.');
    }
}
