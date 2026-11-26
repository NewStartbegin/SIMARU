<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UsersController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $users = User::query()
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            }))
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Users/Create');
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        User::create([
            ...$request->validated(),
            'is_active' => true,
        ]);

        return redirect()->route('admin.users.index')->with('success', 'Pengguna berhasil dibuat.');
    }

    public function edit(User $user): Response
    {
        return Inertia::render('Admin/Users/Edit', [
            'user' => $user->only(['id', 'name', 'email', 'role', 'is_active']),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();
        $newRole = $data['role'];
        $newIsActive = (bool) $data['is_active'];
        unset($data['password']);
        $password = $request->validated('password');
        if ($password !== null && $password !== '') {
            $data['password'] = $password;
        }

        return DB::transaction(function () use ($request, $user, $data, $newRole, $newIsActive): RedirectResponse {
            $activeAdmins = User::where('role', 'admin')
                ->where('is_active', true)
                ->orderBy('id')
                ->lockForUpdate()
                ->get(['id']);
            $user = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
            $isLeavingActiveAdmin = $user->role === 'admin'
                && $user->is_active
                && ($newRole !== 'admin' || ! $newIsActive);

            if ($isLeavingActiveAdmin && $activeAdmins->count() <= 1) {
                throw ValidationException::withMessages([
                    'role' => 'SIMARU harus memiliki setidaknya satu Admin aktif.',
                ]);
            }

            $user->update($data);

            if ($user->is($request->user()) && (! $user->is_active || ! $user->isAdmin())) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->route('login')->with('status', 'Akun Anda telah diperbarui. Silakan masuk kembali bila akun masih aktif.');
            }

            return redirect()->route('admin.users.index')->with('success', 'Informasi pengguna berhasil diperbarui.');
        });
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        DB::transaction(function () use ($request, $user): void {
            $activeAdmins = User::where('role', 'admin')
                ->where('is_active', true)
                ->orderBy('id')
                ->lockForUpdate()
                ->get(['id']);
            $user = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($user->is($request->user())) {
                throw ValidationException::withMessages([
                    'user' => 'Anda tidak dapat menghapus akun Admin yang sedang digunakan.',
                ]);
            }

            if ($user->role === 'admin' && $user->is_active && $activeAdmins->count() <= 1) {
                throw ValidationException::withMessages([
                    'user' => 'Admin aktif terakhir tidak dapat dihapus.',
                ]);
            }

            $user->delete();
        });

        return redirect()->route('admin.users.index')->with('success', 'Pengguna berhasil dihapus.');
    }
}
