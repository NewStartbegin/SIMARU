<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $addNrpNip = ! Schema::hasColumn('users', 'nrp_nip');
        $addKategori = ! Schema::hasColumn('users', 'kategori');
        $addNoHp = ! Schema::hasColumn('users', 'no_hp');
        if ($addNrpNip || $addKategori || $addNoHp) {
            Schema::table('users', function (Blueprint $table) use ($addNrpNip, $addKategori, $addNoHp) {
                if ($addNrpNip) {
                    $table->string('nrp_nip', 50)->nullable()->after('name');
                }
                if ($addKategori) {
                    $table->enum('kategori', ['mahasiswa', 'dosen', 'tendik', 'organisasi'])->nullable()->after('role');
                }
                if ($addNoHp) {
                    $table->string('no_hp', 25)->nullable()->after('kategori');
                }
            });
        }

        if ($addNrpNip) {
            DB::table('users')->orderBy('id')->get(['id'])->each(function (object $user): void {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['nrp_nip' => 'LEGACY-'.$user->id]);
            });

            Schema::table('users', function (Blueprint $table) {
                $table->string('nrp_nip', 50)->nullable(false)->change();
                $table->unique('nrp_nip');
            });
        }
    }

    public function down(): void
    {
        // These fields are part of the original users migration in clean installs.
    }
};
