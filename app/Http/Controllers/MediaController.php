<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * GET /media/{path}
 *
 * Serves files of the public disk (storage/app/public) without the
 * public/storage symlink, which many cPanel hosts block. Browser caching via
 * Cache-Control, ETag and Last-Modified keeps repeated loads at a 304.
 *
 * Registered in routes/media.php, outside the "web" middleware group: no
 * session or cookies, so responses stay cacheable.
 */
class MediaController extends Controller
{
    public function __invoke(Request $request, string $path): BinaryFileResponse
    {
        $path = ltrim(str_replace('\\', '/', $path), '/');

        // No traversal, no hidden files (.gitignore, .htaccess) and no empty path.
        abort_if(
            $path === '' || preg_match('#(^|/)\.#', $path) === 1 || str_contains($path, "\0"),
            404,
        );

        $disk = Storage::disk(config('starter.media.disk', 'public'));

        abort_unless($disk->exists($path), 404);

        $response = new BinaryFileResponse(
            $disk->path($path),
            200,
            [
                'X-Content-Type-Options' => 'nosniff',
                // An uploaded SVG or HTML file cannot run script on our origin.
                'Content-Security-Policy' => "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
            ],
            public: true,
            contentDisposition: 'inline',
            autoEtag: true,
            autoLastModified: true,
        );

        $response->setMaxAge((int) config('starter.media.max_age', 604800));
        $response->isNotModified($request);

        return $response;
    }
}
