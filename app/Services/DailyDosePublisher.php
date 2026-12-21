<?php

namespace App\Services;

use App\Models\SocialPost;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class DailyDosePublisher
{
    private const WIKISOURCE_PAGE = 'Page:Essays (1841).djvu/51';

    private const REVIEWED_QUOTE = 'Trust thyself: every heart vibrates to that iron string.';

    public function publish(): SocialPost
    {
        $timezone = config('daily-dose.timezone') ?: config('app.timezone', 'UTC');
        $date = now($timezone)->toDateString();
        $posts = SocialPost::query();
        $existing = (clone $posts)->where('daily_dose_date', $date)->first();
        if ($existing) {
            return $existing;
        }

        $author = User::query()->where('profile_is_private', false)->find(config('daily-dose.account_id'));
        if (! $author) {
            throw new RuntimeException('Set DAILY_DOSE_ACCOUNT_ID to the official Akonni account’s user ID. Its profile must be public.');
        }

        $day = intdiv(CarbonImmutable::parse($date, 'UTC')->timestamp, 86_400);
        $category = $day % 2 === 0 ? 'motivation' : 'quote';
        $recent = (clone $posts)
            ->whereBetween('daily_dose_date', [CarbonImmutable::parse($date, 'UTC')->subDays(21)->toDateString(), $date])
            ->pluck('body')->all();
        $entry = $category === 'quote' && ! in_array(self::REVIEWED_QUOTE, $recent, true)
            ? $this->fetchQuote()
            : null;
        $entry ??= $this->original($category, $recent);

        return $posts->createOrFirst(['daily_dose_date' => $date], [
            'user_id' => $author->id,
            'kind' => 'post',
            'visibility' => 'public',
            'body' => $entry['body'],
            'daily_dose_source' => ['category' => $category, ...$entry['source']],
        ]);
    }

    /** @param list<string> $recent
     * @return array{body: string, source: array<string, string|null>}
     */
    private function original(string $category, array $recent): array
    {
        $available = array_diff(config("daily-dose.originals.{$category}"), $recent);
        if ($available === []) {
            throw new RuntimeException("Daily Dose is out of unused {$category} entries. Add reviewed originals to the collection.");
        }

        return [
            'body' => $available[array_key_first($available)],
            'source' => [
                'source' => 'Akonni editorial collection',
                'author' => null,
                'attribution' => 'Akonni original',
                'source_url' => null,
                'permission' => 'Original copy written for publication in Daily Dose by Akonni.',
            ],
        ];
    }

    /** @return array{body: string, source: array<string, string|null>}|null */
    private function fetchQuote(): ?array
    {
        try {
            $response = Http::acceptJson()
                ->withUserAgent('AkonniDailyDose/1.0 (https://akonni.link)')
                ->connectTimeout(2)->timeout(5)->withoutRedirecting()
                ->get('https://en.wikisource.org/w/api.php', [
                    'action' => 'parse',
                    'page' => self::WIKISOURCE_PAGE,
                    'prop' => 'text',
                    'format' => 'json',
                    'formatversion' => 2,
                ]);
        } catch (ConnectionException) {
            return null;
        }

        $html = $response->json('parse.text');
        if (! $response->ok() || ! is_string($html)) {
            return null;
        }

        $text = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = preg_replace('/\s+/u', ' ', $text) ?? '';
        if (! str_contains($text, self::REVIEWED_QUOTE)) {
            return null;
        }

        return [
            'body' => self::REVIEWED_QUOTE,
            'source' => [
                'source' => 'Wikisource',
                'author' => 'Ralph Waldo Emerson',
                'attribution' => 'Self-Reliance (1841)',
                'source_url' => 'https://en.wikisource.org/wiki/Page:Essays_(1841).djvu/51',
                'permission' => 'Public-domain original English text, first published in 1841. Emerson died in 1882. Only the reviewed sentence from the first edition is reused.',
            ],
        ];
    }
}
