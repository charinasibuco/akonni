<?php

namespace Database\Seeders;

use App\Models\SlamBookQuestion;
use Illuminate\Database\Seeder;

class SlamBookQuestionSeeder extends Seeder
{
    public function run(): void
    {
        $personal = [
            'All About Me' => ['What is your nickname?', 'Describe yourself in three words.', 'What is your zodiac sign?', 'What are your hobbies?', 'What is your hidden talent?', 'What makes you happy?'],
            'My Favourites' => ['Favourite colour?', 'Favourite food?', 'Favourite song?', 'Favourite singer?', 'Favourite movie?', 'Favourite flower?', 'Favourite cartoon?', 'Favourite place?'],
            'Love and Friendship' => ['What is love?', 'What is friendship?', 'Who is your crush?', 'Do you believe in love at first sight?', 'Love or money?', 'What is your ideal partner?', 'What do you value most in a friend?'],
            'Childhood and Memories' => ['What was your childhood dream?', 'What was your favourite school subject?', 'What is your most unforgettable school memory?', 'What song reminds you of your childhood?', 'What was your most embarrassing moment?'],
            'Dreams and Wishes' => ['What is your greatest ambition?', 'What is your dream destination?', 'What are your three wishes?', 'Who is your inspiration?'],
            'Words to Remember' => ['What is your motto in life?', 'What is your favourite quotation?', 'What message would you like to leave for someone reading your Slam Book?'],
        ];
        $friend = ['What was your first impression of {friend}?', 'Describe {friend} in three words.', 'How did you and {friend} meet?', 'What song reminds you of {friend}?', 'What do you admire most about {friend}?', 'What is your favourite memory with {friend}?', 'What emoji best describes {friend}?', 'What nickname would you give {friend}?', 'What makes {friend} special?', 'What is your wish for {friend}?', "What is something nice you've always wanted to tell {friend}?", 'What is something about {friend} you will never forget?'];

        $order = 0;
        foreach ($personal as $category => $prompts) {
            foreach ($prompts as $prompt) {
                $order++;
                SlamBookQuestion::query()->updateOrCreate(['key' => 'personal-'.$order], [
                    'type' => 'personal', 'category' => $category, 'prompt' => $prompt,
                    'display_order' => $order, 'is_active' => true,
                ]);
            }
        }
        foreach ($friend as $index => $prompt) {
            SlamBookQuestion::query()->updateOrCreate(['key' => 'friend-'.($index + 1)], [
                'type' => 'friend', 'category' => 'Friends', 'prompt' => $prompt,
                'display_order' => $index + 1, 'is_active' => true,
            ]);
        }
    }
}
