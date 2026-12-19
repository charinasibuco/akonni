<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class ProfileBio implements ValidationRule
{
    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $length = grapheme_strlen($value);
        if (! is_int($length) || $length > 120) {
            $fail('Your bio must be 120 characters or fewer.');
        }

        if (preg_match('/<(?:\/?[a-z][^>]*|![^>]*|\?[^>]*)>/i', $value)) {
            $fail('Use plain text without HTML in your bio.');
        }
    }
}
