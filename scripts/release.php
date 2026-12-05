<?php

/*
| Builds an upload-ready ZIP for shared hosting without SSH:
|
|   composer release                  # build assets, install production vendor/, zip
|   composer release -- --skip-build  # reuse the current public/build
|
| Output: release/nicole-<date>-<commit>.zip with one top folder, nicole/, that holds
| the committed code (git archive HEAD), vendor/ without dev packages and
| public/build/. Not included: .env, tests, frontend sources, node_modules,
| public/hot. Upload it, extract it next to public_html and follow
| DEPLOYMENT_CPANEL.md.
*/

const APP_DIR = 'nicole';

date_default_timezone_set('Asia/Jakarta');

$root = dirname(__DIR__);
$skipBuild = in_array('--skip-build', $argv, true);

function step(string $message): void
{
    fwrite(STDOUT, "\n> {$message}\n");
}

function fail(string $message): never
{
    fwrite(STDERR, "\n[release] {$message}\n");
    exit(1);
}

function run(string $command, string $cwd): void
{
    $process = proc_open($command, [STDIN, STDOUT, STDERR], $pipes, $cwd);
    if (! is_resource($process) || proc_close($process) !== 0) {
        fail("Perintah gagal: {$command}");
    }
}

function capture(string $command, string $cwd): string
{
    $process = proc_open($command, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, $cwd);
    $output = stream_get_contents($pipes[1]);
    fclose($pipes[1]);
    fclose($pipes[2]);

    return proc_close($process) === 0 ? trim($output) : fail("Perintah gagal: {$command}");
}

function removeTree(string $path): void
{
    if (! file_exists($path) && ! is_link($path)) {
        return;
    }
    if (is_file($path) || is_link($path)) {
        unlink($path);

        return;
    }
    $items = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($path, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST,
    );
    foreach ($items as $item) {
        $item->isDir() && ! $item->isLink() ? rmdir($item->getPathname()) : unlink($item->getPathname());
    }
    rmdir($path);
}

function copyTree(string $from, string $to): void
{
    @mkdir($to, 0755, true);
    $items = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($from, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::SELF_FIRST,
    );
    foreach ($items as $item) {
        $target = $to.DIRECTORY_SEPARATOR.substr($item->getPathname(), strlen($from) + 1);
        $item->isDir() ? @mkdir($target, 0755, true) : copy($item->getPathname(), $target);
    }
}

if (! class_exists(ZipArchive::class)) {
    fail('Ekstensi PHP "zip" belum aktif (php.ini: extension=zip).');
}

// 1. Committed code only: what is in the zip is exactly a commit you can find again.
if (capture('git status --porcelain', $root) !== '') {
    fwrite(STDOUT, "[release] Peringatan: ada perubahan yang belum di-commit; perubahan itu TIDAK ikut.\n");
}
$commit = capture('git rev-parse --short HEAD', $root);

// 2. Frontend assets.
if (! $skipBuild) {
    step('npm run build');
    run('npm run build', $root);
}
if (! is_file("{$root}/public/build/manifest.json")) {
    fail('public/build/manifest.json tidak ada. Jalankan tanpa --skip-build.');
}

$releaseDir = "{$root}/release";
$work = "{$releaseDir}/work";
$app = "{$work}/".APP_DIR;
removeTree($work);
@mkdir($app, 0755, true);

step("git archive {$commit}");
$archive = "{$work}/source.zip";
run('git archive --format=zip -o '.escapeshellarg($archive).' HEAD', $root);
$zip = new ZipArchive;
$zip->open($archive) === true || fail('Gagal membuka arsip git.');
$zip->extractTo($app);
$zip->close();
unlink($archive);

copyTree("{$root}/public/build", "{$app}/public/build");

// 3. Production dependencies, resolved from composer.lock (locked to PHP 8.2).
step('composer install --no-dev');
$composer = getenv('COMPOSER_BINARY')
    ? escapeshellarg(PHP_BINARY).' '.escapeshellarg(getenv('COMPOSER_BINARY'))
    : 'composer';
run("{$composer} install --no-dev --optimize-autoloader --no-interaction --prefer-dist", $app);

// 4. Drop what the server doesn't need. Generated caches hold absolute paths of this
// machine, so they must be rebuilt on the server (php artisan optimize).
foreach ([
    'tests', 'resources/js', 'resources/css', 'node_modules', 'public/hot',
    'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json', 'components.json',
    'phpunit.xml', '.editorconfig', '.gitattributes', '.gitignore', 'scripts',
    'bootstrap/cache/config.php', 'bootstrap/cache/routes-v7.php', 'bootstrap/cache/events.php',
    'bootstrap/cache/packages.php', 'bootstrap/cache/services.php',
] as $path) {
    removeTree("{$app}/{$path}");
}

// 5. Zip with forward slashes, so it extracts the same on Linux.
$name = APP_DIR.'-'.date('Ymd-His')."-{$commit}.zip";
$target = "{$releaseDir}/{$name}";
step("zip {$name}");
$zip = new ZipArchive;
$zip->open($target, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true || fail("Gagal membuat {$target}");
$files = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($work, FilesystemIterator::SKIP_DOTS),
    RecursiveIteratorIterator::SELF_FIRST,
);
foreach ($files as $file) {
    $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($work) + 1));
    $file->isDir() ? $zip->addEmptyDir($relative) : $zip->addFile($file->getPathname(), $relative);
}
$zip->close();
removeTree($work);

$size = number_format(filesize($target) / 1048576, 1);
fwrite(STDOUT, "\n[release] Selesai: release/{$name} ({$size} MB)\n");
