<?php

/*
| Ziggy prints the named routes into every page (@routes). Routes listed here
| are left out, so the browser never sees internal or diagnostic URLs.
*/

return [
    'except' => [
        'ignition.*',
        'storage.*',
        'inertia.*',
        '_ops.*',
    ],
];
