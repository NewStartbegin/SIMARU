<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\ActivityLog;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UsersController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $role = trim((string) $request->query('role', ''));
        $kategori = trim((string) $request->query('kategori', ''));
        $status = trim((string) $request->query('status', ''));

        $users = User::query()
            ->addSelect([
                'last_login_at' => ActivityLog::query()
                    ->select('created_at')
                    ->whereColumn('activity_logs.user_id', 'users.id')
                    ->where('activity_logs.aksi', 'login')
                    ->latest('created_at')
                    ->limit(1),
                'has_booking_history' => DB::table('bookings')
                    ->selectRaw('1')
                    ->where(function ($query) {
                        $query->whereColumn('bookings.user_id', 'users.id')
                            ->orWhereColumn('bookings.dosen_pj_id', 'users.id')
                            ->orWhereColumn('bookings.approved_by', 'users.id');
                    })
                    ->limit(1),
            ])
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('nrp_nip', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            }))
            ->when(in_array($role, [User::ROLE_ADMIN, User::ROLE_USER], true), fn ($q) => $q->where('role', $role))
            ->when(in_array($kategori, User::KATEGORI_LIST, true), fn ($q) => $q->where('kategori', $kategori))
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $users->getCollection()->each(static function (User $user): void {
            $user->setAttribute('has_booking_history', $user->getAttribute('has_booking_history') !== null);
        });

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => [
                'search' => $search,
                'role' => $role,
                'kategori' => $kategori,
                'status' => $status,
            ],
        ]);
    }

    public function create(): RedirectResponse
    {
        return redirect()->route('admin.users.index');
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'nrp_nip' => trim($validated['nrp_nip']),
            'email' => ! empty($validated['email']) ? strtolower(trim($validated['email'])) : null,
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'kategori' => $validated['kategori'] ?? null,
            'no_hp' => $validated['no_hp'] ?: null,
            'is_active' => true,
        ]);

        ActivityLog::record(
            'create_user',
            "Membuat akun baru {$user->name} ({$user->nrp_nip}) dengan role {$user->role}.",
            $request->user()->id,
            $request
        );

        return redirect()->route('admin.users.index')
            ->with('success', "Akun {$user->name} ({$user->nrp_nip}) berhasil dibuat.");
    }

    public function edit(User $user): Response
    {
        return Inertia::render('Admin/Users/Edit', [
            'user' => $user->only([
                'id', 'name', 'nrp_nip', 'email', 'role', 'kategori', 'no_hp', 'is_active',
            ]),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();
        $newRole = $data['role'];
        $newIsActive = (bool) $data['is_active'];

        $updatePayload = [
            'name' => $data['name'],
            'nrp_nip' => trim($data['nrp_nip']),
            'email' => ! empty($data['email']) ? strtolower(trim($data['email'])) : null,
            'role' => $newRole,
            'kategori' => $data['kategori'] ?? null,
            'no_hp' => $data['no_hp'] ?: null,
            'is_active' => $newIsActive,
        ];

        if (! empty($data['password'])) {
            $updatePayload['password'] = Hash::make($data['password']);
        }

        return DB::transaction(function () use ($request, $user, $updatePayload, $newRole, $newIsActive): RedirectResponse {
            $activeAdmins = User::where('role', User::ROLE_ADMIN)
                ->where('is_active', true)
                ->orderBy('id')
                ->lockForUpdate()
                ->get(['id']);

            $lockedUser = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            $isLeavingActiveAdmin = $lockedUser->role === User::ROLE_ADMIN
                && $lockedUser->is_active
                && ($newRole !== User::ROLE_ADMIN || ! $newIsActive);

            if ($isLeavingActiveAdmin && $activeAdmins->count() <= 1) {
                throw ValidationException::withMessages([
                    'role' => 'SIMARU harus memiliki setidaknya satu Admin aktif.',
                ]);
            }

            $lockedUser->update($updatePayload);

            ActivityLog::record(
                'update_user',
                "Memperbarui data akun {$lockedUser->name} ({$lockedUser->nrp_nip}).",
                $request->user()->id,
                $request
            );

            if ($lockedUser->is($request->user()) && (! $lockedUser->is_active || ! $lockedUser->isAdmin())) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->route('login')
                    ->with('status', 'Akun Anda telah diperbarui. Silakan masuk kembali bila akun masih aktif.');
            }

            return redirect()->route('admin.users.index')
                ->with('success', "Informasi pengguna {$lockedUser->name} berhasil diperbarui.");
        });
    }

    public function toggleActive(Request $request, User $user): RedirectResponse
    {
        return DB::transaction(function () use ($request, $user): RedirectResponse {
            $activeAdmins = User::where('role', User::ROLE_ADMIN)
                ->where('is_active', true)
                ->orderBy('id')
                ->lockForUpdate()
                ->get(['id']);

            $lockedUser = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($lockedUser->is($request->user())) {
                throw ValidationException::withMessages([
                    'user' => 'Anda tidak dapat menonaktifkan akun yang sedang digunakan.',
                ]);
            }

            if ($lockedUser->role === User::ROLE_ADMIN && $lockedUser->is_active && $activeAdmins->count() <= 1) {
                throw ValidationException::withMessages([
                    'user' => 'Admin aktif terakhir tidak dapat dinonaktifkan.',
                ]);
            }

            $newStatus = ! $lockedUser->is_active;
            $lockedUser->update(['is_active' => $newStatus]);

            $aksi = $newStatus ? 'activate_user' : 'deactivate_user';
            $label = $newStatus ? 'mengaktifkan' : 'menonaktifkan';

            ActivityLog::record(
                $aksi,
                "Admin {$label} akun {$lockedUser->name} ({$lockedUser->nrp_nip}).",
                $request->user()->id,
                $request
            );

            return back()->with('success', "Akun {$lockedUser->name} berhasil ".($newStatus ? 'diaktifkan.' : 'dinonaktifkan.'));
        });
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        return DB::transaction(function () use ($request, $user): RedirectResponse {
            $activeAdmins = User::where('role', User::ROLE_ADMIN)
                ->where('is_active', true)
                ->lockForUpdate()
                ->count();

            $lockedUser = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($lockedUser->is($request->user())) {
                throw ValidationException::withMessages([
                    'user' => 'Anda tidak dapat menghapus akun yang sedang digunakan.',
                ]);
            }

            if ($lockedUser->role === User::ROLE_ADMIN
                && $lockedUser->is_active
                && $activeAdmins <= 1) {
                throw ValidationException::withMessages([
                    'user' => 'Admin aktif terakhir tidak dapat dihapus.',
                ]);
            }

            $name = $lockedUser->name;
            $nrpNip = $lockedUser->nrp_nip;
            $lockedUser->delete();

            ActivityLog::record(
                'delete_user',
                "Admin menghapus akun {$name} ({$nrpNip}).",
                $request->user()->id,
                $request
            );

            return redirect()->route('admin.users.index')
                ->with('success', "Akun {$name} ({$nrpNip}) berhasil dihapus.");
        });
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'new_password' => ['required', Password::min(8)->letters()->mixedCase()->numbers()],
        ], [
            'new_password.required' => 'Password baru wajib diisi.',
            'new_password.min' => 'Password reset minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.',
            'password.letters' => 'Password harus mengandung setidaknya satu huruf.',
            'password.mixed' => 'Password harus mengandung huruf besar dan huruf kecil.',
            'password.numbers' => 'Password harus mengandung setidaknya satu angka.',
        ]);

        $plainPassword = $validated['new_password'];

        $user->update([
            'password' => Hash::make($plainPassword),
        ]);

        Notification::sendTo(
            $user->id,
            'Password Direset oleh Admin',
            'Password akun Anda telah direset oleh administrator.'
        );

        ActivityLog::record(
            'reset_password',
            "Mereset password akun {$user->name} ({$user->nrp_nip}).",
            $request->user()->id,
            $request
        );

        return back()->with(
            'success',
            "Password {$user->name} ({$user->nrp_nip}) berhasil direset."
        );
    }
}
