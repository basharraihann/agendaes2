<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Urutan tampil unit: Inspektorat, KBMN, UHM, SDMO, HKS, MKDI. */
return new class extends Migration
{
    private const ORDER = ['Inspektorat', 'Biro KBMN', 'Biro UHM', 'Biro SDMO', 'Biro HKS', 'Biro MKDI'];

    public function up(): void
    {
        foreach (self::ORDER as $i => $name) {
            DB::table('units')->where('name', $name)->update(['sort_order' => $i + 1]);
        }
    }

    public function down(): void
    {
        foreach (array_reverse(self::ORDER) as $i => $name) {
            DB::table('units')->where('name', $name)->update(['sort_order' => $i + 1]);
        }
    }
};
