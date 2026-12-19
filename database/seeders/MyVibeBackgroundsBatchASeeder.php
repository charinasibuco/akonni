<?php

namespace Database\Seeders;

class MyVibeBackgroundsBatchASeeder extends MyVibeBackgroundsSeeder
{
    public function run(): void
    {
        $this->importPresets('myvibe-backgrounds-batch-a.json');
    }
}
