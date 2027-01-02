<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const COLUMNS = [
        'post_reactions' => ['type'],
        'comment_reactions' => ['type'],
        'direct_messages' => ['sender_reaction', 'recipient_reaction'],
        'testimonials' => ['reaction'],
        'slam_book_entries' => ['reaction'],
    ];

    public function up(): void
    {
        $mysql = DB::getDriverName() === 'mysql';
        foreach (self::COLUMNS as $table => $columns) {
            Schema::table($table, function (Blueprint $blueprint) use ($columns, $mysql): void {
                foreach ($columns as $name) {
                    $column = $blueprint->string($name, 64)->nullable($name !== 'type');
                    if ($mysql) {
                        $column->charset('utf8mb4')->collation('utf8mb4_bin');
                    }
                    $column->change();
                }
            });
        }
    }

    public function down(): void
    {
        throw new LogicException('Keep the widened reaction columns. Narrowing them could discard saved emoji.');
    }
};
