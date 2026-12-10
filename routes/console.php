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
