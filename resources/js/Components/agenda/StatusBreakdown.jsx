import { useState } from 'react';
import { UnitIcon, cx } from '../ui';
import Icon from '../Icon';
import { STATUS, sayStatus } from '../../lib/agenda';

const ORDER = ['kantor', 'rapat_luar', 'dinas_luar', 'cuti', 'kosong'];

/**
 * Ringkasan status pimpinan (titik warna + jumlah). Setiap status bisa diklik
 * untuk membuka daftar pejabat yang sedang berada di status itu.
 * rows: [{ unit, st }] — st dari statusAt().
 */
export default function StatusBreakdown({ rows, className }) {
    const [open, setOpen] = useState(null);
    const count = (k) => rows.filter((r) => r.st.code === k).length;
    const shown = open && count(open) > 0 ? open : null;

    return (
        <div className={className}>
            <div className="flex flex-wrap gap-1.5">
                {ORDER.map((k) => {
                    const n = count(k);
                    if (!n) return null;
                    const on = shown === k;
                    return (
                        <button key={k} type="button" onClick={() => setOpen(on ? null : k)} aria-expanded={on}
                            title={on ? 'Sembunyikan daftar' : `Lihat siapa saja yang ${STATUS[k].label.toLowerCase()}`}
                            className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition',
                                on ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300')}>
                            <span className={cx('h-1.5 w-1.5 rounded-full', STATUS[k].dot)} />{n} {STATUS[k].label.toLowerCase()}
                            <Icon name="down" className={cx('h-3 w-3 transition-transform', on ? 'rotate-180 text-white/70' : 'text-slate-400')} strokeWidth={2.2} />
                        </button>
                    );
                })}
            </div>
            {shown && (
                <div className="mt-3 max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white text-left">
                    <p className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[.08em] text-slate-500">
                        <span className={cx('h-1.5 w-1.5 rounded-full', STATUS[shown].dot)} />{STATUS[shown].label}
                    </p>
                    <ul className="divide-y divide-slate-100">
                        {rows.filter((r) => r.st.code === shown).map((r) => (
                            <li key={r.unit.id} className="flex items-center gap-3 px-3.5 py-2.5">
                                <UnitIcon unit={r.unit} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold text-slate-800">{r.unit.official?.name ?? '(pejabat belum diisi)'}</p>
                                    <p className="truncate text-[11.5px] text-slate-500">{r.unit.leader_title ?? r.unit.name} · {sayStatus(r.st)}</p>
                                </div>
                                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">{r.unit.name}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
