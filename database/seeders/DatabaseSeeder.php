<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(SlamBookQuestionSeeder::class);
        $this->call(ProfileThemePresetSeeder::class);
        $this->call(MyVibeBackgroundsBatchASeeder::class);
        $this->call(MyVibeBackgroundsBatchBSeeder::class);
        $this->call(MyVibeBackgroundsBatchCSeeder::class);

        // User::factory(10)->create();

        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);
    }
}
