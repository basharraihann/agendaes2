import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { cx } from './ui';
import Icon from './Icon';
import { usePush } from '../lib/pwa';

/**
 * Kotak kecil di sidebar: untuk TU, pengingat pagi lewat push notification,
 * dinyalakan/dimatikan dengan tombol toggle.
 */
export default function AppTools({ wide }) {
    const { auth, vapidPublicKey } = usePage().props;
    const isTu = auth.user?.role === 'tu';
    const push = usePush(isTu ? vapidPublicKey : null);
    const [target, setTarget] = useState(null); // arah toggle selama proses berjalan
    const [tested, setTested] = useState(false);

    const busy = push.state === 'loading';
    const on = busy && target !== null ? target : push.state === 'on';
    const locked = push.state === 'denied' || push.state === 'install';

    const flip = async () => {
        if (busy || locked) return;
        const next = !on;
        setTarget(next); setTested(false);
        await (next ? push.enable() : push.disable());
        setTarget(null);
    };

    if (!isTu || push.state === 'unsupported') return null;

    if (!wide) {
        // Sidebar dilipat: cukup ikon lonceng yang berfungsi sebagai toggle.
        return (
            <div className="px-3 pb-2">
                <button type="button" onClick={flip} disabled={locked} title={on ? 'Pengingat aktif · klik untuk mematikan' : 'Aktifkan pengingat'}
                    aria-label="Pengingat pagi" aria-pressed={on}
                    className={cx('relative flex w-full items-center justify-center rounded-xl py-1.5 transition', on ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-100')}>
                    <Icon name={on ? 'bell' : 'bellOff'} className="h-[18px] w-[18px]" />
                    {on && <span className="absolute right-[calc(50%-12px)] top-1 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-white" />}
                </button>
            </div>
        );
    }

    const desc = {
        on: 'Notifikasi muncul pukul 07.00 WIB bila agenda hari itu belum diisi.',
        off: 'Dapatkan notifikasi pukul 07.00 WIB bila agenda belum diisi.',
        denied: 'Izin notifikasi diblokir. Izinkan lewat pengaturan situs di browser.',
        install: 'Di iPhone, pasang aplikasi ke layar utama dulu (Bagikan → Tambah ke Layar Utama), lalu buka dari sana.',
        loading: on ? 'Mengaktifkan…' : 'Memeriksa…',
    }[push.state];

    return (
        <div className="px-3 pb-2">
            <div className={cx('rounded-2xl border p-3 transition-colors duration-300', on ? 'border-emerald-200/80 bg-emerald-50/40' : 'border-slate-200/80 bg-white')}>
                <div className="flex items-center gap-2.5">
                    <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-300', on ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
                        <Icon name={on ? 'bell' : 'bellOff'} className={cx('h-4 w-4', on && !busy && 'animate-[ring_.6s_ease-in-out]')} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold leading-tight text-slate-800">Pengingat pagi</p>
                        <p className={cx('mt-0.5 text-[11px] font-medium leading-tight', on ? 'text-emerald-600' : 'text-slate-400')}>
                            {busy ? 'Memproses…' : on ? 'Aktif' : locked ? 'Tidak tersedia' : 'Nonaktif'}
                        </p>
                    </div>
                    <Toggle on={on} busy={busy} disabled={locked} onClick={flip} />
                </div>

                <p className="mt-2 text-[11px] leading-snug text-slate-500">{desc}</p>

                {push.state === 'on' && (
                    <button type="button" onClick={async () => { setTested(false); if (await push.test()) setTested(true); }}
                        className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 transition hover:text-brand-700">
                        <Icon name={tested ? 'check' : 'bell'} className="h-3.5 w-3.5" />{tested ? 'Notifikasi uji terkirim' : 'Kirim notifikasi uji'}
                    </button>
                )}
                {push.error && <p className="mt-1.5 text-[11px] text-red-600">{push.error}</p>}
            </div>
        </div>
    );
}

/** Saklar geser ala pengaturan HP. */
function Toggle({ on, busy, disabled, onClick }) {
    return (
        <button type="button" role="switch" aria-checked={on} aria-label="Pengingat pagi" onClick={onClick} disabled={disabled || busy}
            className={cx('relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-300 ease-[cubic-bezier(.4,0,.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2',
                on ? 'bg-emerald-500' : 'bg-slate-300', disabled && 'cursor-not-allowed opacity-50', busy && 'cursor-wait')}>
            <span className={cx('flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-[0_2px_4px_rgba(15,23,42,.25)] transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)]',
                on ? 'translate-x-5' : 'translate-x-0')}>
                {busy && <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-slate-300 border-t-slate-600" />}
            </span>
        </button>
    );
}
