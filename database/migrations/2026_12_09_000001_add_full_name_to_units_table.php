<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->string('full_name')->nullable()->after('name'); // "Biro Manajemen Kinerja, Data, dan Informasi"
        });

        // Isi nama lengkap untuk unit bawaan yang sudah ada.
        foreach ([
            'Biro MKDI' => 'Biro Manajemen Kinerja, Data, dan Informasi',
            'Biro HKS' => 'Biro Hukum dan Kerja Sama',
            'Biro SDMO' => 'Biro Sumber Daya Manusia dan Organisasi',
            'Biro UHM' => 'Biro Umum dan Hubungan Masyarakat',
            'Biro KBMN' => 'Biro Keuangan dan Barang Milik Negara',
            'Inspektorat' => 'Inspektorat',
        ] as $name => $full) {
            DB::table('units')->where('name', $name)->whereNull('full_name')->update(['full_name' => $full]);
        }
    }

    public function down(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->dropColumn('full_name');
        });
    }
};
