<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (['post_reactions', 'comment_reactions'] as $name) {
            Schema::table($name, function (Blueprint $table): void {
                $table->enum('type', ['love', 'happy', 'wow', 'support', 'haha'])->change();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach (['post_reactions', 'comment_reactions'] as $name) {
            DB::table($name)->where('type', 'haha')->update(['type' => 'happy']);
            Schema::table($name, function (Blueprint $table): void {
                $table->enum('type', ['love', 'happy', 'wow', 'support'])->change();
            });
        }
    }
};
