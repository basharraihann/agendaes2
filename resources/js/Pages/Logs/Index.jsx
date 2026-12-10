import { Head, Link, router } from '@inertiajs/react';
import { cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import { STATUS } from '../../lib/agenda';
import { fmtDateShort, fmtTime } from '../../lib/time';

const ACTIONS = {
    dibuat: { label: 'Dibuat', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: 'plus' },
    diubah: { label: 'Diubah', cls: 'bg-blue-50 text-blue-700 ring-blue-200', icon: 'edit' },
    dihapus: { label: 'Dihapus', cls: 'bg-red-50 text-red-700 ring-red-200', icon: 'trash' },
};
const FIELD_LABEL = { title: 'Kegiatan', location: 'Lokasi', status: 'Posisi', start_date: 'Tanggal mulai', end_date: 'Tanggal selesai', start_time: 'Jam mulai', end_time: 'Jam selesai' };

const fmtAt = (iso) => new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(/\./g, ':').replace(',', ' ·') + ' WIB';

function fmtValue(field, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (field === 'status') return STATUS[v]?.label ?? v;
    if (field === 'start_date' || field === 'end_date') return fmtDateShort(v);
    if (field === 'start_time' || field === 'end_time') return fmtTime(v);
    return v;
}

function when(s) {
    const date = s.start_date === s.end_date ? fmtDateShort(s.start_date) : `${fmtDateShort(s.start_date)} – ${fmtDateShort(s.end_date)}`;
    return s.start_time ? `${date} · ${fmtTime(s.start_time)}${s.end_time ? `–${fmtTime(s.end_time)}` : ''}` : `${date} · seharian`;
}

export default function Logs({ logs, units, filters, lockedUnit }) {
    const go = (patch) => router.get('/riwayat', { ...filters, ...patch, page: undefined }, { preserveScroll: true, preserveState: true, replace: true });

    return (
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <Head title="Riwayat perubahan" />
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="history" className="h-[18px] w-[18px]" /></span>
                    <div className="min-w-0">
                        <h1 className="font-semibold text-gray-900">Riwayat perubahan agenda</h1>
                        <p className="text-sm text-gray-500">Siapa menambah, mengubah, atau menghapus agenda, beserta waktunya.{lockedUnit && ` Menampilkan ${lockedUnit}.`}</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {units.length > 0 && (
                        <select value={filters.unit ?? ''} onChange={(e) => go({ unit: e.target.value || undefined })}
                            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-slate-700 outline-none focus:border-brand-500">
                            <option value="">Semua unit</option>
                            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                    )}
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                        {[[null, 'Semua'], ['dibuat', 'Dibuat'], ['diubah', 'Diubah'], ['dihapus', 'Dihapus']].map(([k, l]) => (
                            <button key={l} type="button" onClick={() => go({ aksi: k ?? undefined })}
                                className={cx('rounded-md px-2.5 py-1 text-[12.5px] font-semibold transition', (filters.aksi ?? null) === k ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800')}>
                                {l}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {logs.data.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">Belum ada riwayat perubahan.</div>
            ) : (
                <ol className="space-y-2">
                    {logs.data.map((l) => {
                        const A = ACTIONS[l.action];
                        const s = l.snapshot;
                        return (
                            <li key={l.id} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
                                <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
                                    <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', A.cls)}>
                                        <Icon name={A.icon} className="h-3 w-3" strokeWidth={2.4} />{A.label}
                                    </span>
                                    <div className="order-last min-w-0 basis-full sm:order-none sm:basis-0 sm:flex-1">
                                        <p className="text-[13.5px] font-semibold text-slate-900">
                                            {s.status === 'cuti' ? 'Cuti' : s.title}
                                            {s.meeting_uid && <span className="ml-1.5 rounded bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-brand-700">rapat Sesmenko</span>}
                                        </p>
                                        <p className="mt-0.5 text-[12px] text-slate-500">
                                            {[l.unit, l.official].filter(Boolean).join(' · ')} · {when(s)}{s.status !== 'cuti' && s.location && s.location !== '-' ? ` · ${s.location}` : ''}
                                        </p>
                                    </div>
                                    <p className="ml-auto text-right text-[11.5px] leading-snug text-slate-500">
                                        <b className="block font-semibold text-slate-700">{l.user}</b>{fmtAt(l.at)}
                                    </p>
                                </div>
                                {l.changes && Object.keys(l.changes).length > 0 && (
                                    <ul className="mt-2.5 space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[12px]">
                                        {Object.entries(l.changes).map(([f, [a, b]]) => (
                                            <li key={f} className="flex flex-wrap items-center gap-1.5">
                                                <span className="w-28 shrink-0 text-slate-500">{FIELD_LABEL[f] ?? f}</span>
                                                <span className="text-slate-400 line-through">{fmtValue(f, a)}</span>
                                                <Icon name="right" className="h-3 w-3 text-slate-400" />
                                                <span className="font-semibold text-slate-800">{fmtValue(f, b)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        );
                    })}
                </ol>
            )}

            {logs.last_page > 1 && (
                <div className="mt-4 flex items-center justify-between gap-3 text-[13px]">
                    <span className="text-slate-500">Halaman {logs.current_page} dari {logs.last_page} · {logs.total} catatan</span>
                    <div className="flex gap-2">
                        {logs.prev_page_url && <Link href={logs.prev_page_url} preserveScroll className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">Sebelumnya</Link>}
                        {logs.next_page_url && <Link href={logs.next_page_url} preserveScroll className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">Berikutnya</Link>}
                    </div>
                </div>
            )}
        </div>
    );
}
