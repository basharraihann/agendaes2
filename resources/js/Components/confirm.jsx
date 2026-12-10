import { useEffect, useState } from 'react';
import Icon from './Icon';
import { cx } from './ui';

// Dialog konfirmasi pengganti window.confirm(). Pakai: if (await confirmDialog({...})) { ... }
let push = null;

export function confirmDialog(opts) {
    return new Promise((resolve) => {
        if (!push) return resolve(window.confirm(opts.message ?? opts.title));
        push({ ...opts, resolve });
    });
}

/** Dipasang sekali di layout. */
export function ConfirmHost() {
    const [d, setD] = useState(null);
    useEffect(() => { push = setD; return () => { push = null; }; }, []);

    const close = (ok) => { d?.resolve(ok); setD(null); };

    useEffect(() => {
        if (!d) return;
        const key = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); close(false); }
            if (e.key === 'Enter') { e.preventDefault(); close(true); }
        };
        document.addEventListener('keydown', key, true);
        return () => document.removeEventListener('keydown', key, true);
    });

    if (!d) return null;
    const danger = d.tone !== 'primary';
    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => close(false)} />
            <div className="animate-pop-in relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
                <span className={cx('mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full', danger ? 'bg-red-50 text-red-500 ring-8 ring-red-50/50' : 'bg-brand-50 text-brand-600 ring-8 ring-brand-50/50')}>
                    <Icon name={d.icon ?? (danger ? 'trash' : 'info')} className="h-[22px] w-[22px]" />
                </span>
                <h3 className="text-[16px] font-bold text-slate-900">{d.title}</h3>
                {d.message && <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">{d.message}</p>}
                {d.detail && <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-left text-[13px] text-slate-700">{d.detail}</div>}
                <div className="mt-6 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => close(false)} className="h-10 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
                        {d.cancelText ?? 'Batal'}
                    </button>
                    <button type="button" autoFocus onClick={() => close(true)}
                        className={cx('h-10 rounded-lg text-sm font-semibold text-white transition', danger ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-600 hover:bg-brand-700')}>
                        {d.confirmText ?? 'Ya, lanjut'}
                    </button>
                </div>
            </div>
        </div>
    );
}
