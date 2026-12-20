<?php

namespace Database\Seeders;

class MyVibeBackgroundsBatchCSeeder extends MyVibeBackgroundsSeeder
{
    public function run(): void
    {
        $this->importPresets('myvibe-backgrounds-batch-c.json');
    }
}
