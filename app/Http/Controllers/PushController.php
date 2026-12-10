<?php

namespace App\Http\Controllers;

use App\Models\PushSubscription;
use App\Support\Push;
use Illuminate\Http\Request;

/** Daftar / berhenti berlangganan push notification, dan kirim notifikasi uji. */
class PushController extends Controller
{
    public function subscribe(Request $request)
    {
        $data = $request->validate([
            'endpoint' => ['required', 'url', 'max:500'],
            'keys.p256dh' => ['required', 'string', 'max:255'],
            'keys.auth' => ['required', 'string', 'max:255'],
        ]);

        PushSubscription::updateOrCreate(['endpoint' => $data['endpoint']], [
            'user_id' => $request->user()->id,
            'p256dh' => $data['keys']['p256dh'],
            'auth' => $data['keys']['auth'],
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);

        return response()->json(['ok' => true]);
    }

    public function unsubscribe(Request $request)
    {
        $endpoint = $request->validate(['endpoint' => ['required', 'string']])['endpoint'];
        PushSubscription::where('endpoint', $endpoint)->where('user_id', $request->user()->id)->delete();

        return response()->json(['ok' => true]);
    }

    public function test(Request $request)
    {
        $sent = Push::send($request->user()->pushSubscriptions()->get(), [
            'title' => 'Notifikasi aktif',
            'body' => 'Pengingat agenda akan muncul seperti ini setiap hari kerja pukul 07.00 WIB.',
            'url' => '/kalender',
            'tag' => 'uji',
        ]);

        return response()->json(['sent' => $sent]);
    }
}
