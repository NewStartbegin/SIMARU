<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $now = Carbon::now();
        $today = $now->copy()->startOfDay();
        $todayStr = $today->format('Y-m-d');
        $currentTime = $now->format('H:i:s');

        $totalRooms = Room::count();
        $maintenanceRooms = Room::where('status', Room::STATUS_MAINTENANCE)->count();

        // Ruangan yang sedang digunakan saat ini berdasarkan jadwal aktual (status disetujui & sedang berlangsung)
        $inUseRooms = Booking::query()
            ->join('rooms', 'rooms.id', '=', 'bookings.room_id')
            ->where('rooms.status', Room::STATUS_TERSEDIA)
            ->whereDate('bookings.tanggal', $todayStr)
            ->where('bookings.status', Booking::STATUS_DISETUJUI)
            ->where('bookings.jam_mulai', '<=', $currentTime)
            ->where('bookings.jam_selesai', '>', $currentTime)
            ->distinct('bookings.room_id')
            ->count('bookings.room_id');

        $availableNowRooms = max(0, $totalRooms - $maintenanceRooms - $inUseRooms);

        // Rentang waktu untuk Tren Peminjaman (7 hari terakhir, 30 hari terakhir, bulan ini)
        $start7d = $today->copy()->subDays(6);
        $start30d = $today->copy()->subDays(29);
        $startMonth = $today->copy()->startOfMonth();
        $endMonth = $today->copy()->endOfMonth();

        $earliestTrendDate = $start30d->lt($startMonth) ? $start30d : $startMonth;
        $latestTrendDate = $today->gt($endMonth) ? $today : $endMonth;

        $trendBookings = Booking::query()
            ->whereDate('tanggal', '>=', $earliestTrendDate->format('Y-m-d'))
            ->whereDate('tanggal', '<=', $latestTrendDate->format('Y-m-d'))
            ->get(['tanggal', 'status']);

        $groupedByDate = $trendBookings->groupBy(
            fn (Booking $b) => $b->tanggal instanceof Carbon ? $b->tanggal->format('Y-m-d') : substr((string) $b->tanggal, 0, 10)
        );

        $bookingTrends = [
            '7d' => $this->buildTrendSeries($start7d, $today, $groupedByDate),
            '30d' => $this->buildTrendSeries($start30d, $today, $groupedByDate),
            'month' => $this->buildTrendSeries($startMonth, $endMonth, $groupedByDate),
        ];

        // Ruangan paling sering digunakan (30 hari terakhir, hanya frekuensi > 0, maks. 5)
        $topRooms = Room::query()
            ->select('rooms.id', 'rooms.kode', 'rooms.nama', 'rooms.tipe', 'rooms.kapasitas', 'rooms.status')
            ->join('bookings', function ($join) use ($start30d, $todayStr) {
                $join->on('rooms.id', '=', 'bookings.room_id')
                    ->whereIn('bookings.status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])
                    ->whereDate('bookings.tanggal', '>=', $start30d->format('Y-m-d'))
                    ->whereDate('bookings.tanggal', '<=', $todayStr);
            })
            ->groupBy('rooms.id', 'rooms.kode', 'rooms.nama', 'rooms.tipe', 'rooms.kapasitas', 'rooms.status')
            ->selectRaw('COUNT(bookings.id) as total_bookings')
            ->orderByDesc('total_bookings')
            ->orderBy('rooms.kode')
            ->limit(5)
            ->get();

        $pendingBookings = Booking::with(['user:id,name,nrp_nip,kategori', 'room:id,kode,nama,tipe', 'dosenPj:id,name'])
            ->where('status', Booking::STATUS_MENUNGGU)
            ->orderBy('tanggal')
            ->orderBy('jam_mulai')
            ->limit(6)
            ->get();

        $todayBookings = Booking::with(['user:id,name,nrp_nip,kategori', 'room:id,kode,nama'])
            ->whereDate('tanggal', $todayStr)
            ->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])
            ->orderBy('jam_mulai')
            ->get();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total_rooms' => $totalRooms,
                'available_rooms' => $totalRooms - $maintenanceRooms,
                'maintenance_rooms' => $maintenanceRooms,
                'today_bookings' => $todayBookings->count(),
                'pending_bookings' => Booking::where('status', Booking::STATUS_MENUNGGU)->count(),
                'active_users' => User::where('is_active', true)->count(),
                'total_users' => User::count(),
            ],
            'roomStatus' => [
                'total' => $totalRooms,
                'available' => $availableNowRooms,
                'in_use' => $inUseRooms,
                'maintenance' => $maintenanceRooms,
            ],
            'bookingTrends' => $bookingTrends,
            'topRoomsPeriod' => '30 Hari Terakhir',
            'topRooms' => $topRooms,
            'pendingBookings' => $pendingBookings,
            'todayBookings' => $todayBookings,
        ]);
    }

    /**
     * @param  Collection<string, Collection<int, Booking>>  $groupedByDate
     * @return list<array{date: string, label: string, full_date: string, total: int, approved: int, pending: int}>
     */
    private function buildTrendSeries(Carbon $start, Carbon $end, Collection $groupedByDate): array
    {
        $series = [];
        $period = CarbonPeriod::create($start, $end);

        foreach ($period as $date) {
            $key = $date->format('Y-m-d');
            /** @var Collection<int, Booking> $dayItems */
            $dayItems = $groupedByDate->get($key, collect());

            $approved = $dayItems->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])->count();
            $pending = $dayItems->where('status', Booking::STATUS_MENUNGGU)->count();

            $series[] = [
                'date' => $key,
                'label' => $date->locale('id')->translatedFormat('d M'),
                'short_label' => $date->format('d/m'),
                'full_date' => $date->locale('id')->translatedFormat('d M Y'),
                'total' => $dayItems->count(),
                'approved' => $approved,
                'pending' => $pending,
            ];
        }

        return $series;
    }
}
