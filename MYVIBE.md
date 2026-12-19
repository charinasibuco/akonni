# MyVibe

**Your space. Your music. Your vibe.**

MyVibe is a modern, responsive social network inspired by the personal profile culture and social features of Friendster (2005–2009). Its defining feature is that members can make their profile pages their own, while the platform provides safe, maintainable customization instead of arbitrary user scripts.

## Project vision

- Bring back expressive personal profiles, friend connections, testimonials and music.
- Give each member control over a unique, shareable profile with backgrounds, patterns, colours, fonts, borders, transparency and playlists.
- Pair nostalgic presentation with current responsive design, accessibility and secure defaults.
- Build incrementally, with authorization, validation and automated coverage for behavior changes.
- Never execute arbitrary JavaScript supplied through profile customization.
- Preserve the existing authentication and Teams functionality until a deliberate migration plan exists.

## Architecture

### Application stack

- Laravel 13 and PHP 8.4 for server-side routing, validation, authorization, persistence and business logic.
- Inertia.js 3 with React 19 and TypeScript for page rendering and navigation.
- Tailwind CSS 4 and shadcn/ui-based components for the interface.
- Laravel Fortify for authentication, Laravel Wayfinder for typed route helpers, Pest for tests and Laravel Boost for project-aware development tools.
- MySQL 8.4 in the local Laragon environment.

### Current code organization

- `app/Actions` contains Fortify user creation and team creation actions.
- `app/Http/Controllers`, `Requests`, `Middleware`, `Responses` and `Policies` contain the HTTP boundary and access controls.
- `app/Models` currently contains `User`, `Team`, `Membership` and `TeamInvitation`.
- `app/Concerns`, `app/Data`, `app/Enums`, `app/Notifications` and `app/Rules` hold shared behavior, typed data, domain values, notifications and validation rules.
- `routes/web.php` defines the landing page and team-scoped dashboard; `routes/settings.php` defines account and team settings.
- `resources/js/pages` contains Inertia pages; `resources/js/components` contains reusable interface pieces; `resources/js/layouts` contains authentication, app and settings layouts; `resources/js/types` holds shared TypeScript types.
- `database/migrations`, `factories` and `seeders` define the current schema and test data.
- `tests/Feature` covers authentication, settings, teams and dashboard access; `tests/Unit` contains unit tests.
- `boost.json` enables Boost guidance, MCP, cloud workflows and project skills. `.ai/rules` is not present in the repository.

## Roadmap and implementation status

1. ✅ Establish MyVibe branding, logo and visual language.
2. ✅ Public landing page and MyVibe login and registration presentation, retaining Fortify behavior.
3. ✅ Social-network home with friend activity, online friends, notifications and quick links.
4. ✅ Unique member usernames, public/private profiles and profile settings.
5. ✅ Profile theme editor with allowlisted colours, fonts, patterns, borders and transparency. Arbitrary CSS and JavaScript are not accepted.
6. ✅ Profile playlists and direct audio playback for supported HTTPS audio URLs.
7. ✅ Friend requests, blocking, friend discovery and approval-based testimonials.
8. ✅ Photo albums, private image storage and visitor privacy controls.
9. ✅ Shoutouts, bulletins, friend-only private messages and database notifications.
10. ✅ Shareable themes, profile privacy, reporting, moderator review and content removal.

## Current implementation status

- Laravel is installed and the configured MySQL migrations have been applied in the local environment.
- Registration and login are implemented through Fortify and Inertia. New registrations create a personal team, and custom login/registration responses redirect into the current team URL.
- The starter kit's Teams feature remains active, including team memberships, invitations, settings and related authorization.
- `/` renders a branded MyVibe landing page with account calls to action and a clear preview of planned social features.
- Feature 1 branding is in place: the supplied logo is used on the landing and authentication pages, Fortify login and registration pages use the MyVibe visual style, and the dashboard favicon and application title use MyVibe branding.
- The supplied logo artwork embeds “Your space. Your feel. Your vibe.”; the product slogan in site copy remains “Your space. Your music. Your vibe.”
- Authenticated members reach the existing team-scoped dashboard. It now shows activity from friends, online friends, unread notifications, a post composer and links to the social features. Pending team invitations retain their existing dialog.
- Social data is stored in additive Laravel migrations. User profiles, friendships and blocks, posts and bulletins, testimonials, albums and private photos, playlists and tracks, themes, profile visits, messages, notifications and reports have models and controllers.
- Profile image and album files use the private local storage disk and are served through access-checked routes. Avatar and album visibility follows profile and album privacy.
- `/profile/customize` only accepts explicit design values. Themes can be shared and copied; user-supplied scripts are never executed.
- `/moderation/reports` is restricted to moderators. Grant or revoke access with `php artisan myvibe:moderator member@example.com` and `php artisan myvibe:moderator member@example.com --revoke`.
- Automated feature coverage is in `tests/Feature/MyVibeFeaturesTest.php`; run it with `php artisan test --compact tests/Feature/MyVibeFeaturesTest.php`.
- An initial Git commit exists. It already contains the current registration implementation, so the prior restored files cannot be compared against an earlier committed baseline.

## Registration review notes

The current path is wired end to end: Fortify enables registration, `FortifyServiceProvider` supplies the Inertia view and `CreateNewUser` action, the action validates the name/email/password and creates a personal team in a database transaction, and `RegisterResponse` routes the signed-in user into their current team. Existing registration coverage checks that the screen loads, invitation context is shown and a user can register.

Items to verify during the next auth-focused change:

- `FortifyServiceProvider::configureActions()` calls `Fortify::resetUserPasswordsUsing()` twice. The duplicate call is redundant and likely accidental, although it does not by itself stop registration.
- Registration tests do not assert that signup creates the expected personal team, membership and current-team selection, or exercise invalid input and transactional failure behavior.
- The current account schema has no unique public username. This is a known gap for the planned profile feature, not a defect in the current email-based authentication flow.
- Because the restored implementation first appears in the initial commit, Git history cannot establish which of its details were introduced during the manual restoration. Review them against the desired product behavior before changing them.

No registration defect that demonstrably breaks the current happy path was established in this inspection. Preserve the existing invitation and team-redirect behavior when the dashboard is replaced.

## Social feature notes

The social interface uses Inertia pages under `resources/js/pages/social` and `resources/js/pages/profiles`, with shared presentational components in `resources/js/pages/social/ui.tsx`. `MyVibeLayout` supplies responsive navigation while preserving Teams and account settings. Social routes and controllers are grouped under `routes/web.php` and `app/Http/Controllers/Social`.

Friend-only messaging and content enforce access on the server. Profiles default to public but support private mode; blocks prevent profile access and messaging. Testimonials remain pending until the profile owner approves them. Reports are visible only to moderators, and resolving a report removes the content or makes a reported profile private. New social tables are introduced by additive migrations; existing authentication and Teams tables are retained.

## Follow-up work

- Add richer interaction flows such as featured friends, album sharing controls, and moderation audit history.
- Review content and image retention, rate limits and abuse handling as the community grows.
- Keep adding focused authorization and privacy regression coverage as each workflow evolves.
