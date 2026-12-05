<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Stores an uploaded photo shrunk to at most MAX_SIZE px on its longer side and
 * re-encoded (WebP when GD supports it, else JPEG), so a 4 MB phone photo becomes
 * ~50 KB and kiosk screens stay fast. Re-encoding also drops EXIF data (GPS, camera).
 * Falls back to storing the original file when GD can't read it.
 */
final class ImageResizer
{
    public const MAX_SIZE = 800;

    private const QUALITY = 80;

    public static function store(UploadedFile $file, string $directory, string $disk = 'public'): string
    {
        $image = self::read($file);

        if ($image === null) {
            return $file->store($directory, $disk);
        }

        $image = self::scaleDown($image);
        $webp = function_exists('imagewebp');

        if (! $webp) {
            $image = self::flatten($image);
        }

        ob_start();
        $webp ? imagewebp($image, null, self::QUALITY) : imagejpeg($image, null, self::QUALITY);
        $contents = (string) ob_get_clean();

        $path = trim($directory, '/').'/'.Str::random(40).($webp ? '.webp' : '.jpg');
        Storage::disk($disk)->put($path, $contents);

        return $path;
    }

    private static function read(UploadedFile $file): ?GdImage
    {
        if (! function_exists('imagecreatefromstring')) {
            return null;
        }

        $image = @imagecreatefromstring((string) file_get_contents($file->getRealPath()));
        if (! $image instanceof GdImage) {
            return null;
        }

        // Phone photos are often stored sideways with an EXIF rotation flag.
        if (function_exists('exif_read_data') && $file->getMimeType() === 'image/jpeg') {
            $orientation = (int) (@exif_read_data($file->getRealPath())['Orientation'] ?? 1);
            $angle = [3 => 180, 6 => -90, 8 => 90][$orientation] ?? 0;
            if ($angle !== 0) {
                $image = imagerotate($image, $angle, 0) ?: $image;
            }
        }

        imagepalettetotruecolor($image);
        imagealphablending($image, false);
        imagesavealpha($image, true);

        return $image;
    }

    private static function scaleDown(GdImage $image): GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);
        $longest = max($width, $height);

        if ($longest <= self::MAX_SIZE) {
            return $image;
        }

        $ratio = self::MAX_SIZE / $longest;
        $scaled = imagescale($image, max(1, (int) round($width * $ratio)), max(1, (int) round($height * $ratio)), IMG_BICUBIC);

        return $scaled ?: $image;
    }

    /** JPEG has no transparency: put the image on white. */
    private static function flatten(GdImage $image): GdImage
    {
        $canvas = imagecreatetruecolor(imagesx($image), imagesy($image));
        imagefill($canvas, 0, 0, (int) imagecolorallocate($canvas, 255, 255, 255));
        imagealphablending($canvas, true);
        imagecopy($canvas, $image, 0, 0, 0, 0, imagesx($image), imagesy($image));

        return $canvas;
    }
}
