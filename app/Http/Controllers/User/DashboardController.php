<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $user = $request->user();
        $today = Carbon::today()->format('Y-m-d');

        $activeBookings = Booking::with(['room:id,kode,nama,tipe,lokasi', 'dosenPj:id,name'])
            ->where('user_id', $user->id)
            ->where('status', Booking::STATUS_DISETUJUI)
            ->whereDate('tanggal', '>=', $today)
            ->orderBy('tanggal')
            ->orderBy('jam_mulai')
            ->limit(5)
            ->get();

        $recentBookings = Booking::with(['room:id,kode,nama,tipe', 'dosenPj:id,name'])
            ->where('user_id', $user->id)
            ->latest()
            ->limit(6)
            ->get();

        $recentNotifications = Notification::where('user_id', $user->id)
            ->latest()
            ->limit(5)
            ->get();

        return Inertia::render('User/Dashboard', [
            'stats' => [
                'active_approved' => Booking::where('user_id', $user->id)
                    ->where('status', Booking::STATUS_DISETUJUI)
                    ->whereDate('tanggal', '>=', $today)
                    ->count(),
                'pending' => Booking::where('user_id', $user->id)
                    ->where('status', Booking::STATUS_MENUNGGU)
                    ->count(),
                'completed' => Booking::where('user_id', $user->id)
                    ->where('status', Booking::STATUS_SELESAI)
                    ->count(),
                'available_rooms' => Room::where('status', Room::STATUS_TERSEDIA)->count(),
            ],
            'activeBookings' => $activeBookings,
            'recentBookings' => $recentBookings,
            'recentNotifications' => $recentNotifications,
        ]);
    }
}
