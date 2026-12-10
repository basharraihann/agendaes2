<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('agendas', function (Blueprint $table) {
            // Rapat yang dijadwalkan TU Sesmenko: satu kode untuk semua agenda peserta.
            $table->uuid('meeting_uid')->nullable()->after('status')->index();
        });
    }

    public function down(): void
    {
        Schema::table('agendas', function (Blueprint $table) {
            $table->dropIndex(['meeting_uid']);
            $table->dropColumn('meeting_uid');
        });
    }
};
