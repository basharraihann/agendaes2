<?php

use App\Models\Agenda;
use App\Models\PushSubscription;
use App\Models\Unit;
use App\Models\User;
use App\Support\Push;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Minishlink\WebPush\VAPID;

/*
 * Pengingat pagi: TU yang agenda pimpinannya untuk hari ini belum diisi
 * mendapat push notification. Dijadwalkan Senin–Jumat pukul 07.00 WIB.
 * Di Hostinger cukup satu cron job: php artisan schedule:run (tiap menit).
 */
Artisan::command('agenda:ingatkan {--dry : Tampilkan saja, tanpa mengirim}', function () {
    $today = Carbon::today('Asia/Jakarta')->toDateString();
    $units = Unit::where('active', true)->with('official')->ordered()->get()->filter->official;
    $filled = Agenda::overlapping($today, $today)->pluck('official_id')->unique();

    $total = 0;
    foreach ($units as $unit) {
        if ($filled->contains($unit->official->id)) {
            continue;
        }
        $userIds = User::where('role', 'tu')->where('unit_id', $unit->id)->where('active', true)->pluck('id');
        $subs = PushSubscription::whereIn('user_id', $userIds)->get();
        $this->line("{$unit->name}: belum diisi, {$subs->count()} perangkat");

        if (! $this->option('dry')) {
            $total += Push::send($subs, [
                'title' => 'Agenda hari ini belum diisi',
                'body' => "Posisi {$unit->official->name} hari ini belum tercatat. Ketuk untuk mengisi agenda.",
                'url' => '/kalender',
                'tag' => 'pengingat-'.$today,
            ]);
        }
    }

    $this->info("Selesai. {$total} notifikasi terkirim.");
})->purpose('Kirim pengingat ke TU yang belum mengisi agenda hari ini');

Schedule::command('agenda:ingatkan')->weekdays()->dailyAt('07:00')->timezone('Asia/Jakarta');

Artisan::command('agenda:vapid', function () {
    $k = VAPID::createVapidKeys();
    $this->line('Salin ke .env:');
    $this->line('VAPID_PUBLIC_KEY='.$k['publicKey']);
    $this->line('VAPID_PRIVATE_KEY='.$k['privateKey']);
})->purpose('Buat pasangan kunci VAPID untuk push notification');

/*
 * Reset kata sandi akun ke kata sandi awal (bawaan: SEED_PASSWORD atau "pangan2026").
 * Seeder memakai firstOrCreate, jadi akun lama tidak ikut berubah; pakai perintah ini.
 *   php artisan akun:sandi-awal tu-mkdi tu-hks   (akun tertentu)
 *   php artisan akun:sandi-awal --semua          (semua akun kecuali admin)
 */
Artisan::command('akun:sandi-awal {username?* : Username yang direset} {--semua : Semua akun kecuali admin} {--termasuk-admin : Ikut reset akun admin} {--force : Tanpa konfirmasi}', function () {
    $password = env('SEED_PASSWORD', 'pangan2026');
    $names = $this->argument('username');

    if (! $names && ! $this->option('semua')) {
        $this->error('Sebutkan username, atau pakai --semua.');

        return 1;
    }

    $query = User::query();
    if ($names) {
        $query->whereIn('username', $names);
    } elseif (! $this->option('termasuk-admin')) {
        $query->where('role', '!=', 'admin');
    }
    $users = $query->orderBy('username')->get();

    if ($names && ($missing = array_diff($names, $users->pluck('username')->all()))) {
        $this->warn('Tidak ditemukan: '.implode(', ', $missing));
    }
    if ($users->isEmpty()) {
        $this->error('Tidak ada akun yang direset.');

        return 1;
    }

    $this->line('Akun: '.$users->pluck('username')->implode(', '));
    if (! $this->option('force') && ! $this->confirm("Reset kata sandi {$users->count()} akun di atas?", false)) {
        $this->line('Dibatalkan.');

        return 1;
    }

    foreach ($users as $user) {
        $user->forceFill(['password' => $password, 'remember_token' => null])->save();
    }

    $this->info("Selesai. {$users->count()} akun memakai kata sandi awal.");
})->purpose('Reset kata sandi akun ke kata sandi awal');
