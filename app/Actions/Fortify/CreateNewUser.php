<?php

namespace App\Actions\Fortify;

use App\Actions\Teams\CreateTeam;
use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use App\Services\RegistrationInvitations;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Validator as ValidationValidator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    public function __construct(private CreateTeam $createTeam)
    {
        //
    }

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        $validator = Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
            'country_code' => ['required', Rule::in(array_keys(config('age_gate.countries')))],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today'],
            'age_attestation' => ['accepted'],
        ]);

        $validator->after(function (ValidationValidator $validator) use ($input): void {
            if ($validator->errors()->hasAny(['country_code', 'date_of_birth'])) {
                return;
            }

            $countryCode = $input['country_code'] ?? null;
            $dateOfBirth = $input['date_of_birth'] ?? null;

            if (! is_string($countryCode) || ! is_string($dateOfBirth)) {
                return;
            }

            $minimumAge = config("age_gate.countries.{$countryCode}.minimum_age");

            if (! is_int($minimumAge)) {
                throw new \LogicException("No minimum age is configured for country code [{$countryCode}].");
            }

            if (Carbon::parse($dateOfBirth)->greaterThan(today()->subYears($minimumAge))) {
                $validator->errors()->add(
                    'date_of_birth',
                    "You must be at least {$minimumAge} years old to create an account from this country."
                );
            }
        });

        $validator->validate();

        return DB::transaction(function () use ($input) {
            $invited = ! config('fortify.registration_enabled');
            if ($invited && ! RegistrationInvitations::consume($input['email'], $input['invitation_code'] ?? null)) {
                throw ValidationException::withMessages(['invitation_code' => 'This invitation is no longer available.']);
            }

            $user = new User([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
            ]);

            if ($invited) {
                $user->invitation_verification_required = true;
            }

            $user->saveOrFail();
            $this->createTeam->handle($user, $user->name."'s Team", isPersonal: true);

            return $user;
        });
    }
}
