<?php

namespace App\Console\Commands;

use App\Models\ProfilePhoto;
use App\Services\AlbumPhotoVariants;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Throwable;

#[Signature('akonni:survey-album-photos
    {--after=0 : Start strictly after this photo ID}
    {--limit=5 : Maximum photos to inspect (1-5)}
    {--recover-legacy-orientation : Evaluate the approved legacy JPEG recovery in memory}')]
#[Description('Inspect private album photos without publishing variants or changing records')]
class SurveyAlbumPhotos extends Command
{
    public function handle(AlbumPhotoVariants $variants): int
    {
        $after = filter_var($this->option('after'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
        $limit = filter_var($this->option('limit'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 5]]);
        if ($after === false || $limit === false) {
            $this->error('Use --after=0 or a positive ID and --limit=1..5.');

            return self::INVALID;
        }

        $started = hrtime(true);
        $recover = (bool) $this->option('recover-legacy-orientation');
        $count = $failed = 0;
        $totals = ['generated' => 0, 'bytes' => 0, 'savings' => 0, 'reused' => 0, 'skipped' => 0, 'recovered' => 0];
        $reasons = [];
        $stopped = false;
        try {
            $photos = ProfilePhoto::query()->useWritePdo()->where('id', '>', $after)->orderBy('id')->limit($limit)
                ->get(['id', 'user_id', 'path', 'image_variants']);
        } catch (Throwable) {
            $this->error('Database scan failed.');

            return self::FAILURE;
        }
        foreach ($photos as $photo) {
            $inspection = $variants->survey($photo, $recover);
            $count++;
            $source = $inspection->describeSource();
            if ($inspection->failure !== null) {
                $failed++;
                $reason = $inspection->failure;
                $reasons[$reason] = ($reasons[$reason] ?? 0) + 1;
                $this->error("Photo {$photo->id}: failed={$reason} {$source}");
                if (in_array($reason, ['storage_unavailable', 'temporary_storage_failure', 'unexpected_failure'], true)) {
                    $stopped = true;
                    $this->error("Survey stopped. Retry from --after={$after} after checking the failure.");

                    break;
                }
            } else {
                foreach ($inspection->result as $name => $amount) {
                    $totals[$name] += $amount;
                }
                $cover = $inspection->estimates['cover'] ?? 0;
                $viewer = $inspection->estimates['viewer'] ?? 0;
                $this->line("Photo {$photo->id}: {$source} cover_bytes={$cover} viewer_bytes={$viewer} reused={$inspection->result['reused']} skipped={$inspection->result['skipped']} recovered={$inspection->result['recovered']}");
            }
            $after = $photo->id;
        }

        $this->line("Surveyed {$count} photos. Failed {$failed}. Recovered {$totals['recovered']}. Eligible {$totals['generated']} variants, {$totals['bytes']} bytes. Estimated savings {$totals['savings']} bytes.");
        foreach ($reasons as $reason => $amount) {
            $this->line("{$reason}: {$amount}.");
        }
        $this->line(sprintf('Elapsed %.2f s, peak PHP memory %.1f MiB.', (hrtime(true) - $started) / 1e9, memory_get_peak_usage(true) / 1048576));
        if (! $stopped) {
            $this->line($count < $limit ? 'End of photos.' : "Next survey: --after={$after}.");
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}
