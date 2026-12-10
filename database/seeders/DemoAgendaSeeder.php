<?php

namespace Database\Seeders;

use App\Models\Agenda;
use App\Models\Unit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Data contoh agenda untuk mencoba tampilan: 1 minggu ke belakang s.d. ±5 minggu ke depan,
 * untuk semua unit aktif. Hasilnya selalu sama (acak dengan seed tetap).
 *
 * Jalankan: php artisan db:seed --class=DemoAgendaSeeder
 *
 * Aman dijalankan ulang: agenda contoh lama (yang tidak dibuat lewat aplikasi, created_by kosong)
 * dihapus dulu. Agenda yang diisi TU lewat aplikasi tidak disentuh.
 */
class DemoAgendaSeeder extends Seeder
{
    /** Kegiatan khas per unit (dicocokkan dari nama unit). */
    private const TOPICS = [
        'inspektorat' => ['Reviu laporan keuangan', 'Audit kinerja program', 'Evaluasi SPIP', 'Pemantauan tindak lanjut hasil pemeriksaan', 'Probity audit pengadaan', 'Rapat koordinasi pengawasan intern'],
        'kbmn' => ['Rekonsiliasi BMN', 'Penyusunan laporan keuangan', 'Rapat revisi anggaran', 'Pembahasan RKA-K/L', 'Inventarisasi aset', 'Rapat koordinasi PNBP'],
        'uhm' => ['Rapat persiapan acara kementerian', 'Koordinasi kehumasan', 'Penyusunan siaran pers', 'Rapat pengelolaan gedung', 'Rapat layanan protokol', 'Evaluasi layanan persuratan'],
        'sdmo' => ['Seleksi jabatan fungsional', 'Rapat penataan organisasi', 'Penyusunan analisis jabatan', 'Rapat penilaian kinerja pegawai', 'Pembahasan formasi CPNS', 'Uji kompetensi pegawai'],
        'hks' => ['Rapat harmonisasi rancangan peraturan', 'Pembahasan naskah MoU', 'Penyusunan perjanjian kerja sama', 'Rapat advokasi hukum', 'Pembahasan RPP', 'Koordinasi kerja sama luar negeri'],
        'mkdi' => ['Rapat koordinasi data pangan', 'Evaluasi kinerja triwulan', 'Pengembangan sistem informasi', 'Penyusunan laporan kinerja', 'Rapat satu data pangan', 'Reviu Renstra'],
    ];

    private const INTERNAL = ['Ruang Rapat Lt. 3', 'Ruang Rapat Lt. 5', 'Ruang Sesmenko', 'Aula Lt. 1', 'Ruang Rapat Biro'];
    private const EXTERNAL = ['Kementerian Keuangan', 'Bappenas', 'Kemenko PMK', 'Kementerian Pertanian', 'Badan Pangan Nasional', 'BPKP', 'Kementerian PANRB', 'Kementerian Hukum', 'Bulog', 'Kementerian Sekretariat Negara', 'KPKNL Jakarta'];
    private const TRIPS = ['Makassar', 'Surabaya', 'Medan', 'Yogyakarta', 'Bandung', 'Denpasar', 'Semarang', 'Balikpapan', 'Bogor', 'Palembang'];
    private const SLOTS = [['08:30', '10:00'], ['09:00', '11:00'], ['10:00', '12:00'], ['13:00', '14:30'], ['13:30', '15:30'], ['14:00', '16:00'], ['15:30', '17:00']];

