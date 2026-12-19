<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class BulletinController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:2000'],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        $request->user()->bulletins()->create($validated);

        return back();
    }

    public function destroy(Request $request, Bulletin $bulletin): RedirectResponse
    {
        abort_unless($bulletin->user_id === $request->user()->id, 403);

        $bulletin->delete();

        return back();
    }
}
