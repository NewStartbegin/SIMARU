<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 150);
            $table->enum('tipe', ['kelas', 'lab', 'ruang_rapat'])->default('kelas');
            $table->string('lokasi', 150);
            $table->unsignedInteger('kapasitas');
            $table->json('fasilitas')->nullable();
            $table->string('foto')->nullable();
            $table->enum('status', ['tersedia', 'maintenance'])->default('tersedia');
            $table->text('deskripsi')->nullable();
            $table->timestamps();

            $table->index(['tipe', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
