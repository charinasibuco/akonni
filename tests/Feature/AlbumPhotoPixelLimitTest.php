<?php

namespace Tests\Feature;

use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\User;
use App\Services\ImageMaster;
use App\Services\ImagePolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;
use Tests\TestCase;

// Pest does not set the Composer path used by PHPUnit to bootstrap isolated child processes.
if (! defined('PHPUNIT_COMPOSER_INSTALL')) {
    define('PHPUNIT_COMPOSER_INSTALL', dirname(__DIR__, 2).'/vendor/autoload.php');
}

// Earlier image tests can retain enough PHP allocation to trigger the independent memory guard.
#[RunTestsInSeparateProcesses]
final class AlbumPhotoPixelLimitTest extends TestCase
{
    use RefreshDatabase;

    private ProfilePhoto $photo;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        $owner = User::factory()->create();
        $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'private']);
        $this->photo = ProfilePhoto::factory()->for($album, 'album')->for($owner)->create();
    }

    public function test_stored_smartphone_jpeg_is_eligible_but_new_upload_is_rejected(): void
    {
        $image = imagecreatetruecolor(3024, 4032);
        for ($y = 0; $y < 4032; $y++) {
            imageline($image, 0, $y, 3023, $y, ($y % 256) * 0x10101);
        }
        ob_start();
        imagejpeg($image, null, 92);
        $jpeg = ob_get_clean();
        unset($image);
        Storage::put($this->photo->path, $jpeg);
        $before = $this->photo->fresh()->getAttributes();

        $this->artisan('akonni:survey-album-photos')
            ->expectsOutputToContain('width=3024 height=4032 megapixels=12.1928')
            ->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
        $this->artisan('akonni:optimize-album-photos')->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
        expect($this->photo->fresh()->getAttributes())->toBe($before)
            ->and(Storage::allFiles())->toBe([$this->photo->path])
            ->and(Storage::get($this->photo->path))->toBe($jpeg);

        $upload = UploadedFile::fake()->createWithContent('phone.jpg', $jpeg);
        expect(fn () => ImageMaster::fromUpload($upload, ImagePolicy::Album))
            ->toThrow(InvalidArgumentException::class, 'This image exceeds the permitted dimensions or pixel count.');

        $this->artisan('akonni:optimize-album-photos', ['--write' => true])->assertSuccessful();
        $photo = $this->photo->fresh();
        expect(Storage::get($photo->path))->toBe($jpeg);
        foreach (['cover' => [480, 480], 'viewer' => [1200, 1600]] as $kind => $size) {
            $bytes = Storage::get($photo->variantPath($kind));
            expect(array_slice(getimagesizefromstring($bytes), 0, 3))->toBe([...$size, IMAGETYPE_WEBP]);
        }
    }

    public function test_stored_album_photo_at_exactly_13_million_pixels_is_eligible(): void
    {
        $source = $this->pngAtPixelLimit();
        Storage::put($this->photo->path, $source);

        $this->artisan('akonni:survey-album-photos')->expectsOutputToContain('megapixels=13.0000')
            ->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
        $this->artisan('akonni:optimize-album-photos')->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
        expect(Storage::get($this->photo->path))->toBe($source)
            ->and($this->photo->fresh()->image_variants)->toBeNull();
    }

    private function pngAtPixelLimit(): string
    {
        $image = imagecreatetruecolor(4000, 3250);
        for ($y = 0; $y < 3250; $y++) {
            imageline($image, 0, $y, 3999, $y, ($y % 256) * 0x10101);
        }
        ob_start();
        imagepng($image, null, 1);

        return ob_get_clean();
    }
}
