<?php

return [
    'enabled' => env('SLAM_BOOK_ENABLED', in_array(env('APP_ENV'), ['local', 'testing'], true)),
    'visit_preference_percent' => 75,
    'visit_window_days' => 30,
];
