<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'vapidPublicKey' => config('services.webpush.public_key'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'role' => $user->role,
                    'can_schedule' => $user->canScheduleMeetings(),
                    'photo' => $user->photoUrl(),
                    'has_photo' => (bool) $user->avatar,
                    'avatar_style' => $user->avatar_style ?: 'initials',
                    'avatar_seed' => $user->avatar_seed ?: $user->name,
                    'unit' => $user->unit?->only(['id', 'name', 'full_name', 'leader_title']),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