    public function run(): void
    {
        mt_srand(2026);
        Agenda::whereNull('created_by')->delete();

        $today = Carbon::today();
        $units = Unit::with('official')->ordered()->get()->filter(fn ($u) => $u->official);

        foreach ($units->values() as $i => $unit) {
            $topics = $this->topicsFor($unit->name);
            $day = $today->copy()->subDays(7);
            $last = $today->copy()->addDays(35);

            while ($day->lte($last)) {
                if ($day->isWeekend()) {
                    $day->addDay();
                    continue;
                }

                // Hari ini dibuat bervariasi supaya semua jenis status terlihat.
                if ($day->isSameDay($today)) {
                    $this->today($unit, $i, $topics, $day);
                    $day->addDay();
                    continue;
                }

                $roll = mt_rand(1, 100);

                // Dinas luar kota 2–3 hari
                if ($roll <= 7) {
                    $len = mt_rand(2, 3);
                    $end = $day->copy()->addDays($len - 1);
                    while ($end->isWeekend()) {
                        $end->subDay();
                    }
                    $this->add($unit, $day, $end, null, null, 'Kunjungan kerja: '.mb_strtolower($this->pick($topics)), $this->pick(self::TRIPS), 'dinas_luar');
                    $day = $end->addDay();
                    continue;
                }

                // Cuti
                if ($roll <= 10) {
                    $this->add($unit, $day, $day, null, null, 'Cuti', '-', 'cuti');
                    $day->addDay();
                    continue;
                }

                // Hari biasa: di kantor + 0–3 rapat
                if (mt_rand(1, 100) <= 70) {
                    $this->add($unit, $day, $day, null, null, 'Di kantor', 'Kantor', 'kantor');
                }
                $slots = self::SLOTS;
                shuffle($slots);
                $count = [0, 1, 1, 2, 2, 3][mt_rand(0, 5)];
                foreach (array_slice($slots, 0, $count) as [$s, $e]) {
                    $out = mt_rand(1, 100) <= 55;
                    $this->add($unit, $day, $day, $s, $e, $this->pick($topics), $out ? $this->pick(self::EXTERNAL) : $this->pick(self::INTERNAL), $out ? 'rapat_luar' : 'kantor');
                }
                $day->addDay();
            }
        }
    }

    /** Skenario hari ini per unit (urutan tampil). */
    private function today(Unit $unit, int $i, array $topics, Carbon $d): void
    {
        $now = (int) now()->format('G');
        $around = fn (int $from, int $len) => [sprintf('%02d:00', $from), sprintf('%02d:00', min(23, $from + $len))];

        switch ($i % 6) {
            case 0: // sedang rapat di luar
                [$s, $e] = $around(max(7, $now - 1), 3);
                $this->add($unit, $d, $d, '08:00', '09:30', $topics[0], self::INTERNAL[0], 'kantor');
                $this->add($unit, $d, $d, $s, $e, $topics[5], 'BPKP', 'rapat_luar');
                break;
            case 1: // di kantor, ada rapat nanti
                $this->add($unit, $d, $d, null, null, 'Di kantor', 'Kantor', 'kantor');
                $this->add($unit, $d, $d, '09:00', '10:30', $topics[2], self::INTERNAL[1], 'kantor');
                [$s, $e] = $around(min(22, $now + 1), 2);
                $this->add($unit, $d, $d, $s, $e, $topics[0], 'Kementerian Keuangan', 'rapat_luar');
                break;
            case 2: // cuti
                $this->add($unit, $d, $d->copy()->addDay()->isWeekend() ? $d : $d->copy()->addDay(), null, null, 'Cuti', '-', 'cuti');
                break;
            case 3: // dinas luar kota
                $end = $d->copy()->addDays(2);
                while ($end->isWeekend()) {
                    $end->addDay();
                }
                $this->add($unit, $d->copy()->subDay()->isWeekend() ? $d : $d->copy()->subDay(), $end, null, null, 'Kunjungan kerja: '.mb_strtolower($topics[1]), 'Makassar', 'dinas_luar');
                break;
            case 4: // di kantor, beberapa rapat internal
                $this->add($unit, $d, $d, null, null, 'Di kantor', 'Kantor', 'kantor');
                $this->add($unit, $d, $d, '08:30', '10:00', $topics[1], self::INTERNAL[2], 'kantor');
                $this->add($unit, $d, $d, '13:00', '14:30', $topics[3], self::INTERNAL[3], 'kantor');
                $this->add($unit, $d, $d, '15:30', '17:00', $topics[4], 'Kementerian PANRB', 'rapat_luar');
                break;
            default: // belum diisi
                break;
        }
    }

    private function add(Unit $unit, Carbon $start, Carbon $end, ?string $st, ?string $et, string $title, string $location, string $status): void
    {
        Agenda::create([
            'unit_id' => $unit->id,
            'official_id' => $unit->official->id,
            'start_date' => $start->toDateString(),
            'end_date' => $end->toDateString(),
            'start_time' => $st,
            'end_time' => $et,
            'title' => $title,
            'location' => $location,
            'status' => $status,
        ]);
    }

    private function topicsFor(string $name): array
    {
        foreach (self::TOPICS as $key => $list) {
            if (stripos($name, $key) !== false) {
                return $list;
            }
        }

        return self::TOPICS['mkdi'];
    }

    private function pick(array $list): string
    {
        return $list[mt_rand(0, count($list) - 1)];
    }
}
