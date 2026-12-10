import { useForm } from '@inertiajs/react';
import { Button, Modal, Req, UnitIcon, cx } from '../ui';
import Icon from '../Icon';
import { TimePicker } from '../pickers';
import { fmtDate, minToHm } from '../../lib/time';

const hm = (m) => minToHm(m).replace('.', ':');
const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };

/**
 * Form "Jadwalkan rapat" (TU Sesmenko / admin). Dibuka dari hasil "Cari waktu pertemuan":
 * jam awal = awal rentang yang tersedia, lama = durasi yang dipilih.
 * Disimpan sebagai agenda di setiap pimpinan peserta sekaligus.
 */
export default function ScheduleMeeting({ open, onClose, date, window: win, duration, units, skipped = [] }) {
    const startMin = win?.[0] ?? 9 * 60;
    const form = useForm({
        title: '',
        location: 'Ruang Rapat Sesmenko',
        status: 'kantor',
        start_time: hm(startMin),
        end_time: hm(Math.min(startMin + duration, 23 * 60 + 59)),
    });
    const d = form.data;
    const outside = win && (toMin(d.start_time) < win[0] || toMin(d.end_time) > win[1]);

    const setStart = (v) => {
        const len = Math.max(15, toMin(d.end_time) - toMin(d.start_time));
        form.setData((p) => ({ ...p, start_time: v, end_time: hm(Math.min(toMin(v) + len, 23 * 60 + 59)) }));
    };

    const submit = (e) => {
        e?.preventDefault();
        form.transform((data) => ({ ...data, date, official_ids: units.map((u) => u.official.id) }));
        form.post('/rapat', { preserveScroll: true, preserveState: true, onSuccess: () => { form.reset(); onClose(); } });
    };

    return (
        <Modal open={open} onClose={onClose} wide title="Jadwalkan rapat" subtitle={date ? fmtDate(date) : ''}
            icon={<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="calendar" className="h-[18px] w-[18px]" /></span>}
            footer={(
                <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={onClose}>Batal</Button>
                    <Button size="sm" onClick={submit} disabled={form.processing} className="min-w-[140px]">
                        {form.processing ? 'Menyimpan…' : `Jadwalkan untuk ${units.length} Eselon 2`}
                    </Button>
                </div>
            )}>
            <form onSubmit={submit} className="space-y-5">
                <div>
                    <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">Peserta<Req /></p>
                    <div className="flex flex-wrap gap-1.5">
                        {units.map((u) => (
                            <span key={u.id} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-0.5 pl-0.5 pr-2.5 text-[12px] font-medium text-slate-700">
                                <UnitIcon unit={u} size="xs" className="!rounded-full" />{u.official.name}
                            </span>
                        ))}
                    </div>
                    {skipped.length > 0 && (
                        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-accent-50 px-2.5 py-2 text-[11.5px] leading-snug text-accent-700">
                            <Icon name="info" className="mt-px h-3.5 w-3.5 shrink-0" />
                            <span>Tidak diikutkan karena jadwalnya bentrok: <b>{skipped.join(', ')}</b>.</span>
                        </p>
                    )}
                    {form.errors.official_ids && <p className="mt-1.5 text-[12.5px] text-red-600">{form.errors.official_ids}</p>}
                </div>

                <label className="block">
                    <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Nama rapat<Req /></span>
                    <input autoFocus value={d.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="Contoh: Rapat Eselon 2 mingguan"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13.5px] outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
                    {form.errors.title && <span className="mt-1.5 block text-[12.5px] text-red-600">{form.errors.title}</span>}
                </label>

                <div>
                    <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">Tempat<Req /></p>
                    <div className="mb-2 inline-flex rounded-xl border border-slate-200 bg-white p-1">
                        {[['kantor', 'Di kantor', 'office'], ['rapat_luar', 'Di luar kantor', 'briefcase']].map(([k, l, ic]) => (
                            <button key={k} type="button" onClick={() => form.setData('status', k)}
                                className={cx('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition', d.status === k ? 'bg-brand-600 text-white' : 'text-slate-500 hover:text-slate-800')}>
                                <Icon name={ic} className="h-4 w-4" />{l}
                            </button>
                        ))}
                    </div>
                    <div className="relative">
                        <Icon name="pin" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input value={d.location} onChange={(e) => form.setData('location', e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13.5px] outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
                    </div>
                    {form.errors.location && <p className="mt-1.5 text-[12.5px] text-red-600">{form.errors.location}</p>}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                    <p className="mb-2 text-[12.5px] font-semibold text-slate-700">Jam<Req /> <span className="font-normal text-slate-400">(WIB)</span></p>
                    <div className="grid grid-cols-2 gap-2">
                        <TimePicker label="Mulai" value={d.start_time} onChange={setStart} />
                        <TimePicker label="Selesai" value={d.end_time} onChange={(v) => form.setData('end_time', v)} />
                    </div>
                    {win && <p className={cx('mt-2 text-[11.5px]', outside ? 'font-medium text-accent-700' : 'text-slate-500')}>
                        {outside ? 'Perhatian: jam ini di luar rentang yang tersedia untuk peserta' : 'Semua peserta terpilih tersedia'} ({minToHm(win[0])}–{minToHm(win[1])}).
                    </p>}
                    {form.errors.end_time && <p className="mt-1.5 text-[12.5px] text-red-600">{form.errors.end_time}</p>}
                </div>

                <p className="flex items-start gap-2 rounded-xl bg-brand-50/60 px-3 py-2.5 text-[12px] text-brand-800">
                    <Icon name="info" className="mt-px h-4 w-4 shrink-0" />
                    Rapat langsung masuk ke agenda setiap peserta dan terlihat oleh TU masing-masing unit.
                </p>
                <button type="submit" className="hidden" />
            </form>
        </Modal>
    );
}
