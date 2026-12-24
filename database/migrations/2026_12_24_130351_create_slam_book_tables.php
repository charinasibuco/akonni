<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('slam_book_questions', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->string('type', 20);
            $table->string('category', 60);
            $table->string('prompt');
            $table->unsignedSmallInteger('display_order');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['type', 'is_active', 'display_order']);
        });

        Schema::create('slam_book_preferences', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->boolean('participates')->default(true);
            $table->boolean('allow_anonymous')->default(true);
            $table->boolean('show_suggestions')->default(true);
            $table->boolean('use_visit_history')->default(true);
            $table->timestamps();
        });

        Schema::create('slam_book_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained('slam_book_questions')->cascadeOnDelete();
            $table->text('answer');
            $table->string('visibility', 20)->default('friends');
            $table->timestamps();
            $table->unique(['user_id', 'question_id']);
        });

        Schema::create('slam_book_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('recipient_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('question_id')->constrained('slam_book_questions')->cascadeOnDelete();
            $table->text('answer');
            $table->boolean('is_anonymous')->default(false);
            $table->string('status', 20)->default('pending');
            $table->string('visibility', 20)->default('private');
            $table->timestamps();
            $table->unique(['sender_id', 'recipient_id', 'question_id']);
            $table->index(['recipient_id', 'status', 'created_at']);
        });

        Schema::create('slam_book_suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('recipient_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('question_id')->nullable()->constrained('slam_book_questions')->nullOnDelete();
            $table->date('suggested_on');
            $table->boolean('hidden')->default(false);
            $table->json('skipped_recipient_ids')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'suggested_on']);
            $table->index(['user_id', 'recipient_id', 'suggested_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('slam_book_suggestions');
        Schema::dropIfExists('slam_book_entries');
        Schema::dropIfExists('slam_book_answers');
        Schema::dropIfExists('slam_book_preferences');
        Schema::dropIfExists('slam_book_questions');
    }
};
