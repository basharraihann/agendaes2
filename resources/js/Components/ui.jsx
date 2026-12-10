import { useEffect } from 'react';
import { unitMeta as unitMetaSafe } from '../lib/units';
import IconSvg from './Icon';
import { STATUS } from '../lib/agenda';

export const cx = (...c) => c.filter(Boolean).join(' ');

export function Button({ variant = 'primary', size = 'md', className, ...props }) {
    const v = {
        primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-300',
        secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
        soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
        ghost: 'text-slate-600 hover:bg-slate-100',
        danger: 'border-2 border-red-200 bg-white text-red-500 hover:bg-red-50',
    }[variant];
    const s = { xs: 'h-8 px-3 text-xs', sm: 'h-9 px-3.5 text-sm', md: 'h-10 px-4 text-sm', lg: 'h-12 px-5 text-base' }[size];
    return <button type="button" className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed', v, s, className)} {...props} />;
}

export function IconButton({ className, ...props }) {
    return <button type="button" className={cx('inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-brand-200 hover:text-brand-600', className)} {...props} />;
}

export function Chip({ active, className, ...props }) {
    return (
        <button
            type="button"
            className={cx(
                'rounded-full border px-3.5 py-1.5 text-sm font-medium transition active:scale-95',
                active ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:text-brand-700',
                className,
            )}
            {...props}
        />
    );
}

/** Badge status: kotak kecil bertepi + titik warna (gaya SPJ). */
export function StatusBadge({ code, className, big }) {
    const s = STATUS[code] ?? STATUS.kosong;
    return (
        <span className={cx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border font-semibold', big ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]', s.chip, className)}>
            <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', s.dot)} />
            {s.label}
        </span>
    );
}

/** Tanda bintang merah untuk isian wajib. */
export function Req() {
    return <span className="ml-0.5 text-red-500" title="Wajib diisi" aria-label="wajib">*</span>;
}

export function Field({ label, error, hint, children, optional, required }) {
    return (
        <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between text-sm font-semibold text-slate-700">
                <span>{label}{required && <Req />}</span>
                {optional && <span className="text-xs font-normal text-slate-400">opsional</span>}
            </span>
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
            {error && <span className="mt-1 block text-sm text-red-600">{error}</span>}
        </label>
    );
}

export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50 disabled:opacity-60';

export function Modal({ open, onClose, title, subtitle, icon, children, footer, wide }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && !document.querySelector('[data-popover-open]') && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
            <div className={cx('animate-pop-in relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
                <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    {icon}
                    <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-bold leading-tight text-gray-900">{title}</h2>
                        {subtitle && <p className="mt-0.5 truncate text-[12.5px] text-gray-500">{subtitle}</p>}
                    </div>
                    <button type="button" onClick={onClose} className="-mr-1 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600" aria-label="Tutup">
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                    </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">{footer}</div>}
            </div>
        </div>
    );
}

export function Card({ className, ...props }) {
    return <div className={cx('rounded-2xl border border-gray-100 bg-white p-5 shadow-sm', className)} {...props} />;
}

/** Judul halaman sederhana (gaya header SPJ): judul tegas, keterangan abu. */
export function PageHeader({ title, subtitle, children }) {
    return (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
                <h1 className="text-xl font-semibold leading-tight text-gray-800">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
            </div>
            {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
        </div>
    );
}

/** Kartu angka (gaya ringkasan SPJ): label, ikon kecil, angka besar, keterangan. */
export function StatCard({ label, value, note, tone = 'bg-brand-50 text-brand-600', icon, className }) {
    return (
        <div className={cx('rounded-2xl border border-gray-100 bg-white p-5 shadow-sm', className)}>
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-500">{label}</p>
                <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tone)}>{icon}</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-800 tabular">{value}</p>
            {note && <p className="mt-1 text-xs text-gray-400">{note}</p>}
        </div>
    );
}

/** Ikon unit dalam kotak bergradasi biru (gaya kotak ikon SPJ). */
export function UnitIcon({ unit, size = 'md', className }) {
    const { icon } = unitMetaSafe(unit);
    const s = { xs: 'h-6 w-6 rounded-md', sm: 'h-8 w-8 rounded-lg', md: 'h-11 w-11 rounded-xl', lg: 'h-12 w-12 rounded-2xl' }[size];
    const i = { xs: 'h-3.5 w-3.5', sm: 'h-4 w-4', md: 'h-[22px] w-[22px]', lg: 'h-6 w-6' }[size];
    return (
        <span className={cx('flex shrink-0 items-center justify-center bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100', s, className)}>
            <IconSvg name={icon} className={i} strokeWidth={1.8} />
        </span>
    );
}
