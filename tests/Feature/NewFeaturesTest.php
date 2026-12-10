<?php

namespace Tests\Feature;

use App\Models\Agenda;
use App\Models\AgendaLog;
use App\Models\Official;
use App\Models\PushSubscription;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NewFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private function unitWithOfficial(string $name): array
    {
        $unit = Unit::create(['name' => $name, 'leader_title' => 'Karo', 'sort_order' => 1, 'active' => true]);
        $official = Official::create(['unit_id' => $unit->id, 'name' => "Karo $name", 'position' => 'Kepala', 'active' => true]);

        return [$unit, $official];
    }

    private function tu(Unit $unit): User
    {
        return User::create(['name' => "TU {$unit->name}", 'username' => 'tu-'.strtolower(str_replace(' ', '', $unit->name)), 'password' => 'rahasia123', 'role' => 'tu', 'unit_id' => $unit->id]);
    }

    private function agendaRow(array $over = []): array
    {
        return array_merge([
            'status' => 'rapat_luar', 'title' => 'Rapat A', 'location' => 'Bappenas',
            'start_date' => '2026-12-14', 'end_date' => '2026-12-14', 'start_time' => '09:00', 'end_time' => '10:00',
        ], $over);
    }

    public function test_tu_can_save_several_agendas_at_once(): void
    {
        [$unit] = $this->unitWithOfficial('Biro MKDI');
        $tu = $this->tu($unit);

        $this->actingAs($tu)->post('/input/agenda/batch', ['agendas' => [
            $this->agendaRow(),
            $this->agendaRow(['title' => 'Rapat B', 'start_time' => '13:00', 'end_time' => '14:00']),
            $this->agendaRow(['status' => 'cuti', 'title' => 'Cuti', 'location' => '-', 'start_date' => '2026-12-15', 'end_date' => '2026-12-16', 'start_time' => null, 'end_time' => null]),
        ]])->assertRedirect()->assertSessionHas('success', '3 agenda berhasil disimpan.');

        $this->assertSame(3, Agenda::where('unit_id', $unit->id)->count());
    }

    public function test_batch_is_all_or_nothing_and_errors_point_to_the_row(): void
    {
        [$unit] = $this->unitWithOfficial('Biro MKDI');

        $this->actingAs($this->tu($unit))->post('/input/agenda/batch', ['agendas' => [
            $this->agendaRow(),
            $this->agendaRow(['title' => '']),
        ]])->assertSessionHasErrors(['agendas.1.title']);

        $this->assertSame(0, Agenda::count());
    }

    public function test_sesmenko_schedules_and_cancels_a_meeting_for_all_participants(): void
    {
        [, $o1] = $this->unitWithOfficial('Biro MKDI');
        [, $o2] = $this->unitWithOfficial('Biro HKS');
        $ses = User::create(['name' => 'TU Sesmenko', 'username' => 'tu-sesmenko', 'password' => 'rahasia123', 'role' => 'sesmenko']);

        $this->actingAs($ses)->post('/rapat', [
            'official_ids' => [$o1->id, $o2->id], 'date' => '2026-12-14', 'start_time' => '10:00', 'end_time' => '11:00',
            'title' => 'Rapat pimpinan', 'location' => 'Ruang Rapat Sesmenko', 'status' => 'kantor',
        ])->assertSessionHasNoErrors();

        $agendas = Agenda::all();
        $this->assertCount(2, $agendas);
        $this->assertNotNull($agendas[0]->meeting_uid);
        $this->assertSame($agendas[0]->meeting_uid, $agendas[1]->meeting_uid);

        $this->actingAs($ses)->delete('/rapat/'.$agendas[0]->meeting_uid)->assertRedirect();
        $this->assertSame(0, Agenda::count());
    }

    public function test_meeting_is_rejected_when_a_participant_is_busy(): void
    {
        [$unit, $o1] = $this->unitWithOfficial('Biro MKDI');
        Agenda::create(['unit_id' => $unit->id, 'official_id' => $o1->id] + $this->agendaRow(['start_time' => '09:30', 'end_time' => '11:00']));
        $ses = User::create(['name' => 'TU Sesmenko', 'username' => 'tu-sesmenko', 'password' => 'rahasia123', 'role' => 'sesmenko']);

        $this->actingAs($ses)->post('/rapat', [
            'official_ids' => [$o1->id], 'date' => '2026-12-14', 'start_time' => '10:00', 'end_time' => '11:00',
            'title' => 'Rapat', 'location' => 'Ruang', 'status' => 'kantor',
        ])->assertSessionHasErrors('official_ids');
    }

    public function test_tu_cannot_schedule_meetings(): void
    {
        [$unit, $o1] = $this->unitWithOfficial('Biro MKDI');

        $this->actingAs($this->tu($unit))->post('/rapat', [
            'official_ids' => [$o1->id], 'date' => '2026-12-14', 'start_time' => '10:00', 'end_time' => '11:00',
            'title' => 'Rapat', 'location' => 'Ruang', 'status' => 'kantor',
        ])->assertRedirect();
        $this->assertSame(0, Agenda::count());
    }

    public function test_changes_are_logged_with_user_and_diff(): void
    {
        [$unit] = $this->unitWithOfficial('Biro MKDI');
        $tu = $this->tu($unit);
        $this->actingAs($tu)->post('/input/agenda/batch', ['agendas' => [$this->agendaRow()]]);
        $agenda = Agenda::first();

        $this->actingAs($tu)->put("/input/agenda/{$agenda->id}", $this->agendaRow(['location' => 'Kementan', 'start_time' => '09:30', 'end_time' => '10:30']));
        $this->actingAs($tu)->delete("/input/agenda/{$agenda->id}");

        $logs = AgendaLog::orderBy('id')->get();
        $this->assertSame(['dibuat', 'diubah', 'dihapus'], $logs->pluck('action')->all());
        $this->assertSame($tu->id, $logs[1]->user_id);
        $this->assertSame(['Bappenas', 'Kementan'], $logs[1]->changes['location']);
        $this->assertSame(['09:00', '09:30'], $logs[1]->changes['start_time']);
        $this->assertArrayNotHasKey('title', $logs[1]->changes);

        $this->actingAs($tu)->get('/riwayat')->assertOk();
    }

    public function test_tv_page_is_public(): void
    {
        $this->unitWithOfficial('Biro MKDI');
        $this->get('/tv')->assertOk()->assertSee('Tv\/Index', false);
    }

    public function test_push_subscription_is_stored_and_reminder_targets_units_without_agenda(): void
    {
        [$unit] = $this->unitWithOfficial('Biro MKDI');
        $tu = $this->tu($unit);

        $this->actingAs($tu)->postJson('/push/subscribe', [
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/abc', 'keys' => ['p256dh' => 'x', 'auth' => 'y'],
        ])->assertOk();
        $this->assertSame(1, PushSubscription::where('user_id', $tu->id)->count());

        $this->artisan('agenda:ingatkan --dry')
            ->expectsOutputToContain('Biro MKDI: belum diisi, 1 perangkat')
            ->assertExitCode(0);
    }

    public function test_admin_master_data_pages_send_what_the_new_ui_needs(): void
    {
        [$unit] = $this->unitWithOfficial('MKDI');
        $this->tu($unit);
        $admin = User::create(['name' => 'Admin', 'username' => 'admin', 'password' => 'rahasia123', 'role' => 'admin']);

        $this->actingAs($admin)->get('/admin/unit')->assertOk()
            ->assertInertia(fn ($p) => $p->component('Admin/Units')
                ->where('units.0.official_name', 'Karo MKDI')->where('units.0.users_count', 1));

        $this->actingAs($admin)->get('/admin/akun')->assertOk()
            ->assertInertia(fn ($p) => $p->component('Admin/Users')
                ->has('users', 2)->has('users.0.avatar_style')->has('users.0.avatar_seed')->has('users.0.photo')->has('roles.sesmenko'));
    }

    public function test_login_lasts_a_week(): void
    {
        User::create(['name' => 'Admin', 'username' => 'admin', 'password' => 'rahasia123', 'role' => 'admin']);
        $res = $this->post('/login', ['username' => 'admin', 'password' => 'rahasia123', 'remember' => true]);

        $this->assertSame(10080, config('session.lifetime'));
        $cookie = collect($res->headers->getCookies())->first(fn ($c) => str_starts_with($c->getName(), 'remember_web_'));
        $this->assertNotNull($cookie);
        $days = ($cookie->getExpiresTime() - time()) / 86400;
        $this->assertEqualsWithDelta(7, $days, 0.1);
    }

    public function test_user_can_change_own_display_name_only(): void
    {
        [$unit] = $this->unitWithOfficial('MKDI');
        $tu = $this->tu($unit);

        $this->actingAs($tu)->put('/profil/nama', ['name' => '  Rina TU MKDI  '])->assertSessionHasNoErrors();
        $tu->refresh();
        $this->assertSame('Rina TU MKDI', $tu->name);
        $this->assertSame('tu-mkdi', $tu->username);
        $this->assertSame('tu', $tu->role);

        $this->actingAs($tu)->put('/profil/nama', ['name' => ''])->assertSessionHasErrors('name');
        $this->actingAs($tu)->put('/profil/nama', ['name' => 'X', 'role' => 'admin'])->assertSessionHasErrors('name');
        $this->assertSame('tu', $tu->fresh()->role);
    }

    public function test_old_dotted_tu_usernames_are_renamed_to_dashes(): void
    {
        User::create(['name' => 'A', 'username' => 'tu.kbmn', 'password' => 'rahasia123', 'role' => 'tu']);
        User::create(['name' => 'B', 'username' => 'tu.hks', 'password' => 'rahasia123', 'role' => 'tu']);
        User::create(['name' => 'C', 'username' => 'tu-hks', 'password' => 'rahasia123', 'role' => 'tu']); // sudah ada → dilewati
        User::create(['name' => 'D', 'username' => 'admin', 'password' => 'rahasia123', 'role' => 'admin']);

        (require database_path('migrations/2026_12_10_000005_rename_tu_usernames_to_dash.php'))->up();

        $this->assertEqualsCanonicalizing(['tu-kbmn', 'tu.hks', 'tu-hks', 'admin'], User::pluck('username')->all());
    }

    public function test_seeder_uses_dashed_usernames_and_default_password(): void
    {
        $this->seed();
        $this->assertTrue(User::where('username', 'tu-mkdi')->exists());
        $this->assertTrue(User::where('username', 'tu-sesmenko')->exists());
        $this->assertFalse(User::where('username', 'like', 'tu.%')->exists());
        $this->post('/login', ['username' => 'tu-mkdi', 'password' => 'pangan2026'])->assertSessionHasNoErrors();
        $this->assertAuthenticated();
    }

    public function test_reset_password_command_sets_default_password(): void
    {
        User::create(['name' => 'A', 'username' => 'tu-mkdi', 'password' => 'ganti-segera', 'role' => 'tu']);
        User::create(['name' => 'B', 'username' => 'tu-hks', 'password' => 'ganti-segera', 'role' => 'tu']);
        User::create(['name' => 'C', 'username' => 'admin', 'password' => 'rahasia-admin', 'role' => 'admin']);

        $this->artisan('akun:sandi-awal')->assertExitCode(1);
        $this->artisan('akun:sandi-awal', ['--semua' => true, '--force' => true])->assertExitCode(0);

        $this->assertTrue(\Hash::check('pangan2026', User::where('username', 'tu-mkdi')->first()->password));
        $this->assertTrue(\Hash::check('pangan2026', User::where('username', 'tu-hks')->first()->password));
        $this->assertTrue(\Hash::check('rahasia-admin', User::where('username', 'admin')->first()->password));

        $this->post('/login', ['username' => 'tu-mkdi', 'password' => 'pangan2026'])->assertSessionHasNoErrors();
        $this->assertAuthenticated();
    }
}
