<?php

return [
    'compression_enabled' => filter_var(env('AKONNI_MP3_COMPRESSION_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
];
