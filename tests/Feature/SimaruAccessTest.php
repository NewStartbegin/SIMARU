<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SimaruAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login_from_dashboard(): void
    {
        $this->get(route('dashboard'))->assertRedirect(route('login'));
    }

    public function test_admin_login_redirects_to_admin_dashboard(): void
    {
        $admin = User::factory()->admin()->create(['email' => 'admin@example.test', 'password' => 'SecretPass123']);

        $this->post(route('login'), ['email' => $admin->email, 'password' => 'SecretPass123'])
            ->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin);
    }

    public function test_login_regenerates_the_session_id(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'SecretPass123']);
        $session = app('session')->driver();
        $session->start();
        $oldSessionId = $session->getId();

        $this->post(route('login'), ['email' => $admin->email, 'password' => 'SecretPass123'])
            ->assertRedirect(route('admin.dashboard'));

        $this->assertNotSame($oldSessionId, app('session')->driver()->getId());
    }

    public function test_user_login_redirects_to_user_dashboard(): void
    {
        $user = User::factory()->create(['email' => 'user@example.test', 'password' => 'SecretPass123']);

        $this->post(route('login'), ['email' => $user->email, 'password' => 'SecretPass123'])
            ->assertRedirect(route('user.dashboard'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_login_rejects_incorrect_password(): void
    {
        $user = User::factory()->create(['password' => 'SecretPass123']);

        $this->from(route('login'))->post(route('login'), ['email' => $user->email, 'password' => 'incorrect'])
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_inactive_account_cannot_log_in(): void
    {
        $user = User::factory()->inactive()->create(['password' => 'SecretPass123']);

        $this->from(route('login'))->post(route('login'), ['email' => $user->email, 'password' => 'SecretPass123'])
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_regular_user_cannot_open_admin_pages(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.users.index'))->assertForbidden();
    }

    public function test_public_registration_routes_are_disabled(): void
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register', ['name' => 'Intruder', 'email' => 'intruder@example.test', 'password' => 'SecretPass123'])
            ->assertNotFound();
    }

    public function test_admin_can_create_an_active_user_with_a_hashed_password(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.users.store'), [
            'name' => 'Rina Putri',
            'email' => 'rina@example.test',
            'password' => 'StrongPass123',
            'password_confirmation' => 'StrongPass123',
            'role' => 'user',
        ])->assertRedirect(route('admin.users.index'));

        $created = User::where('email', 'rina@example.test')->firstOrFail();
        $this->assertSame('user', $created->role);
        $this->assertTrue($created->is_active);
        $this->assertNotSame('StrongPass123', $created->password);
        $this->assertTrue(Hash::check('StrongPass123', $created->password));
    }

    public function test_admin_can_create_another_admin(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.users.store'), [
            'name' => 'Admin Baru',
            'email' => 'admin-baru@example.test',
            'password' => 'StrongPass123',
            'password_confirmation' => 'StrongPass123',
            'role' => 'admin',
        ])->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseHas('users', ['email' => 'admin-baru@example.test', 'role' => 'admin', 'is_active' => 1]);
    }

    public function test_admin_cannot_create_an_account_with_a_duplicate_email(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create(['email' => 'used@example.test']);

        $this->actingAs($admin)->from(route('admin.users.create'))->post(route('admin.users.store'), [
            'name' => 'Duplikat',
            'email' => 'used@example.test',
            'password' => 'StrongPass123',
            'password_confirmation' => 'StrongPass123',
            'role' => 'user',
        ])->assertRedirect(route('admin.users.create'))->assertSessionHasErrors('email');
    }

    public function test_admin_cannot_delete_their_own_account(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->delete(route('admin.users.destroy', $admin))->assertSessionHasErrors('user');
        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_last_active_admin_cannot_be_deleted_or_deactivated(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->delete(route('admin.users.destroy', $admin))->assertSessionHasErrors('user');
        $this->actingAs($admin)->put(route('admin.users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'role' => 'admin',
            'is_active' => false,
            'password' => '',
            'password_confirmation' => '',
        ])->assertSessionHasErrors('role');

        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_admin_can_search_users_by_name_or_email(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create(['name' => 'Nadia Hasan', 'email' => 'nadia@example.test']);
        User::factory()->create(['name' => 'Budi Santoso', 'email' => 'budi@example.test']);

        $this->actingAs($admin)->get(route('admin.users.index', ['search' => 'nadia']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Admin/Users/Index')
                ->where('filters.search', 'nadia')
                ->has('users.data', 1)
                ->where('users.data.0.email', 'nadia@example.test'));
    }

    public function test_logout_clears_the_authenticated_user(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('logout'))->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_admin_creation_command_hashes_the_password(): void
    {
        $this->artisan('app:create-admin')
            ->expectsQuestion('Full name', 'SIMARU Administrator')
            ->expectsQuestion('Email address', 'first-admin@example.test')
            ->expectsQuestion('Password (at least 10 characters, with upper, lower, and number)', 'StrongPass123')
            ->expectsQuestion('Confirm password', 'StrongPass123')
            ->assertExitCode(0);

        $admin = User::where('email', 'first-admin@example.test')->firstOrFail();
        $this->assertSame('admin', $admin->role);
        $this->assertTrue($admin->is_active);
        $this->assertTrue(Hash::check('StrongPass123', $admin->password));
    }
}
