<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePasswordChanged
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->must_change_password) {
            if (! $request->routeIs('password.force.*', 'logout')) {
                return redirect()->route('password.force.edit')
                    ->with('status', 'Demi keamanan akun, Anda wajib mengganti password awal sebelum menggunakan SIMARU.');
            }
        }

        return $next($request);
    }
}
