<?php

return [
    // These are GDPR Article 8 digital-consent thresholds, not universal social-network age limits.
    // Review national laws before production; this implementation does not support guardian consent.
    'countries' => [
        'AT' => ['name' => 'Austria', 'minimum_age' => 14],
        'BE' => ['name' => 'Belgium', 'minimum_age' => 13],
        'BG' => ['name' => 'Bulgaria', 'minimum_age' => 14],
        'HR' => ['name' => 'Croatia', 'minimum_age' => 16],
        'CY' => ['name' => 'Cyprus', 'minimum_age' => 14],
        'CZ' => ['name' => 'Czechia', 'minimum_age' => 15],
        'DK' => ['name' => 'Denmark', 'minimum_age' => 13],
        'EE' => ['name' => 'Estonia', 'minimum_age' => 13],
        'FI' => ['name' => 'Finland', 'minimum_age' => 13],
        'FR' => ['name' => 'France', 'minimum_age' => 15],
        'DE' => ['name' => 'Germany', 'minimum_age' => 16],
        'GR' => ['name' => 'Greece', 'minimum_age' => 15],
        'HU' => ['name' => 'Hungary', 'minimum_age' => 16],
        'IE' => ['name' => 'Ireland', 'minimum_age' => 16],
        'IT' => ['name' => 'Italy', 'minimum_age' => 14],
        'LV' => ['name' => 'Latvia', 'minimum_age' => 13],
        'LT' => ['name' => 'Lithuania', 'minimum_age' => 14],
        'LU' => ['name' => 'Luxembourg', 'minimum_age' => 16],
        'MT' => ['name' => 'Malta', 'minimum_age' => 13],
        'NL' => ['name' => 'Netherlands', 'minimum_age' => 16],
        'PL' => ['name' => 'Poland', 'minimum_age' => 16],
        'PT' => ['name' => 'Portugal', 'minimum_age' => 13],
        'RO' => ['name' => 'Romania', 'minimum_age' => 16],
        'SK' => ['name' => 'Slovakia', 'minimum_age' => 16],
        'SI' => ['name' => 'Slovenia', 'minimum_age' => 15],
        'ES' => ['name' => 'Spain', 'minimum_age' => 14],
        'SE' => ['name' => 'Sweden', 'minimum_age' => 13],
        'OTHER' => ['name' => 'Outside the EU', 'minimum_age' => 16],
    ],
];
