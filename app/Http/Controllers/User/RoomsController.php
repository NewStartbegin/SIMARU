<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RoomsController extends Controller
{
    public function index(Request $request, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $search = trim((string) $request->query('search', ''));
        $tipe = trim((string) $request->query('tipe', ''));
        $lantai = trim((string) $request->query('lantai', ''));
        $kapasitasMin = $request->query('kapasitas_min');
        $fasilitas = trim((string) $request->query('fasilitas', ''));
        $tanggal = trim((string) $request->query('tanggal', ''));
        $jamMulai = trim((string) $request->query('jam_mulai', ''));
        $jamSelesai = trim((string) $request->query('jam_selesai', ''));
        $hanyaTersedia = $request->boolean('hanya_tersedia', false);

        $hasTimeFilter = $tanggal !== '' && $jamMulai !== '' && $jamSelesai !== '' && $jamMulai < $jamSelesai;

        $rooms = Room::query()
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('kode', 'like', "%{$search}%")
                    ->orWhere('nama', 'like', "%{$search}%")
                    ->orWhere('lokasi', 'like', "%{$search}%");
            }))
            ->when(in_array($tipe, Room::TIPE_LIST, true), fn ($q) => $q->where('tipe', $tipe))
            ->when(in_array($lantai, ['1', '2', '3', '4'], true), fn ($q) => $q->atFloor($lantai))
            ->when(is_numeric($kapasitasMin) && (int) $kapasitasMin > 0, fn ($q) => $q->where('kapasitas', '>=', (int) $kapasitasMin))
            ->when($hanyaTersedia, fn ($q) => $q->where('status', Room::STATUS_TERSEDIA))
            ->orderBy('kode')
            ->get();

        // Filter fasilitas di PHP agar kompatibel lintas SQLite & MySQL (case-insensitive)
        if ($fasilitas !== '') {
            $needle = mb_strtolower($fasilitas);
            $rooms = $rooms->filter(function (Room $room) use ($needle) {
                $list = is_array($room->fasilitas) ? $room->fasilitas : [];
                foreach ($list as $item) {
                    if (str_contains(mb_strtolower((string) $item), $needle)) {
                        return true;
                    }
                }

                return false;
            })->values();
        }

        // Cek ketersediaan jadwal bila user mengisi tanggal + jam
        $conflictingRoomIds = [];
        if ($hasTimeFilter) {
            $startNorm = $bookingService->normalizeTime($jamMulai);
            $endNorm = $bookingService->normalizeTime($jamSelesai);

            $conflictingRoomIds = Booking::query()
                ->whereDate('tanggal', $tanggal)
                ->where('status', Booking::STATUS_DISETUJUI)
                ->where('jam_mulai', '<', $endNorm)
                ->where('jam_selesai', '>', $startNorm)
                ->pluck('room_id')
                ->unique()
                ->all();
        }

        $roomsMapped = $rooms->map(function (Room $room) use ($hasTimeFilter, $conflictingRoomIds) {
            $slotAvailable = $room->isAvailable() && (! $hasTimeFilter || ! in_array($room->id, $conflictingRoomIds, true));

            return [
                ...$room->toArray(),
                'slot_available' => $slotAvailable,
                'has_conflict_in_slot' => $hasTimeFilter && in_array($room->id, $conflictingRoomIds, true),
            ];
        });

        if ($hanyaTersedia && $hasTimeFilter) {
            $roomsMapped = $roomsMapped->filter(fn ($r) => $r['slot_available'])->values();
        }

        // Daftar unik semua fasilitas untuk dropdown/pilihan cepat
        $allFacilities = Room::query()
            ->pluck('fasilitas')
            ->flatten()
            ->filter()
            ->unique()
            ->sort()
            ->values();

        return Inertia::render('User/Rooms/Index', [
            'rooms' => $roomsMapped,
            'allFacilities' => $allFacilities,
            'hasTimeFilter' => $hasTimeFilter,
            'filters' => [
                'search' => $search,
                'tipe' => $tipe,
                'lantai' => in_array($lantai, ['1', '2', '3', '4'], true) ? $lantai : '',
                'kapasitas_min' => $kapasitasMin ? (string) $kapasitasMin : '',
                'fasilitas' => $fasilitas,
                'tanggal' => $tanggal,
                'jam_mulai' => $jamMulai,
                'jam_selesai' => $jamSelesai,
                'hanya_tersedia' => $hanyaTersedia,
            ],
        ]);
    }

    public function show(Room $room, BookingService $bookingService): Response
    {
        $bookingService->syncStatuses();

        $upcomingBookings = Booking::with(['user:id,name,kategori', 'dosenPj:id,name'])
            ->where('room_id', $room->id)
            ->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_MENUNGGU])
            ->whereDate('tanggal', '>=', Carbon::today()->format('Y-m-d'))
            ->orderBy('tanggal')
            ->orderBy('jam_mulai')
            ->limit(20)
            ->get();

        return Inertia::render('User/Rooms/Show', [
            'room' => $room,
            'upcomingBookings' => $upcomingBookings,
        ]);
    }
}
