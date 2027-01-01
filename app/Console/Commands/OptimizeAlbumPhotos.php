<?php

namespace App\Console\Commands;

use App\Models\ProfilePhoto;
use App\Services\AlbumPhotoVariants;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Throwable;

#[Signature('akonni:optimize-album-photos
    {--after=0 : Start strictly after this photo ID}
    {--limit=5 : Maximum photos to inspect (1-5)}
    {--dry-run : Inspect without writing, the default}
    {--recover-legacy-orientation : Allow verified orientation zero with an invalid next-directory pointer in existing albums}
    {--write : Explicitly authorize this batch to store verified variants}')]
#[Description('Measure or generate private album covers and viewer variants for stored photos')]
class OptimizeAlbumPhotos extends Command
{
    public function handle(AlbumPhotoVariants $variants): int
    {
        $after = filter_var($this->option('after'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
        $limit = filter_var($this->option('limit'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 5]]);
        $write = (bool) $this->option('write');
        $recover = (bool) $this->option('recover-legacy-orientation');
        if ($after === false || $limit === false || ($write && $this->option('dry-run'))) {
            $this->error('Use --after=0 or a positive ID, --limit=1..5 and only one of --dry-run or --write.');

            return self::INVALID;
        }

        $this->info($write ? 'Writing verified variants.' : 'Dry run. No image or photo record changes.');
        $this->line("If interrupted, repeat from --after={$after}.");
        try {
            if (! $write) {
                return $this->batch($variants, $after, $limit, false, $recover);
            }

            $lock = Cache::store('database')->lock('akonni:album-optimization', 900);
            if (! $lock->get()) {
                $this->error('Another album writer is active. Retry later.');

                return self::FAILURE;
            }
            try {
                return $this->batch($variants, $after, $limit, true, $recover);
            } finally {
                $lock->release();
            }
        } catch (Throwable) {
            $this->error('Album batch stopped. Repeat from the starting cursor after checking storage and database availability.');

            return self::FAILURE;
        }
    }

    private function batch(AlbumPhotoVariants $variants, int $after, int $limit, bool $write, bool $recover): int
    {
        $started = hrtime(true);
        $totals = ['generated' => 0, 'bytes' => 0, 'savings' => 0, 'reused' => 0, 'skipped' => 0, 'recovered' => 0];
        $count = 0;
        $photos = ProfilePhoto::query()->useWritePdo()->where('id', '>', $after)->orderBy('id')->limit($limit)->get();
        foreach ($photos as $photo) {
            try {
                $result = $variants->process($photo, $write, $recover);
            } catch (Throwable) {
                $this->error("Photo {$photo->id} could not be verified. Resume with --after={$after}.");

                return self::FAILURE;
            }
            foreach ($result as $name => $amount) {
                $totals[$name] += $amount;
            }
            $count++;
            $after = $photo->id;
            if ($result['recovered']) {
                $this->line("Photo {$after}: legacy JPEG orientation recovered (verified zero, invalid next-directory pointer).");
            }
            $this->line("Photo {$after}: {$result['generated']} variants, {$result['reused']} reused, {$result['skipped']} skipped. Resume with --after={$after}.");
        }

        if ($recover) {
            $this->line("Legacy JPEG orientation recoveries: {$totals['recovered']}.");
        }
        $label = $write ? 'Stored' : 'Eligible';
        $this->line("Photos {$count}. {$label} {$totals['generated']} variants, {$totals['bytes']} bytes. Savings across one view of each variant: {$totals['savings']} bytes.");
        $this->line(sprintf('Elapsed %.2f s, peak PHP memory %.1f MiB.', (hrtime(true) - $started) / 1e9, memory_get_peak_usage(true) / 1048576));
        $this->line($count < $limit ? 'End of photos.' : "Next batch: --after={$after}.");

        return self::SUCCESS;
    }
}
