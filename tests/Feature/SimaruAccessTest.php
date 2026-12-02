<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

    public function test_guest_is_redirected_to_login_from_dashboard(): void
    {
        $this->get(route('dashboard'))->assertRedirect(route('login'));
    }

    public function test_admin_login_with_nrp_nip_redirects_to_admin_dashboard(): void
    {
        $admin = User::factory()->admin()->create([
            'nrp_nip' => 'ADMIN999',
            'password' => 'SecretPass123',
            'must_change_password' => false,
        ]);

        $this->post(route('login'), ['nrp_nip' => 'ADMIN999', 'password' => 'SecretPass123'])
            ->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin);
    }

    public function test_user_with_must_change_password_is_forced_to_change_password(): void
    {
        $user = User::factory()->mustChangePassword()->create([
            'nrp_nip' => '5025231088',
            'password' => 'Initial123',
        ]);

        $this->post(route('login'), ['nrp_nip' => '5025231088', 'password' => 'Initial123'])
            ->assertRedirect(route('password.force.edit'));

        // Cannot access dashboard before changing password
        $this->actingAs($user)->get(route('user.dashboard'))
            ->assertRedirect(route('password.force.edit'));

        // Complete mandatory password change
        $this->actingAs($user)->post(route('password.force.update'), [
            'current_password' => 'Initial123',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ])->assertRedirect(route('user.dashboard'));

        $user->refresh();
        $this->assertFalse($user->must_change_password);
        $this->assertTrue(Hash::check('NewSecret123', $user->password));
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
            'must_change_password' => true,
        ])->assertRedirect(route('admin.users.index'));

        $created = User::where('nrp_nip', '5025231055')->firstOrFail();
        $this->assertTrue($created->is_active);
        $this->assertTrue($created->must_change_password);

        // Reset password
        $this->actingAs($admin)->post(route('admin.users.reset-password', $created), [
            'new_password' => 'ResetPass123',
        ])->assertRedirect();

        $created->refresh();
        $this->assertTrue($created->must_change_password);
        $this->assertTrue(Hash::check('ResetPass123', $created->password));

        // Deactivate (not delete)
        $this->actingAs($admin)->patch(route('admin.users.toggle-active', $created))
            ->assertRedirect();

        $this->assertFalse($created->fresh()->is_active);
        $this->assertDatabaseHas('users', ['id' => $created->id]);
    }

    public function test_last_active_admin_cannot_be_deactivated(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->patch(route('admin.users.toggle-active', $admin))
            ->assertSessionHasErrors('user');

        $this->assertTrue($admin->fresh()->is_active);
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
