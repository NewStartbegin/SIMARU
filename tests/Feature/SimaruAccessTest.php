<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ActivityLog;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Database\Seeders\RoomSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SimaruAccessTest extends TestCase
{
    use RefreshDatabase;

    private function createRoom(array $overrides = []): Room
    {
        return Room::create([
            'kode' => 'IF-'.fake()->unique()->numerify('###'),
            'nama' => 'Ruang Kelas Informatika',
            'tipe' => Room::TIPE_KELAS,
            'lokasi' => 'Gedung Informatika Lt. 1',
            'kapasitas' => 40,
            'fasilitas' => ['Proyektor', 'AC'],
            'status' => Room::STATUS_TERSEDIA,
            ...$overrides,
        ]);
    }

    public function test_room_seeder_is_repeatable_and_creates_sample_rooms(): void
    {
        $this->seed(RoomSeeder::class);
        $this->seed(RoomSeeder::class);

        $this->assertDatabaseCount('rooms', 8);
        $this->assertDatabaseHas('rooms', [
            'kode' => 'IF-101',
            'nama' => 'Ruang Kelas IF-101',
        ]);
        $this->assertDatabaseHas('rooms', [
            'kode' => 'LAB-AI',
            'status' => Room::STATUS_MAINTENANCE,
        ]);
    }

    public function test_admin_can_filter_rooms_by_floor_without_matching_higher_floor_numbers(): void
    {
        $admin = User::factory()->admin()->create();
        $firstFloorRoom = $this->createRoom([
            'kode' => 'IF-101',
            'lokasi' => 'Gedung Informatika Lt. 1',
        ]);
        $this->createRoom([
            'kode' => 'IF-201',
            'lokasi' => 'Gedung Informatika Lantai 2',
        ]);
        $this->createRoom([
            'kode' => 'IF-1010',
            'lokasi' => 'Gedung Informatika Lantai 10',
        ]);

        $this->actingAs($admin)
            ->get(route('admin.rooms.index', ['lantai' => '1']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Rooms/Index')
                ->where('filters.lantai', '1')
                ->has('rooms.data', 1)
                ->where('rooms.data.0.id', $firstFloorRoom->id)
            );
    }

    public function test_user_can_filter_rooms_by_floor_without_matching_higher_floor_numbers(): void
    {
        $user = User::factory()->create();
        $firstFloorRoom = $this->createRoom([
            'kode' => 'IF-101',
            'lokasi' => 'Gedung Informatika Lt. 1',
        ]);
        $this->createRoom([
            'kode' => 'IF-201',
            'lokasi' => 'Gedung Informatika Lantai 2',
        ]);
        $this->createRoom([
            'kode' => 'IF-1010',
            'lokasi' => 'Gedung Informatika Lantai 10',
        ]);

        $this->actingAs($user)
            ->get(route('user.rooms.index', ['lantai' => '1']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('User/Rooms/Index')
                ->where('filters.lantai', '1')
                ->has('rooms', 1)
                ->where('rooms.0.id', $firstFloorRoom->id)
            );
    }

    public function test_user_room_list_ignores_facility_filter(): void
    {
        $user = User::factory()->create();
        $roomWithProjector = $this->createRoom([
            'kode' => 'IF-ROOM-A',
            'fasilitas' => ['Proyektor'],
        ]);
        $roomWithoutProjector = $this->createRoom([
            'kode' => 'IF-ROOM-B',
            'fasilitas' => ['AC'],
        ]);

        $this->actingAs($user)
            ->get(route('user.rooms.index', ['fasilitas' => 'Proyektor']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('User/Rooms/Index')
                ->has('rooms', 2)
                ->where('rooms.0.id', $roomWithProjector->id)
                ->where('rooms.1.id', $roomWithoutProjector->id)
                ->missing('allFacilities')
                ->missing('filters.fasilitas')
            );
    }

    public function test_room_update_keeps_name_capacity_and_facilities_when_optional_fields_are_blank(): void
    {
        $admin = User::factory()->admin()->create();
        $room = $this->createRoom([
            'nama' => 'Lab Jaringan',
            'kapasitas' => 28,
            'fasilitas' => ['Proyektor', 'AC'],
        ]);

        $this->actingAs($admin)
            ->put(route('admin.rooms.update', $room), [
                'kode' => $room->kode,
                'nama' => '',
                'tipe' => $room->tipe,
                'lokasi' => $room->lokasi,
                'kapasitas' => '',
                'status' => $room->status,
            ])
            ->assertRedirect(route('admin.rooms.index'));

        $room->refresh();
        $this->assertSame('Lab Jaringan', $room->nama);
        $this->assertSame(28, $room->kapasitas);
        $this->assertSame(['Proyektor', 'AC'], $room->fasilitas);
    }

    public function test_repeated_room_delete_returns_a_friendly_response_instead_of_404(): void
    {
        $admin = User::factory()->admin()->create();
        $room = $this->createRoom();
        $url = route('admin.rooms.destroy', $room);

        $this->actingAs($admin)
            ->delete($url)
            ->assertRedirect(route('admin.rooms.index'));

        $this->delete($url)
            ->assertRedirect(route('admin.rooms.index'))
            ->assertSessionHas('status', 'Ruangan tersebut sudah tidak ditemukan. Daftar ruangan telah diperbarui.');

        $this->assertDatabaseMissing('rooms', ['id' => $room->id]);
    }

    public function test_admin_user_list_marks_users_with_related_booking_history(): void
    {
        $admin = User::factory()->admin()->create();
        $borrower = User::factory()->create(['nrp_nip' => 'BORROWER001']);
        $supervisor = User::factory()->dosen()->create(['nrp_nip' => 'SUPERVISOR001']);
        $approver = User::factory()->create(['nrp_nip' => 'APPROVER001']);
        $withoutHistory = User::factory()->create(['nrp_nip' => 'NOHISTORY001']);
        $room = $this->createRoom();

        Booking::create([
        'user_id' => $borrower->id,
        'room_id' => $room->id,
        'dosen_pj_id' => $supervisor->id,
        'approved_by' => $approver->id,
        'tanggal' => Carbon::today()->addDays(2)->format('Y-m-d'),
        'jam_mulai' => '09:00:00',
        'jam_selesai' => '11:00:00',
        'keperluan' => 'Kegiatan dengan riwayat',
        'jumlah_peserta' => 10,
        'status' => Booking::STATUS_DISETUJUI,
        ]);

        foreach ([$borrower, $supervisor, $approver] as $user) {
        $this->actingAs($admin)
            ->get(route('admin.users.index', ['search' => $user->nrp_nip]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('users.data', 1)
                ->where('users.data.0.has_booking_history', true)
            );
        }

        $this->actingAs($admin)
        ->get(route('admin.users.index', ['search' => $withoutHistory->nrp_nip]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 1)
            ->where('users.data.0.has_booking_history', false)
        );
    }

    public function test_admin_can_delete_user_with_booking_history(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();
        $room = $this->createRoom();
        $booking = Booking::create([
        'user_id' => $user->id,
        'room_id' => $room->id,
        'tanggal' => Carbon::today()->addDays(2)->format('Y-m-d'),
        'jam_mulai' => '09:00:00',
        'jam_selesai' => '11:00:00',
        'keperluan' => 'Peminjaman yang akan ikut terhapus',
        'jumlah_peserta' => 10,
        'status' => Booking::STATUS_DIBATALKAN,
        ]);

        $this->actingAs($admin)
        ->delete(route('admin.users.destroy', $user))
        ->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('bookings', ['id' => $booking->id]);
    }

    public function test_guest_is_redirected_to_login_from_dashboard(): void
    {
        $this->get(route('dashboard'))->assertRedirect(route('login'));
    }

    public function test_admin_login_with_nrp_nip_redirects_to_admin_dashboard(): void
    {
        $admin = User::factory()->admin()->create([
            'nrp_nip' => 'ADMIN999',
            'password' => 'SecretPass123',
        ]);

        $this->post(route('login'), ['nrp_nip' => 'ADMIN999', 'password' => 'SecretPass123'])
            ->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin);
    }

    public function test_admin_user_list_includes_each_users_latest_successful_login(): void
    {
        $admin = User::factory()->admin()->create(['created_at' => now()->subMinute()]);
        $user = User::factory()->create(['created_at' => now()]);
        $lastLogin = now()->subHours(2)->startOfSecond();

        ActivityLog::create([
            'user_id' => $user->id,
            'aksi' => 'login',
            'keterangan' => 'Login pertama.',
            'created_at' => $lastLogin->copy()->subHour(),
        ]);
        ActivityLog::create([
            'user_id' => $user->id,
            'aksi' => 'login',
            'keterangan' => 'Login terakhir.',
            'created_at' => $lastLogin,
        ]);

        $this->actingAs($admin)
            ->get(route('admin.users.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Users/Index')
                ->where('users.data.0.id', $user->id)
                ->where('users.data.0.last_login_at', $lastLogin->format('Y-m-d H:i:s'))
                ->where('users.data.1.last_login_at', null)
            );
    }

    public function test_admin_user_list_is_limited_to_ten_users_per_page(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->count(10)->create();

        $this->actingAs($admin)
            ->get(route('admin.users.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Users/Index')
                ->has('users.data', 10)
                ->where('users.per_page', 10)
                ->where('users.total', 11)
            );

        $this->get(route('admin.users.index', ['page' => 2]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('users.data', 1)
                ->where('users.per_page', 10)
            );
    }

    public function test_inactive_account_cannot_log_in(): void
    {
        $user = User::factory()->inactive()->create([
            'nrp_nip' => '5025239999',
            'password' => 'SecretPass123',
        ]);

        $this->from(route('login'))->post(route('login'), [
            'nrp_nip' => $user->nrp_nip,
            'password' => 'SecretPass123',
        ])->assertRedirect(route('login'))->assertSessionHasErrors('nrp_nip');

        $this->assertGuest();
    }

    public function test_public_registration_routes_are_disabled(): void
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register', ['name' => 'Intruder'])->assertNotFound();
    }

    public function test_regular_user_cannot_access_admin_routes(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.users.index'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.rooms.index'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.bookings.index'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.reports.index'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.activity-logs.index'))->assertForbidden();
    }

    public function test_admin_can_create_reset_password_and_deactivate_user(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.users.store'), [
            'name' => 'Rina Putri',
            'nrp_nip' => '5025231055',
            'email' => 'rina@simaru.ac.id',
            'password' => 'StrongPass123',
            'password_confirmation' => 'StrongPass123',
            'role' => 'user',
            'kategori' => 'mahasiswa',
            'no_hp' => '08123456789',
        ])->assertRedirect(route('admin.users.index'));

        $created = User::where('nrp_nip', '5025231055')->firstOrFail();
        $this->assertTrue($created->is_active);

        // Reset password
        $this->actingAs($admin)->post(route('admin.users.reset-password', $created), [
            'new_password' => 'ResetPass123',
        ])->assertRedirect();

        $created->refresh();
        $this->assertTrue(Hash::check('ResetPass123', $created->password));

        // Deactivate (not delete)
        $this->actingAs($admin)->patch(route('admin.users.toggle-active', $created))
            ->assertRedirect();

        $this->assertFalse($created->fresh()->is_active);
        $this->assertDatabaseHas('users', ['id' => $created->id]);

        // Delete
        $this->actingAs($admin)->delete(route('admin.users.destroy', $created))
            ->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseMissing('users', ['id' => $created->id]);
    }

    public function test_admin_user_password_validation_errors_are_in_indonesian(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();

        $this->actingAs($admin)
            ->put(route('admin.users.update', $user), [
                'name' => $user->name,
                'nrp_nip' => $user->nrp_nip,
                'email' => 'email-tidak-valid',
                'role' => 'user',
                'kategori' => 'mahasiswa',
                'no_hp' => '',
                'is_active' => true,
                'password' => 'lowercase123',
                'password_confirmation' => 'lowercase123',
            ])
            ->assertSessionHasErrors([
                'email' => 'Format email tidak valid.',
                'password' => 'Password harus mengandung huruf besar dan huruf kecil.',
            ]);

        $this->post(route('admin.users.reset-password', $user), [
            'new_password' => 'lowercase123',
        ])->assertSessionHasErrors([
            'new_password' => 'Password harus mengandung huruf besar dan huruf kecil.',
        ]);
    }

    public function test_last_active_admin_cannot_be_deactivated(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->patch(route('admin.users.toggle-active', $admin))
            ->assertSessionHasErrors('user');

        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_last_active_admin_cannot_be_deleted(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->delete(route('admin.users.destroy', $admin))
            ->assertSessionHasErrors('user');

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_booking_business_rules_are_strictly_enforced(): void
    {
        $mahasiswa = User::factory()->create(['kategori' => User::KATEGORI_MAHASISWA]);
        $dosen = User::factory()->dosen()->create();
        $room = $this->createRoom(['kapasitas' => 20]);
        $maintenanceRoom = $this->createRoom(['status' => Room::STATUS_MAINTENANCE]);
        $validDate = Carbon::today()->addDays(2)->format('Y-m-d');

        // 1. Mahasiswa without Dosen PJ rejected
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $room->id,
            'tanggal' => $validDate,
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
            'keperluan' => 'Diskusi Proyek Akhir',
            'jumlah_peserta' => 10,
        ])->assertSessionHasErrors('dosen_pj_id');

        // 2. Maintenance room rejected
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $maintenanceRoom->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $validDate,
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
            'keperluan' => 'Diskusi Proyek Akhir',
            'jumlah_peserta' => 10,
        ])->assertSessionHasErrors('room_id');

        // 3. Exceeding capacity rejected
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $validDate,
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
            'keperluan' => 'Diskusi Proyek Akhir',
            'jumlah_peserta' => 25,
        ])->assertSessionHasErrors('jumlah_peserta');

        // 4. Exceeding max 4 hours duration rejected
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $validDate,
            'jam_mulai' => '08:00',
            'jam_selesai' => '14:00',
            'keperluan' => 'Marathon Coding',
            'jumlah_peserta' => 10,
        ])->assertSessionHasErrors('jam_selesai');

        // 5. Same-day (violates H-1) rejected
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => Carbon::today()->format('Y-m-d'),
            'jam_mulai' => '19:00',
            'jam_selesai' => '20:00',
            'keperluan' => 'Rapat Mendadak',
            'jumlah_peserta' => 5,
        ])->assertSessionHasErrors('tanggal');

        // 6. Valid booking succeeds
        $this->actingAs($mahasiswa)->post(route('user.bookings.store'), [
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $validDate,
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
            'keperluan' => 'Asistensi Praktikum Web',
            'jumlah_peserta' => 15,
        ])->assertRedirect(route('user.bookings.index'));

        $booking = Booking::firstOrFail();
        $this->assertSame(Booking::STATUS_MENUNGGU, $booking->status);
    }

    public function test_admin_approval_prevents_conflicts_and_notifies_user(): void
    {
        $admin = User::factory()->admin()->create();
        $mhs1 = User::factory()->create();
        $mhs2 = User::factory()->create();
        $dosen = User::factory()->dosen()->create();
        $room = $this->createRoom();
        $date = Carbon::today()->addDays(2)->format('Y-m-d');

        $b1 = Booking::create([
            'user_id' => $mhs1->id,
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $date,
            'jam_mulai' => '09:00:00',
            'jam_selesai' => '11:00:00',
            'keperluan' => 'Kegiatan A',
            'jumlah_peserta' => 20,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        $b2 = Booking::create([
            'user_id' => $mhs2->id,
            'room_id' => $room->id,
            'dosen_pj_id' => $dosen->id,
            'tanggal' => $date,
            'jam_mulai' => '10:00:00',
            'jam_selesai' => '12:00:00',
            'keperluan' => 'Kegiatan B Bentrok',
            'jumlah_peserta' => 15,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        // Approve b1 -> OK + sends notification
        $this->actingAs($admin)->post(route('admin.bookings.approve', $b1), [
            'catatan_admin' => 'Silakan gunakan ruangan dengan tertib.',
        ])->assertRedirect();

        $this->assertSame(Booking::STATUS_DISETUJUI, $b1->fresh()->status);
        $this->assertTrue(Notification::where('user_id', $mhs1->id)->where('booking_id', $b1->id)->exists());

        // Approve overlapping b2 -> Blocked by conflict check!
        $this->actingAs($admin)->post(route('admin.bookings.approve', $b2))
            ->assertSessionHasErrors('booking');

        $this->assertSame(Booking::STATUS_MENUNGGU, $b2->fresh()->status);

        // User cannot edit approved booking
        $this->actingAs($mhs1)->get(route('user.bookings.edit', $b1))
            ->assertRedirect(route('user.bookings.index'));
    }

    public function test_booking_service_auto_expires_and_completes_bookings(): void
    {
        $user = User::factory()->create();
        $room = $this->createRoom();
        $yesterday = Carbon::yesterday()->format('Y-m-d');

        $pendingPast = Booking::create([
            'user_id' => $user->id,
            'room_id' => $room->id,
            'tanggal' => $yesterday,
            'jam_mulai' => '09:00:00',
            'jam_selesai' => '11:00:00',
            'keperluan' => 'Tidak sempat diproses',
            'jumlah_peserta' => 10,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        $approvedPast = Booking::create([
            'user_id' => $user->id,
            'room_id' => $room->id,
            'tanggal' => $yesterday,
            'jam_mulai' => '13:00:00',
            'jam_selesai' => '15:00:00',
            'keperluan' => 'Sudah selesai dilaksanakan',
            'jumlah_peserta' => 10,
            'status' => Booking::STATUS_DISETUJUI,
        ]);

        $result = app(BookingService::class)->syncStatuses();

        $this->assertSame(1, $result['expired']);
        $this->assertSame(1, $result['completed']);
        $this->assertSame(Booking::STATUS_KEDALUWARSA, $pendingPast->fresh()->status);
        $this->assertSame(Booking::STATUS_SELESAI, $approvedPast->fresh()->status);
    }

    public function test_admin_can_export_reports_pdf_and_excel(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get(route('admin.reports.index'))->assertOk();
        $this->actingAs($admin)->get(route('admin.reports.export-excel'))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.ms-excel; charset=UTF-8');
        $this->actingAs($admin)->get(route('admin.reports.export-pdf'))
            ->assertOk();
    }
}
