import { useState } from 'react';
import { Modal, cx } from './ui';
import Icon from './Icon';
import { useInstall } from '../lib/pwa';

const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);
const isIos = () => /iphone|ipad|ipod/i.test(ua()) || (/macintosh/i.test(ua()) && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(ua());

/**
 * Tombol "Pasang aplikasi" (PWA) untuk bar atas.
 * Bila browser menyediakan prompt pemasangan, langsung tampil; bila tidak
 * (iPhone/Safari, atau situs belum HTTPS), tampil petunjuk singkat.
 * Tersembunyi bila aplikasi sudah dibuka sebagai aplikasi terpasang.
 */
export default function InstallButton({ className, compact = false }) {
    const { canInstall, installed, install } = useInstall();
    const [help, setHelp] = useState(false);
    if (installed) return null;

    const onClick = () => (canInstall ? install() : setHelp(true));

    return (
        <>
            <button type="button" onClick={onClick} title="Pasang aplikasi di perangkat ini"
                className={cx('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 text-[13px] font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-100', className)}>
                <Icon name="download" className="h-4 w-4" strokeWidth={2.2} />
                <span className={compact ? 'hidden sm:inline' : ''}>Pasang aplikasi</span>
            </button>
            <Modal open={help} onClose={() => setHelp(false)} title="Pasang aplikasi" subtitle="Buka Agenda Eselon 2 langsung dari layar utama"
                icon={<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon name="download" className="h-[18px] w-[18px]" /></span>}>
                <Steps />
                {typeof window !== 'undefined' && !window.isSecureContext && (
                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[12.5px] text-amber-800">
                        <Icon name="alert" className="mt-px h-4 w-4 shrink-0" />
                        Situs ini belum memakai HTTPS, sehingga browser belum mengizinkan pemasangan. Setelah situs memakai HTTPS, tombol ini langsung memasang aplikasi.
                    </p>
                )}
            </Modal>
        </>
    );
}

function Steps() {
    const steps = isIos()
        ? ['Buka situs ini di Safari.', <>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</>, <>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</>]
        : isAndroid()
            ? ['Buka situs ini di Chrome.', <>Ketuk menu <b>⋮</b> di pojok kanan atas.</>, <>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</>]
            : ['Buka situs ini di Chrome atau Edge.', <>Klik ikon <b>pasang</b> di ujung kanan kolom alamat, atau menu <b>⋮</b> › <b>Instal Agenda Eselon 2</b>.</>, 'Aplikasi terbuka di jendela sendiri dan muncul di menu Start / Dock.'];
    return (
        <ol className="space-y-2.5">
            {steps.map((s, i) => (
                <li key={i} className="flex items-start gap-3 text-[13.5px] text-slate-700">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[12px] font-bold text-white">{i + 1}</span>
                    <span className="pt-0.5">{s}</span>
                </li>
            ))}
        </ol>
    );
}
