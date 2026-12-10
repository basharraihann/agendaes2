<?php

namespace App\Support;

use App\Models\PushSubscription;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

/**
 * Kirim Web Push (VAPID) ke perangkat yang berlangganan.
 * Catatan Windows (Laragon): PHP perlu variabel lingkungan OPENSSL_CONF yang menunjuk ke
 * openssl.cnf sejak PHP dijalankan, kalau tidak pembuatan kunci EC gagal. Di Linux
 * (Hostinger) tidak perlu apa-apa.
 */
class Push
{
    public static function configured(): bool
    {
        return (bool) (config('services.webpush.public_key') && config('services.webpush.private_key'));
    }

    /**
     * @param  Collection<int, PushSubscription>  $subs
     * @param  array{title: string, body: string, url?: string, tag?: string}  $message
     * @return int jumlah notifikasi yang terkirim
     */
    public static function send(Collection $subs, array $message): int
    {
        if (! self::configured() || $subs->isEmpty()) {
            return 0;
        }

        $webPush = new WebPush(['VAPID' => [
            'subject' => config('services.webpush.subject'),
            'publicKey' => config('services.webpush.public_key'),
            'privateKey' => config('services.webpush.private_key'),
        ]], ['TTL' => 4 * 3600, 'urgency' => 'high']);

        $payload = json_encode([
            'title' => $message['title'],
            'body' => $message['body'],
            'url' => $message['url'] ?? '/dashboard',
            'tag' => $message['tag'] ?? 'agenda',
        ]);

        foreach ($subs as $s) {
            $webPush->queueNotification(Subscription::create([
                'endpoint' => $s->endpoint,
                'publicKey' => $s->p256dh,
                'authToken' => $s->auth,
                'contentEncoding' => 'aes128gcm',
            ]), $payload);
        }

        $sent = 0;
        try {
            $reports = iterator_to_array($webPush->flush());
        } catch (\Throwable $e) {
            Log::error('Push tidak dapat dikirim: '.$e->getMessage());

            return 0;
        }
        foreach ($reports as $report) {
            if ($report->isSuccess()) {
                $sent++;
            } elseif ($report->isSubscriptionExpired()) {
                // Perangkat sudah berhenti berlangganan / izin dicabut.
                PushSubscription::where('endpoint', $report->getEndpoint())->delete();
            } else {
                Log::warning('Push gagal: '.$report->getReason());
            }
        }

        return $sent;
    }
}
