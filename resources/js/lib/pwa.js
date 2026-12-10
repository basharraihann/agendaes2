import { useEffect, useState } from 'react';

/*
 * PWA: pendaftaran service worker, tombol "Pasang aplikasi", dan push notification.
 */

let installEvent = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; emit(); });
    window.addEventListener('appinstalled', () => { installEvent = null; emit(); });
}

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

/** { canInstall, install(), installed } */
export function useInstall() {
    const [, force] = useState(0);
    useEffect(() => { const fn = () => force((n) => n + 1); listeners.add(fn); return () => listeners.delete(fn); }, []);
    return {
        canInstall: !!installEvent && !isStandalone(),
        installed: typeof window !== 'undefined' && isStandalone(),
        install: async () => {
            if (!installEvent) return;
            installEvent.prompt();
            await installEvent.userChoice.catch(() => {});
            installEvent = null; emit();
        },
    };
}

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function urlBase64ToUint8Array(base64) {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const csrf = () => decodeURIComponent(document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.split('=')[1] ?? '');
const post = (url, body) => fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify(body ?? {}),
});

/**
 * Status push di perangkat ini.
 * state: 'unsupported' | 'install' | 'denied' | 'off' | 'on' | 'loading'
 * 'install': iPhone/iPad di Safari biasa; push baru tersedia setelah aplikasi dipasang ke layar utama.
 */
export function usePush(vapidKey) {
    const [state, setState] = useState('loading');
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!vapidKey) { setState('unsupported'); return; }
        if (!supported()) { setState(isIos() && !isStandalone() ? 'install' : 'unsupported'); return; }
        if (Notification.permission === 'denied') { setState('denied'); return; }
        navigator.serviceWorker.ready
            .then((reg) => reg.pushManager.getSubscription())
            .then((sub) => {
                setState(sub ? 'on' : 'off');
                if (sub) post('/push/subscribe', sub.toJSON()).catch(() => {}); // pastikan tersimpan di akun ini
            })
            .catch(() => setState('off'));
    }, [vapidKey]);

    const enable = async () => {
        setError(null); setState('loading');
        try {
            const perm = await Notification.requestPermission();
            if (perm !== 'granted') { setState(perm === 'denied' ? 'denied' : 'off'); return; }
            const reg = await navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);
            const sub = await reg.pushManager.getSubscription()
                ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
            const res = await post('/push/subscribe', sub.toJSON());
            if (!res.ok) throw new Error('server');
            setState('on');
        } catch {
            setError('Notifikasi gagal diaktifkan. Coba lagi.');
            setState('off');
        }
    };

    const disable = async () => {
        setError(null); setState('loading');
        try {
            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.getSubscription();
            if (sub) { await post('/push/unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
        } finally { setState('off'); }
    };

    const test = async () => {
        setError(null);
        const res = await post('/push/test').then((r) => r.json()).catch(() => null);
        if (!res?.sent) setError('Notifikasi uji tidak terkirim. Periksa koneksi atau aktifkan ulang notifikasi.');
        return res?.sent ?? 0;
    };

    return { state, error, enable, disable, test };
}
