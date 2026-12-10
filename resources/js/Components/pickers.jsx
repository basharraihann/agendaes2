import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';
import { cx } from './ui';
import { nowWib } from '../lib/time';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const WEEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Tanggal tampil: "Rabu, 9 Des 2026" */
export const fmtPicked = (s) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }) : '');

/* ---------------- Popover: menempel di bawah tombol, tidak terpotong modal ---------------- */
function Popover({ anchor, open, onClose, children, width }) {
    const ref = useRef(null);
    const [pos, setPos] = useState(null);

    useLayoutEffect(() => {
        if (!open || !anchor.current) return;
        const place = () => {
            const r = anchor.current.getBoundingClientRect();
            const h = ref.current?.offsetHeight ?? 360;
            const w = width ?? r.width;
            const below = window.innerHeight - r.bottom;
            const top = below < h + 12 && r.top > h + 12 ? r.top - h - 6 : r.bottom + 6;
            const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
            setPos({ top, left, width: w });
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
    }, [open, anchor, width]);

    useEffect(() => {
        if (!open) return;
        const down = (e) => !ref.current?.contains(e.target) && !anchor.current?.contains(e.target) && onClose();
        const key = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
        document.addEventListener('mousedown', down);
        document.addEventListener('keydown', key, true);
        return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key, true); };
    }, [open, onClose, anchor]);

    if (!open) return null;
    return createPortal(
        <div ref={ref} data-popover-open="1" style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? 0, width: pos?.width }}
            className="animate-pop-in z-[70] rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_12px_40px_-12px_rgba(15,23,42,.25)]">
            {children}
        </div>,
        document.body,
    );
}

const fieldCls = 'flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-slate-300 focus:outline-none focus-visible:border-brand-500 focus-visible:ring-4 focus-visible:ring-brand-100';

/* ---------------- DatePicker ---------------- */
export function DatePicker({ value, onChange, min, max, label, placeholder = 'Pilih tanggal', className }) {
    const anchor = useRef(null);
    const [open, setOpen] = useState(false);
    return (
        <>
            <button ref={anchor} type="button" onClick={() => setOpen((v) => !v)} className={cx(fieldCls, open && 'border-brand-500 ring-4 ring-brand-100', className)}>
                <Icon name="calendar" className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1">
                    {label && <span className="block text-[10.5px] font-medium leading-tight text-slate-400">{label}</span>}
                    <span className={cx('block truncate text-[13.5px] font-medium', value ? 'text-slate-800' : 'text-slate-400')}>{value ? fmtPicked(value) : placeholder}</span>
                </span>
                <Icon name="down" className={cx('h-4 w-4 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
            </button>
            <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} width={300}>
                <MonthGrid value={value} min={min} max={max} onPick={(d) => { onChange(d); setOpen(false); }} />
            </Popover>
        </>
    );
}

export function MonthGrid({ value, min, max, onPick }) {
    const today = nowWib().date;
    const base = value || today;
    const [cursor, setCursor] = useState(() => ({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 }));
    const first = new Date(Date.UTC(cursor.y, cursor.m, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    const move = (n) => setCursor(({ y, m }) => { const d = new Date(Date.UTC(y, m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });

    return (
        <div className="select-none">
            <div className="mb-3 flex items-center justify-between">
                <button type="button" onClick={() => move(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200" aria-label="Bulan sebelumnya"><Icon name="left" className="h-4 w-4" strokeWidth={2.4} /></button>
                <p className="text-[15px] font-bold text-slate-800">{MONTHS[cursor.m]} {cursor.y}</p>
                <button type="button" onClick={() => move(1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200" aria-label="Bulan berikutnya"><Icon name="right" className="h-4 w-4" strokeWidth={2.4} /></button>
            </div>
            <div className="grid grid-cols-7 gap-y-1 text-center">
                {WEEK.map((w, i) => <span key={w} className={cx('pb-1 text-[11.5px] font-semibold', i >= 5 ? 'text-rose-500' : 'text-slate-400')}>{w}</span>)}
                {cells.map((d, i) => {
                    if (!d) return <span key={`e${i}`} />;
                    const s = ymd(cursor.y, cursor.m, d);
                    const weekend = i % 7 >= 5;
                    const sel = s === value;
                    const isToday = s === today;
                    const disabled = (min && s < min) || (max && s > max);
                    return (
                        <button key={s} type="button" disabled={disabled} onClick={() => onPick(s)}
                            className={cx('mx-auto flex h-9 w-9 items-center justify-center rounded-full text-[13.5px] font-medium tabular transition',
                                sel ? 'bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-300'
                                    : disabled ? 'cursor-not-allowed text-slate-300'
                                        : cx(weekend ? 'text-rose-500' : 'text-slate-700', 'hover:bg-slate-100', isToday && 'font-bold underline decoration-accent-500 decoration-2 underline-offset-4'))}>
                            {d}
                        </button>
                    );
                })}
            </div>
            <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                <button type="button" onClick={() => onPick(today)} disabled={min && today < min} className="text-[13px] font-semibold text-brand-600 hover:text-brand-800 disabled:opacity-40">Hari ini</button>
            </div>
        </div>
    );
}

/* ---------------- TimePicker (24 jam, WIB) ---------------- */
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export function TimePicker({ value, onChange, label, placeholder = '--.--' }) {
    const anchor = useRef(null);
    const [open, setOpen] = useState(false);
    const [h, m] = value ? value.split(':') : ['', ''];
    const hourRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const t = setTimeout(() => hourRef.current?.querySelector('[data-on="1"]')?.scrollIntoView({ block: 'center' }), 0);
        return () => clearTimeout(t);
    }, [open]);

    const set = (nh, nm) => onChange(`${nh}:${nm}`);

    return (
        <>
            <button ref={anchor} type="button" onClick={() => setOpen((v) => !v)} className={cx(fieldCls, open && 'border-brand-500 ring-4 ring-brand-100')}>
                <Icon name="clock" className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1">
                    {label && <span className="block text-[10.5px] font-medium leading-tight text-slate-400">{label}</span>}
                    <span className={cx('block text-[13.5px] font-medium tabular', value ? 'text-slate-800' : 'text-slate-400')}>
                        {value ? `${h}.${m}` : placeholder} <span className="text-[11px] font-semibold text-slate-400">WIB</span>
                    </span>
                </span>
            </button>
            <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} width={220}>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <p className="mb-1.5 text-center text-[11px] font-semibold text-slate-400">Jam</p>
                        <div ref={hourRef} className="scrollbar-thin h-52 space-y-0.5 overflow-y-auto pr-1">
                            {HOURS.map((x) => (
                                <button key={x} type="button" data-on={x === h ? '1' : '0'} onClick={() => set(x, m || '00')}
                                    className={cx('w-full rounded-lg py-1.5 text-[13.5px] font-medium tabular transition', x === h ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-slate-100', (Number(x) < 7 || Number(x) > 18) && x !== h && 'text-slate-400')}>
                                    {x}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p className="mb-1.5 text-center text-[11px] font-semibold text-slate-400">Menit</p>
                        <div className="scrollbar-thin h-52 space-y-0.5 overflow-y-auto pr-1">
                            {MINUTES.map((x) => (
                                <button key={x} type="button" onClick={() => { set(h || '09', x); setOpen(false); }}
                                    className={cx('w-full rounded-lg py-1.5 text-[13.5px] font-medium tabular transition', x === m ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-slate-100')}>
                                    {x}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <p className="mt-3 border-t border-slate-100 pt-2.5 text-center text-[11px] text-slate-400">Format 24 jam · Waktu Indonesia Barat</p>
            </Popover>
        </>
    );
}
