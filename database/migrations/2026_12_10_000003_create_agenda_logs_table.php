<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agenda_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('agenda_id')->nullable()->index(); // tanpa FK: agenda bisa sudah dihapus
            $table->foreignId('unit_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 20); // dibuat | diubah | dihapus
            $table->json('snapshot');     // isi agenda (sesudah; untuk "dihapus": sebelum)
            $table->json('changes')->nullable(); // untuk "diubah": { field: [lama, baru] }
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agenda_logs');
    }
};
