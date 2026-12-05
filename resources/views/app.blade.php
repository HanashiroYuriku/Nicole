<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="robots" content="noindex, nofollow">
        <meta name="application-name" content="{{ config('app.name') }}">
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0a">

        <title inertia>{{ config('app.name') }}</title>
        <link rel="icon" href="/favicon.ico" sizes="any">

        {{-- Applies the saved theme before the first paint (no light flash in dark mode). --}}
        <script>
            (function () {
                try {
                    var stored = localStorage.getItem('app-theme');
                    var dark = stored === 'dark' || ((stored === null || stored === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
                    document.documentElement.classList.toggle('dark', dark);
                } catch (e) {}
            })();
        </script>

        @routes
        {{-- Required by @vitejs/plugin-react in dev (npm run dev); outputs nothing in production. --}}
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="flex min-h-full flex-col bg-background text-foreground antialiased">
        @inertia
    </body>
</html>
