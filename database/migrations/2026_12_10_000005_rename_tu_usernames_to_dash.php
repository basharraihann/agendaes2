<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Nama pengguna TU berganti format: "tu.mkdi" menjadi "tu-mkdi".
 * Hanya mengganti awalan "tu."; dilewati bila nama baru sudah dipakai akun lain.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->swap('tu.', 'tu-');
    }

    public function down(): void
    {
        $this->swap('tu-', 'tu.');
    }

    private function swap(string $from, string $to): void
    {
        $users = DB::table('users')->where('username', 'like', $from.'%')->get(['id', 'username']);

        foreach ($users as $u) {
            if (! str_starts_with($u->username, $from)) {
                continue;
            }
            $new = $to.substr($u->username, strlen($from));
            if (DB::table('users')->where('username', $new)->exists()) {
                continue;
            }
            DB::table('users')->where('id', $u->id)->update(['username' => $new]);
        }
    }
};
