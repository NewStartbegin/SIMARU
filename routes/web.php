<?php

use App\Http\Controllers\Admin\ActivityLogsController;
use App\Http\Controllers\Admin\BookingsController as AdminBookingsController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ReportsController;
use App\Http\Controllers\Admin\RoomsController as AdminRoomsController;
use App\Http\Controllers\Admin\UsersController;
use App\Http\Controllers\NotificationsController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\User\BookingsController as UserBookingsController;
use App\Http\Controllers\User\DashboardController as UserDashboardController;
use App\Http\Controllers\User\RoomsController as UserRoomsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function (Request $request) {
    if (! $request->user()) {
        return redirect()->route('login');
    }

    if ($request->user()->must_change_password) {
        return redirect()->route('password.force.edit');
    }

    return redirect()->route($request->user()->isAdmin() ? 'admin.dashboard' : 'user.dashboard');
})->name('home');

Route::middleware(['auth', 'active', 'password.changed'])->group(function () {
    Route::get('/dashboard', function (Request $request) {
        return redirect()->route($request->user()->isAdmin() ? 'admin.dashboard' : 'user.dashboard');
    })->name('dashboard');

    // Halaman bersama: Profil & Password, Kalender Ruangan, Notifikasi
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    Route::get('/calendar', [ScheduleController::class, 'index'])->name('calendar.index');

    Route::get('/notifications', [NotificationsController::class, 'index'])->name('notifications.index');
    Route::patch('/notifications/{notification}/read', [NotificationsController::class, 'markAsRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationsController::class, 'markAllAsRead'])->name('notifications.read-all');

    // Area Admin
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/dashboard', AdminDashboardController::class)->name('dashboard');

        // Manajemen Pengguna (Nonaktifkan, bukan hapus; + Reset Password)
        Route::get('/users', [UsersController::class, 'index'])->name('users.index');
        Route::get('/users/create', [UsersController::class, 'create'])->name('users.create');
        Route::post('/users', [UsersController::class, 'store'])->name('users.store');
        Route::get('/users/{user}/edit', [UsersController::class, 'edit'])->name('users.edit');
        Route::put('/users/{user}', [UsersController::class, 'update'])->name('users.update');
        Route::patch('/users/{user}/toggle-active', [UsersController::class, 'toggleActive'])->name('users.toggle-active');
        Route::post('/users/{user}/reset-password', [UsersController::class, 'resetPassword'])->name('users.reset-password');

        // Manajemen Ruangan (CRUD + Maintenance toggle)
        Route::get('/rooms', [AdminRoomsController::class, 'index'])->name('rooms.index');
        Route::get('/rooms/create', [AdminRoomsController::class, 'create'])->name('rooms.create');
        Route::post('/rooms', [AdminRoomsController::class, 'store'])->name('rooms.store');
        Route::get('/rooms/{room}/edit', [AdminRoomsController::class, 'edit'])->name('rooms.edit');
        Route::match(['put', 'post'], '/rooms/{room}', [AdminRoomsController::class, 'update'])->name('rooms.update');
        Route::patch('/rooms/{room}/toggle-status', [AdminRoomsController::class, 'toggleStatus'])->name('rooms.toggle-status');
        Route::delete('/rooms/{room}', [AdminRoomsController::class, 'destroy'])->name('rooms.destroy');

        // Manajemen Peminjaman (Daftar, Detail, Buat Langsung/Jadwal Kuliah, Approval, Cancel)
        Route::get('/bookings', [AdminBookingsController::class, 'index'])->name('bookings.index');
        Route::get('/bookings/create', [AdminBookingsController::class, 'create'])->name('bookings.create');
        Route::post('/bookings', [AdminBookingsController::class, 'store'])->name('bookings.store');
        Route::get('/bookings/{booking}', [AdminBookingsController::class, 'show'])->name('bookings.show');
        Route::post('/bookings/{booking}/approve', [AdminBookingsController::class, 'approve'])->name('bookings.approve');
        Route::post('/bookings/{booking}/reject', [AdminBookingsController::class, 'reject'])->name('bookings.reject');
        Route::post('/bookings/{booking}/cancel', [AdminBookingsController::class, 'cancel'])->name('bookings.cancel');

        // Laporan & Ekspor PDF/Excel
        Route::get('/reports', [ReportsController::class, 'index'])->name('reports.index');
        Route::get('/reports/export-pdf', [ReportsController::class, 'exportPdf'])->name('reports.export-pdf');
        Route::get('/reports/export-excel', [ReportsController::class, 'exportExcel'])->name('reports.export-excel');

        // Log Aktivitas
        Route::get('/activity-logs', [ActivityLogsController::class, 'index'])->name('activity-logs.index');
    });

    // Area User (Peminjam)
    Route::middleware('role:user')->prefix('user')->name('user.')->group(function () {
        Route::get('/dashboard', UserDashboardController::class)->name('dashboard');

        // Daftar & Pencarian Ruangan
        Route::get('/rooms', [UserRoomsController::class, 'index'])->name('rooms.index');
        Route::get('/rooms/{room}', [UserRoomsController::class, 'show'])->name('rooms.show');

        // Peminjaman & Riwayat
        Route::get('/bookings', [UserBookingsController::class, 'index'])->name('bookings.index');
        Route::get('/bookings/create', [UserBookingsController::class, 'create'])->name('bookings.create');
        Route::post('/bookings', [UserBookingsController::class, 'store'])->name('bookings.store');
        Route::get('/bookings/{booking}/edit', [UserBookingsController::class, 'edit'])->name('bookings.edit');
        Route::put('/bookings/{booking}', [UserBookingsController::class, 'update'])->name('bookings.update');
        Route::post('/bookings/{booking}/cancel', [UserBookingsController::class, 'cancel'])->name('bookings.cancel');
    });
});

require __DIR__.'/auth.php';
