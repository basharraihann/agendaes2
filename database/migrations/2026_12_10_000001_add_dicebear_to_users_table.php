<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Avatar pilihan dari api.dicebear.com (dipakai bila tidak ada foto unggahan).
            $table->string('avatar_style', 40)->nullable()->after('avatar');
            $table->string('avatar_seed', 60)->nullable()->after('avatar_style');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['avatar_style', 'avatar_seed']);
        });
    }
};
