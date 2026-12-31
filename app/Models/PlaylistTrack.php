<?php

namespace App\Models;

use Database\Factories\PlaylistTrackFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['playlist_id', 'title', 'artist', 'url', 'audio_path', 'position'])]
class PlaylistTrack extends Model
{
    /** @use HasFactory<PlaylistTrackFactory> */
    use HasFactory;

    public function audioVersion(): string
    {
        // Each upload has a fresh, immutable object key. Never expose the key itself.
        return hash('sha256', $this->id.':'.$this->audio_path);
    }

    public function playlist(): BelongsTo
    {
        return $this->belongsTo(Playlist::class);
    }
}
