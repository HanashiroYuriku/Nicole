<?php

/*
| Only the keys this template changes; the rest comes from the package's own
| config (Laravel merges the two at the top level).
*/

return [

    /*
    | Client-side rendering only. SSR needs a Node.js process next to PHP,
    | which shared hosting (cPanel) does not offer. The package enables SSR by
    | default, so it is switched off here explicitly.
    */
    'ssr' => [
        'enabled' => false,
        'runtime' => 'node',
        'ensure_runtime_exists' => false,
        'url' => 'http://127.0.0.1:13714',
        'hot_url' => null,
        'timeout' => null,
        'ensure_bundle_exists' => false,
        'throw_on_error' => false,
    ],

    'pages' => [
        'ensure_pages_exist' => false,
        'paths' => [
            resource_path('js/pages'),
        ],
        'extensions' => ['tsx'],
    ],

    // Feature tests fail when a controller renders a page file that doesn't exist.
    'testing' => [
        'ensure_pages_exist' => true,
    ],

];
