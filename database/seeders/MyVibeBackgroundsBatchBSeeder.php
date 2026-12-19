<?php

namespace Database\Seeders;

class MyVibeBackgroundsBatchBSeeder extends MyVibeBackgroundsSeeder
{
    public function run(): void
    {
        $this->importPresets('myvibe-backgrounds-batch-b.json');
    }
}
