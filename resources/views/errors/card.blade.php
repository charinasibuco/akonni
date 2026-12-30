@php
    $messages = [
        401 => ['Your session expired.', 'Sign in again to continue.'],
        403 => ['This page is unavailable.', 'You don’t have permission to view this page.'],
        404 => ['We couldn’t find this page.', 'It may have moved or been removed.'],
        419 => ['This page expired.', 'Open a fresh page before submitting your form again.'],
        429 => ['Let’s take a short break.', 'Too many requests were made. Please wait a moment before trying again.'],
        500 => ['Something went wrong.', 'We couldn’t finish your request. Please try again later.'],
    ];
    $status = $status ?? null;
    $signIn = in_array($status, [401, 419], true);
@endphp
<main class="recovery-screen" aria-labelledby="recovery-heading" @if (!$status) data-messages="{{ json_encode($messages) }}" @endif>
    <div class="recovery-card">
        <div class="recovery-brand">
            <img src="/favicon.svg" width="36" height="36" alt="">
            AkonNi
        </div>
        <div class="recovery-symbol" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6zM12 8v4m0 3h.01"/>
            </svg>
        </div>
        <span class="recovery-code">{{ $status ? "HTTP $status" : '' }}</span>
        <h1 id="recovery-heading">{{ $messages[$status][0] ?? '' }}</h1>
        <p>{{ $messages[$status][1] ?? '' }}</p>
        <div class="recovery-actions">
            <a href="{{ route('login') }}">{{ $signIn ? 'Sign in again' : 'Go to Home' }}</a>
        </div>
    </div>
</main>
