<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;

/**
 * The URL of a file stored on the public disk, whatever the host allows.
 *
 *   $user->avatar_url = MediaUrl::for($user->avatar_path);
 *
 * Use this instead of Storage::url() everywhere, then switch with
 * MEDIA_SERVE_MODE (config/starter.php) without touching any code.
 */
final class MediaUrl
{
    public static function for(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (preg_match('#^(https?:)?//#i', $path) === 1) {
            return $path;
        }

        $path = ltrim($path, '/');

        if (config('starter.media.serve_mode') === 'url') {
            return Storage::disk(config('starter.media.disk', 'public'))->url($path);
        }

        return route('media.show', ['path' => $path]);
    }
}
