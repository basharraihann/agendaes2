import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { cx } from './ui';
import Icon from './Icon';
import { usePush } from '../lib/pwa';

/**
 * Kotak kecil di sidebar: pasang aplikasi (PWA) dan, untuk TU,
 * pengingat pagi lewat push notification.
 */
export default function AppTools({ wide }) {
    const { auth, vapidPublicKey } = usePage().props;
    const isTu = auth.user?.role === 'tu';
    const push = usePush(isTu ? vapidPublicKey : null);
    const [tested, setTested] = useState(false);

    if (!wide) {
        // Sidebar dilipat: cukup ikon.
        return (
            <div className="space-y-1 px-3 pb-2">
                {isTu && push.state === 'off' && <IconBtn icon="bell" label="Aktifkan pengingat" onClick={push.enable} />}
            </div>
        );
    }

    const showPush = isTu && push.state !== 'unsupported';
    if (!showPush) return null;

    return (
        <div className="space-y-2 px-3 pb-2">
            {showPush && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
                    <div className="flex items-start gap-2.5">
                        <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', push.state === 'on' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
                            <Icon name={push.state === 'on' ? 'bell' : 'bellOff'} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-[12.5px] font-semibold leading-tight text-slate-800">Pengingat pagi</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                                {push.state === 'on' && 'Aktif. Notifikasi muncul pukul 07.00 WIB bila agenda hari itu belum diisi.'}
                                {push.state === 'off' && 'Dapatkan notifikasi pukul 07.00 WIB bila agenda belum diisi.'}
                                {push.state === 'denied' && 'Izin notifikasi diblokir. Buka pengaturan situs di browser untuk mengizinkan.'}
                                {push.state === 'loading' && 'Memeriksa…'}
                            </p>
                        </div>
                    </div>
                    {push.state === 'off' && (
                        <button type="button" onClick={push.enable} className="mt-2.5 w-full rounded-lg bg-brand-600 py-1.5 text-[12px] font-semibold text-white transition hover:bg-brand-700">
                            Aktifkan notifikasi
                        </button>
                    )}
                    {push.state === 'on' && (
                        <div className="mt-2.5 flex gap-1.5">
                            <button type="button" onClick={async () => { setTested(false); if (await push.test()) setTested(true); }}
                                className="flex-1 rounded-lg border border-slate-200 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-50">
                                {tested ? 'Terkirim ✓' : 'Kirim uji'}
                            </button>
                            <button type="button" onClick={push.disable} className="rounded-lg px-2 py-1.5 text-[11.5px] font-semibold text-slate-500 transition hover:bg-slate-100">
                                Matikan
                            </button>
                        </div>
                    )}
                    {push.error && <p className="mt-1.5 text-[11px] text-red-600">{push.error}</p>}
                </div>
            )}
        </div>
    );
}

function IconBtn({ icon, label, onClick }) {
    return (
        <button type="button" onClick={onClick} title={label} aria-label={label}
            className="flex w-full items-center justify-center rounded-xl py-1.5 text-brand-600 transition hover:bg-brand-50">
            <Icon name={icon} className="h-[18px] w-[18px]" />
        </button>
    );
}
