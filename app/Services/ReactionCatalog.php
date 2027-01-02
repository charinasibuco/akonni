<?php

namespace App\Services;

use App\Models\PostReaction;
use Illuminate\Validation\ValidationException;

final class ReactionCatalog
{
    public static function ensureWritable(string $type, string $field = 'type'): void
    {
        if (! config('reactions.expanded_enabled') && ! in_array($type, PostReaction::LEGACY_TYPES, true)) {
            throw ValidationException::withMessages([$field => 'Expanded reactions are currently unavailable.']);
        }
    }

    /** @return list<string> */
    public static function types(): array
    {
        static $types = null;

        if ($types !== null) {
            return $types;
        }

        $categories = json_decode(file_get_contents(resource_path('js/lib/reaction-catalog.json')), true, flags: JSON_THROW_ON_ERROR);
        $types = PostReaction::TYPES;
        foreach ($categories as $entries) {
            foreach ($entries as $entry) {
                if (! isset($entry[3])) {
                    $types[] = $entry[0];
                }
                if ($entry[2] ?? false) {
                    $base = str_replace("\u{FE0F}", '', $entry[0]);
                    foreach (['🏻', '🏼', '🏽', '🏾', '🏿'] as $tone) {
                        $types[] = $base.$tone;
                    }
                }
            }
        }

        return $types;
    }
}
