<?php

namespace Database\Seeders;

use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Data awal: 6 unit, pejabat (nama sementara, ganti lewat menu Admin),
     * akun admin, akun Pak Ses (viewer), dan satu akun TU per unit.
     *
     * Kata sandi awal diambil dari SEED_PASSWORD di .env (bawaan: "ganti-segera").
     * WAJIB diganti dari menu Admin > Akun setelah pertama login.
     */
    public function run(): void
    {
        $password = env('SEED_PASSWORD', 'ganti-segera');

        $units = [
            ['Inspektorat', 'Inspektur', 'inspektorat', 'Inspektorat'],
            ['Biro KBMN', 'Karo', 'kbmn', 'Biro Keuangan dan Barang Milik Negara'],
            ['Biro UHM', 'Karo', 'uhm', 'Biro Umum dan Hubungan Masyarakat'],
            ['Biro SDMO', 'Karo', 'sdmo', 'Biro Sumber Daya Manusia dan Organisasi'],
            ['Biro HKS', 'Karo', 'hks', 'Biro Hukum dan Kerja Sama'],
            ['Biro MKDI', 'Karo', 'mkdi', 'Biro Manajemen Kinerja, Data, dan Informasi'],
        ];

        foreach ($units as $i => [$name, $title, $slug, $full]) {
            $unit = Unit::firstOrCreate(['name' => $name], [
                'full_name' => $full,
                'leader_title' => $title,
                'sort_order' => $i + 1,
            ]);

            if (! $unit->officials()->exists()) {
                $unit->officials()->create([
                    'name' => "{$title} {$name}",
                    'position' => $title === 'Inspektur' ? 'Inspektur' : "Kepala {$name}",
                ]);
            }

            User::firstOrCreate(['username' => "tu.{$slug}"], [
                'name' => "TU {$name}",
                'password' => $password,
                'role' => 'tu',
                'unit_id' => $unit->id,
            ]);
        }

        User::firstOrCreate(['username' => 'admin'], [
            'name' => 'Administrator',
            'password' => $password,
            'role' => 'admin',
        ]);

        User::firstOrCreate(['username' => 'tu.sesmenko'], [
            'name' => 'TU Sesmenko',
            'password' => $password,
            'role' => 'sesmenko',
        ]);

        User::firstOrCreate(['username' => 'ses'], [
            'name' => 'Sesmenko',
            'password' => $password,
            'role' => 'viewer',
        ]);
    }
}
