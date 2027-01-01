<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomRequest;
use App\Http\Requests\Admin\UpdateRoomRequest;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Room;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RoomsController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $tipe = trim((string) $request->query('tipe', ''));
        $status = trim((string) $request->query('status', ''));
        $lantai = trim((string) $request->query('lantai', ''));

        $rooms = Room::query()
            ->withCount(['bookings as approved_bookings_count' => fn ($q) => $q->whereIn('status', [Booking::STATUS_DISETUJUI, Booking::STATUS_SELESAI])])
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('kode', 'like', "%{$search}%")
                    ->orWhere('nama', 'like', "%{$search}%")
                    ->orWhere('lokasi', 'like', "%{$search}%");
            }))
            ->when(in_array($tipe, Room::TIPE_LIST, true), fn ($q) => $q->where('tipe', $tipe))
            ->when(in_array($status, [Room::STATUS_TERSEDIA, Room::STATUS_MAINTENANCE], true), fn ($q) => $q->where('status', $status))
            ->when(in_array($lantai, ['1', '2', '3', '4'], true), fn ($query) => $query->atFloor($lantai))
            ->orderBy('kode')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Admin/Rooms/Index', [
            'rooms' => $rooms,
            'filters' => [
                'search' => $search,
                'tipe' => $tipe,
                'status' => $status,
                'lantai' => in_array($lantai, ['1', '2', '3', '4'], true) ? $lantai : '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Rooms/Create');
    }

    public function store(StoreRoomRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $fotoPath = null;
        if ($request->hasFile('foto')) {
            $fotoPath = $request->file('foto')->store('rooms', 'public');
        }

        $room = Room::create([
            'kode' => strtoupper(trim($validated['kode'])),
            'nama' => trim($validated['nama']),
            'tipe' => $validated['tipe'],
            'lokasi' => trim($validated['lokasi']),
            'kapasitas' => (int) $validated['kapasitas'],
            'fasilitas' => $this->normalizeFasilitas($request->input('fasilitas')),
            'foto' => $fotoPath,
            'status' => $validated['status'],
            'deskripsi' => $validated['deskripsi'] ?: null,
        ]);

        ActivityLog::record(
            'create_room',
            "Menambahkan ruangan baru {$room->kode} - {$room->nama}.",
            $request->user()->id,
            $request
        );

        return redirect()->route('admin.rooms.index')
            ->with('success', "Ruangan {$room->kode} ({$room->nama}) berhasil ditambahkan.");
    }

    public function edit(Room $room): Response
    {
        return Inertia::render('Admin/Rooms/Edit', [
            'room' => $room,
        ]);
    }

    public function update(UpdateRoomRequest $request, Room $room): RedirectResponse
    {
        $validated = $request->validated();

        $fotoPath = $room->foto;

        if ($request->boolean('remove_foto') && $fotoPath) {
            Storage::disk('public')->delete($fotoPath);
            $fotoPath = null;
        }

        if ($request->hasFile('foto')) {
            if ($fotoPath) {
                Storage::disk('public')->delete($fotoPath);
            }
            $fotoPath = $request->file('foto')->store('rooms', 'public');
        }

        $room->update([
            'kode' => strtoupper(trim($validated['kode'])),
            'nama' => trim($validated['nama'] ?? '') ?: $room->nama,
            'tipe' => $validated['tipe'],
            'lokasi' => trim($validated['lokasi']),
            'kapasitas' => $validated['kapasitas'] ?? $room->kapasitas,
            'fasilitas' => $request->exists('fasilitas')
                ? $this->normalizeFasilitas($request->input('fasilitas'))
                : ($room->fasilitas ?? []),
            'foto' => $fotoPath,
            'status' => $validated['status'],
            'deskripsi' => array_key_exists('deskripsi', $validated)
                ? ($validated['deskripsi'] ?: null)
                : $room->deskripsi,
        ]);

        ActivityLog::record(
            'update_room',
            "Memperbarui data ruangan {$room->kode} - {$room->nama}.",
            $request->user()->id,
            $request
        );

        return redirect()->route('admin.rooms.index')
            ->with('success', "Data ruangan {$room->kode} berhasil diperbarui.");
    }

    public function toggleStatus(Request $request, Room $room): RedirectResponse
    {
        $newStatus = $room->status === Room::STATUS_TERSEDIA
            ? Room::STATUS_MAINTENANCE
            : Room::STATUS_TERSEDIA;

        $room->update(['status' => $newStatus]);

        ActivityLog::record(
            'toggle_room_status',
            "Mengubah status ruangan {$room->kode} ({$room->nama}) menjadi {$newStatus}.",
            $request->user()->id,
            $request
        );

        return back()->with('success', "Status ruangan {$room->kode} diubah menjadi ".($newStatus === Room::STATUS_TERSEDIA ? 'Tersedia.' : 'Maintenance.'));
    }

    public function destroy(Request $request, string $roomId): RedirectResponse
    {
        $room = Room::find($roomId);

        if (! $room) {
            return redirect()->route('admin.rooms.index')
                ->with('status', 'Ruangan tersebut sudah tidak ditemukan. Daftar ruangan telah diperbarui.');
        }

        $hasActiveBookings = $room->bookings()
            ->whereIn('status', [Booking::STATUS_MENUNGGU, Booking::STATUS_DISETUJUI])
            ->whereDate('tanggal', '>=', now()->toDateString())
            ->exists();

        if ($hasActiveBookings) {
            throw ValidationException::withMessages([
                'room' => "Ruangan {$room->kode} tidak dapat dihapus karena masih memiliki peminjaman aktif atau menunggu persetujuan. Ubah status ke maintenance jika ingin menonaktifkan sementara.",
            ]);
        }

        if ($room->foto) {
            Storage::disk('public')->delete($room->foto);
        }

        $kode = $room->kode;
        $nama = $room->nama;
        $room->delete();

        ActivityLog::record(
            'delete_room',
            "Menghapus ruangan {$kode} - {$nama}.",
            $request->user()->id,
            $request
        );

        return redirect()->route('admin.rooms.index')
            ->with('success', "Ruangan {$kode} berhasil dihapus.");
    }

    /**
     * @return list<string>
     */
    private function normalizeFasilitas(mixed $raw): array
    {
        if (is_array($raw)) {
            return array_values(array_unique(array_filter(array_map(fn ($v) => trim((string) $v), $raw))));
        }

        if (is_string($raw) && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return array_values(array_unique(array_filter(array_map(fn ($v) => trim((string) $v), $decoded))));
            }

            return array_values(array_unique(array_filter(array_map('trim', explode(',', $raw)))));
        }

        return [];
    }
}
