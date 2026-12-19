<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 30)->nullable()->unique();
            $table->text('bio')->nullable();
            $table->string('location', 120)->nullable();
            $table->string('avatar_path')->nullable();
            $table->boolean('profile_is_private')->default(false);
            $table->boolean('show_online_status')->default(true);
            $table->boolean('allow_profile_visits')->default(true);
            $table->boolean('show_profile_visits')->default(true);
            $table->timestamp('last_active_at')->nullable();
            $table->boolean('is_moderator')->default(false);
        });

        DB::table('users')
            ->whereNull('username')
            ->orderBy('id')
            ->eachById(function (object $user): void {
                $suffix = '-'.$user->id;
                $baseUsername = Str::substr(
                    Str::slug($user->name) ?: 'member',
                    0,
                    30 - Str::length($suffix),
                );

                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['username' => $baseUsername.$suffix]);
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['username']);
            $table->dropColumn([
                'username',
                'bio',
                'location',
                'avatar_path',
                'profile_is_private',
                'show_online_status',
                'allow_profile_visits',
                'show_profile_visits',
                'last_active_at',
                'is_moderator',
            ]);
        });
    }
};
