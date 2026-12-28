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
        Schema::create('post_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->uuid('submission_id');
            $table->char('payload_hash', 64)->nullable();
            $table->foreignId('post_id')->nullable()->constrained('social_posts')->nullOnDelete();
            $table->timestamp('created_at');
            $table->unique(['user_id', 'submission_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('post_submissions') && DB::table('post_submissions')->useWritePdo()->exists()) {
            throw new RuntimeException('Retain post receipts while submissions may be retried.');
        }
        Schema::dropIfExists('post_submissions');
    }
};
