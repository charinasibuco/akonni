<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('playlist_tracks', function (Blueprint $table): void {
            $table->string('audio_path')->nullable();
        });
        Schema::table('users', function (Blueprint $table): void {
            $table->json('soundtrack')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('soundtrack');
        });
        Schema::table('playlist_tracks', function (Blueprint $table): void {
            $table->dropColumn('audio_path');
        });
    }
};
