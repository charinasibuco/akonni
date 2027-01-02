<?php

return [
    'expanded_enabled' => filter_var(env('AKONNI_EXPANDED_REACTIONS_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
];
