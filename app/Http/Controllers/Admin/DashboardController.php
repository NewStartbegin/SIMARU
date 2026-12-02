<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $today = Carbon::today()->format('Y-m-d');

        $topRooms = Room::query()
            ->select('rooms.id', 'rooms.kode', 'rooms.nama', 'rooms.tipe', 'rooms.kapasitas', 'rooms.status')
            ->leftJoin('bookings', function ($join) {
                $join->on('rooms.id', '=', 'bookings.room_id')
                    ->whereIn('bookings.status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI]);
            })
            ->groupBy('rooms.id', 'rooms.kode', 'rooms.nama', 'rooms.tipe', 'rooms.kapasitas', 'rooms.status')
            ->selectRaw('COUNT(bookings.id) as total_bookings')
            ->orderByDesc('total_bookings')
            ->limit(5)
            ->get();

        $pendingBookings = Booking::with(['user:id,name,nrp_nip,kategori', 'room:id,kode,nama,tipe', 'dosenPj:id,name'])
            ->where('status', Booking::STATUS_MENUNGGU)
            ->orderBy('tanggal')
            ->orderBy('jam_mulai')
            ->limit(6)
            ->get();

        $todayBookings = Booking::with(['user:id,name,nrp_nip,kategori', 'room:id,kode,nama'])
            ->whereDate('tanggal', $today)
            ->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])
            ->orderBy('jam_mulai')
            ->get();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total_rooms' => Room::count(),
                'available_rooms' => Room::where('status', Room::STATUS_TERSEDIA)->count(),
                'maintenance_rooms' => Room::where('status', Room::STATUS_MAINTENANCE)->count(),
                'today_bookings' => Booking::whereDate('tanggal', $today)
                    ->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])
                    ->count(),
                'pending_bookings' => Booking::where('status', Booking::STATUS_MENUNGGU)->count(),
                'active_users' => User::where('is_active', true)->count(),
                'total_users' => User::count(),
            ],
            'topRooms' => $topRooms,
            'pendingBookings' => $pendingBookings,
            'todayBookings' => $todayBookings,
        ]);
    }
}
