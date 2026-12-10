import { router, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Button, Modal, Req, cx } from '../ui';
import Icon from '../Icon';
import { DatePicker, TimePicker, fmtPicked } from '../pickers';
import { confirmDialog } from '../confirm';
import { STATUS } from '../../lib/agenda';
import { addDays, relativeDay } from '../../lib/time';

const STATUS_ORDER = ['rapat_luar', 'kantor', 'dinas_luar', 'cuti'];
const DEFAULT_LOCATIONS = [{ location: 'Kantor', status: 'kantor' }];
const DURATIONS = [[30, '30 mnt'], [60, '1 jam'], [90, '1,5 jam'], [120, '2 jam']];
const MAX_ENTRIES = 5;

const toHm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13.5px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100';

let keySeq = 0;
function newEntry({ agenda, date, start_time, end_time } = {}) {
    const startDate = agenda?.start_date ?? date;
    return {
        key: ++keySeq,
        title: agenda?.status === 'cuti' ? '' : agenda?.title ?? '',
        location: agenda?.status === 'cuti' ? '' : agenda?.location ?? '',
        // Posisi pimpinan sengaja dikosongkan pada agenda baru agar TU wajib memilih.
        status: agenda?.status ?? '',
        start_date: startDate,
        end_date: agenda?.end_date ?? startDate,
        start_time: agenda?.start_time ?? start_time ?? '',
        end_time: agenda?.end_time ?? end_time ?? '',
        multiDay: agenda ? agenda.start_date !== agenda.end_date : false,
        allDay: !(agenda?.start_time ?? start_time),
    };
}

/** Bentuk data yang dikirim ke server untuk satu agenda. */
function payload(e) {
    const cuti = e.status === 'cuti';
    return {
        status: e.status,
        // Cuti tidak butuh kegiatan & lokasi.
        title: cuti ? 'Cuti' : e.title,
        location: cuti ? '-' : e.status === 'kantor' ? 'Kantor' : e.location,
        start_date: e.start_date,
        end_date: e.multiDay ? e.end_date : e.start_date,
        start_time: e.allDay || cuti ? null : e.start_time || null,
        end_time: e.allDay || cuti || !e.start_time ? null : e.end_time || null,
    };
}

/**
 * Form tambah/ubah agenda untuk TU.
 * Mode tambah bisa berisi beberapa agenda sekaligus (maks. 5) dalam satu kali simpan.
 * Urutan tiap agenda: posisi pimpinan → kegiatan & lokasi (tidak perlu untuk cuti) → waktu.
 * defaults: { date, start_time, end_time }
 */
export default function AgendaForm({ open, agenda, defaults = {}, today, onClose, locationSuggestions = [], titleSuggestions = [], subtitle }) {
    const isEdit = !!agenda;
    const form = useForm({ entries: [newEntry({ agenda, date: defaults.date ?? today, start_time: defaults.start_time, end_time: defaults.end_time })] });
    const entries = form.data.entries;

    const locations = useMemo(() => {
        const seen = new Set();
        return [...locationSuggestions, ...DEFAULT_LOCATIONS].filter((l) => {
            const k = l.location.toLowerCase();
            if (k === '-' || seen.has(k)) return false;
            seen.add(k);
            return true;
        }).slice(0, 8);
    }, [locationSuggestions]);

    const patch = (i, p) => form.setData('entries', entries.map((e, j) => (j === i ? { ...e, ...(typeof p === 'function' ? p(e) : p) } : e)));
    const add = () => {
        const last = entries[entries.length - 1];
        form.setData('entries', [...entries, newEntry({ date: last?.start_date ?? today })]);
    };
    const removeEntry = (i) => form.setData('entries', entries.filter((_, j) => j !== i));

    // Galat dari server: "title" (ubah) atau "agendas.1.title" (tambah beberapa).
    const errorsFor = (i) => (field) => (isEdit ? form.errors[field] : form.errors[`agendas.${i}.${field}`]);

    const submit = (e) => {
        e?.preventDefault();
        if (agenda?.meeting_uid) return; // rapat TU Sesmenko tidak dapat diubah
        const opts = { preserveScroll: true, preserveState: true, onSuccess: () => onClose() };
        if (isEdit) {
            form.transform((data) => payload(data.entries[0]));
            form.put(`/input/agenda/${agenda.id}`, opts);
        } else {
            form.transform((data) => ({ agendas: data.entries.map(payload) }));
            form.post('/input/agenda/batch', opts);
        }
    };

    const remove = async () => {
        const fromSesmenko = !!agenda.meeting_uid;
        const ok = await confirmDialog({
            title: fromSesmenko ? 'Hapus rapat dari TU Sesmenko?' : 'Hapus agenda ini?',
            message: fromSesmenko
                ? 'Rapat ini dijadwalkan oleh TU Sesmenko. Jika dihapus, pimpinan Anda tidak lagi tercatat ikut rapat ini. Mohon koordinasikan dulu dengan TU Sesmenko.'
                : 'Agenda yang telah dihapus tidak dapat dikembalikan.',
            icon: fromSesmenko ? 'alert' : undefined,
            detail: (
                <>
                    <b className="block font-semibold text-slate-900">{agenda.status === 'cuti' ? 'Cuti' : agenda.title}</b>
                    <span className="text-[12px] text-slate-500">{fmtPicked(agenda.start_date)}{agenda.start_time && ` · ${agenda.start_time.replace(':', '.')} WIB`}</span>
                    {fromSesmenko && <span className="mt-1.5 block text-[12px] font-semibold text-amber-700">Dibuat oleh TU Sesmenko</span>}
                </>
            ),
            confirmText: 'Ya, hapus',
        });
        if (!ok) return;
        router.delete(`/input/agenda/${agenda.id}`, { preserveScroll: true, preserveState: true, onSuccess: () => onClose() });
    };

    const n = entries.length;
    // Rapat dari TU Sesmenko: unit hanya boleh melihat & menghapus, tidak mengubah.
    const locked = !!agenda?.meeting_uid;
    const footer = (
        <div className="flex items-center gap-2">
            {isEdit && (
                <button type="button" onClick={remove}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-[13px] font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50">
                    <Icon name="trash" className="h-4 w-4" />Hapus
                </button>
            )}
            <span className="flex-1" />
            <Button variant="ghost" size="sm" onClick={onClose}>{locked ? 'Tutup' : 'Batal'}</Button>
            {!locked && (
                <Button size="sm" onClick={submit} disabled={form.processing} className="min-w-[120px]">
                    {form.processing ? 'Menyimpan…' : isEdit ? 'Simpan perubahan' : n > 1 ? `Simpan ${n} agenda` : 'Simpan agenda'}
                </Button>
            )}
        </div>
    );

    return (
        <Modal open={open} onClose={onClose} wide footer={footer}
            title={locked ? 'Rapat dari TU Sesmenko' : isEdit ? 'Ubah agenda' : n > 1 ? `Tambah ${n} agenda` : 'Tambah agenda'}
            subtitle={subtitle}
            icon={<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name={locked ? "users" : isEdit ? "edit" : "plus"} className="h-[18px] w-[18px]" /></span>}>
            <form onSubmit={submit} className="space-y-4">
                {agenda?.meeting_uid && (
                    <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] leading-snug text-amber-800">
                        <Icon name="alert" className="mt-px h-4 w-4 shrink-0" />
                        <span><b>Rapat ini dibuat oleh TU Sesmenko</b> sehingga tidak dapat diubah, hanya dapat dihapus. Sebelum menghapus, mohon koordinasikan dulu dengan TU Sesmenko.</span>
                    </p>
                )}
                {locked && (
                    <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-[13px]">
                        {[
                            ['Kegiatan', agenda.title],
                            ['Posisi', STATUS[agenda.status]?.label ?? agenda.status],
                            ['Lokasi', agenda.location],
                            ['Tanggal', fmtPicked(agenda.start_date)],
                            ['Jam', agenda.start_time ? `${agenda.start_time.replace(':', '.')}${agenda.end_time ? `–${agenda.end_time.replace(':', '.')}` : ''} WIB` : 'Seharian'],
                        ].map(([k, v]) => (
                            <div key={k} className="flex gap-3 px-3.5 py-2.5">
                                <dt className="w-20 shrink-0 text-slate-400">{k}</dt>
                                <dd className="min-w-0 flex-1 font-medium text-slate-800">{v}</dd>
                            </div>
                        ))}
                    </dl>
                )}
                {!locked && entries.map((entry, i) => (
                    n > 1 ? (
                        <div key={entry.key} className="rounded-2xl border border-slate-200 bg-white">
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
                                <p className="flex items-center gap-2 text-[13px] font-semibold text-slate-800">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">{i + 1}</span>
                                    {entry.status === 'cuti' ? 'Cuti' : entry.title || `Agenda ${i + 1}`}
                                </p>
                                <button type="button" onClick={() => removeEntry(i)}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600">
                                    <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.4} />Hapus baris
                                </button>
                            </div>
                            <div className="p-4">
                                <EntryFields entry={entry} onChange={(p) => patch(i, p)} error={errorsFor(i)} today={today}
                                    locations={locations} titleSuggestions={titleSuggestions} autoFocus={i === n - 1} listId={`title-suggestions-${entry.key}`} />
                            </div>
                        </div>
                    ) : (
                        <EntryFields key={entry.key} entry={entry} onChange={(p) => patch(i, p)} error={errorsFor(i)} today={today}
                            locations={locations} titleSuggestions={titleSuggestions} autoFocus={!isEdit} listId={`title-suggestions-${entry.key}`} />
                    )
                ))}

                {!isEdit && (n < MAX_ENTRIES ? (
                    <button type="button" onClick={add}
                        className="flex w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-2xl border-2 border-dashed border-slate-200 bg-white px-4 py-3 text-[13px] font-semibold text-slate-600 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700">
                        <span className="inline-flex items-center gap-2 whitespace-nowrap"><Icon name="plus" className="h-4 w-4" strokeWidth={2.4} />Tambah agenda lain</span>
                        <span className="whitespace-nowrap font-normal text-slate-400">· simpan sekaligus, maks. {MAX_ENTRIES}</span>
                    </button>
                ) : (
                    <p className="text-center text-[12px] text-slate-400">Maksimal {MAX_ENTRIES} agenda sekali simpan.</p>
                ))}
                {form.errors.agendas && <p className="text-[12.5px] text-red-600">{form.errors.agendas}</p>}
                <button type="submit" className="hidden" />
            </form>
        </Modal>
    );
}

/** Isian satu agenda: posisi, kegiatan & lokasi, tanggal & jam. */
function EntryFields({ entry: d, onChange, error, today, locations, titleSuggestions, autoFocus, listId }) {
    const isCuti = d.status === 'cuti';
    const dateChips = [today, addDays(today, 1), addDays(today, 2)];

    const setStartDate = (v) => onChange((p) => ({ start_date: v, end_date: !p.multiDay || p.end_date < v ? v : p.end_date }));
    // "Di kantor" → lokasi otomatis Kantor (terkunci). Pindah dari kantor ke posisi lain → lokasi dikosongkan agar diisi ulang.
    const setStatus = (s) => {
        const loc = s === 'kantor' ? { location: 'Kantor' } : d.status === 'kantor' && d.location === 'Kantor' ? { location: '' } : {};
        // "Lebih dari 1 hari" tidak dinyalakan otomatis: tetap mengikuti toggle yang diklik TU.
        onChange(s === 'dinas_luar' || s === 'cuti' ? { status: s, allDay: true, ...loc } : { status: s, ...loc });
    };
    const isKantor = d.status === 'kantor';
    const toggleAllDay = () => onChange((p) => (p.allDay && !p.start_time
        ? { allDay: false, start_time: '09:00', end_time: '10:00' }
        : { allDay: !p.allDay }));
    const setDuration = (mins) => onChange((p) => ({ end_time: toHm(Math.min(toMin(p.start_time || '09:00') + mins, 23 * 60 + 59)) }));
    const currentDuration = d.start_time && d.end_time ? toMin(d.end_time) - toMin(d.start_time) : null;

    return (
        <div className="space-y-5">
            {/* 1. Posisi pimpinan */}
            <Section label={<>Posisi pimpinan<Req />{!d.status && <span className="ml-1 font-normal text-slate-400">— wajib dipilih</span>}</>} error={error('status')}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {STATUS_ORDER.map((s) => {
                        const on = d.status === s;
                        return (
                            <button key={s} type="button" onClick={() => setStatus(s)}
                                className={cx('flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition',
                                    on ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:border-slate-300')}>
                                <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', on ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>
                                    <Icon name={STATUS[s].icon} className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                    <span className={cx('block text-[13px] font-semibold', on ? 'text-brand-800' : 'text-slate-800')}>{STATUS[s].label}</span>
                                    <span className="block truncate text-[11px] text-slate-500">{STATUS[s].hint}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Section>

            {/* 2. Kegiatan & lokasi: baru muncul setelah posisi dipilih (tidak perlu untuk cuti) */}
            {!d.status && (
                <p className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3.5 py-3 text-[12.5px] text-slate-500">
                    <Icon name="alert" className="h-4 w-4 shrink-0 text-amber-500" />
                    Pilih posisi pimpinan dulu, baru isi kegiatan dan lokasi.
                </p>
            )}
            {d.status && !isCuti && (
                <>
                    <Section label={<>Kegiatan<Req /></>} error={error('title')}>
                        <input list={listId} autoFocus={autoFocus} placeholder="Contoh: Rapat koordinasi anggaran" className={inputCls}
                            value={d.title} onChange={(e) => onChange({ title: e.target.value })} />
                        <datalist id={listId}>{titleSuggestions.filter((t) => t !== 'Cuti').map((t) => <option key={t} value={t} />)}</datalist>
                    </Section>

                    <Section label={<>Lokasi<Req /></>} error={error('location')}>
                        <div className="relative">
                            <Icon name="pin" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            {isKantor ? (
                                <input value="Kantor" readOnly disabled title="Posisi Di kantor, lokasi otomatis Kantor" className={cx(inputCls, 'cursor-not-allowed bg-slate-100 pl-9 text-slate-600')} />
                            ) : (
                                <input placeholder="Ketik lokasi atau pilih dari daftar di bawah" value={d.location} onChange={(e) => onChange({ location: e.target.value })} className={cx(inputCls, 'pl-9')} />
                            )}
                        </div>
                        {isKantor && <p className="mt-1.5 text-[11.5px] text-slate-400">Posisi Di kantor, lokasi otomatis Kantor.</p>}
                        {!isKantor && locations.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {locations.map((l) => (
                                    <button key={l.location} type="button" onClick={() => onChange({ location: l.location })}
                                        className={cx('rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition',
                                            d.location === l.location ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:text-brand-700')}>
                                        {l.location}
                                    </button>
                                ))}
                            </div>
                        )}
                    </Section>
                </>
            )}

            {/* 3. Waktu */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-[12.5px] font-semibold text-slate-700">Tanggal<Req /></p>
                    <Toggle on={d.multiDay} onClick={() => onChange((p) => ({ multiDay: !p.multiDay }))} label="Lebih dari 1 hari" />
                </div>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {dateChips.map((dt) => (
                        <button key={dt} type="button" onClick={() => setStartDate(dt)}
                            className={cx('rounded-lg border px-2.5 py-1 text-[12px] font-medium transition',
                                d.start_date === dt ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200')}>
                            {relativeDay(dt, today)}
                        </button>
                    ))}
                </div>
                <div className={cx('grid gap-2', d.multiDay ? 'sm:grid-cols-2' : 'grid-cols-1')}>
                    <DatePicker label={d.multiDay ? 'Mulai' : 'Tanggal'} value={d.start_date} onChange={setStartDate} />
                    {d.multiDay && <DatePicker label="Sampai" value={d.end_date} min={d.start_date} onChange={(v) => onChange({ end_date: v })} />}
                </div>
                {(error('start_date') || error('end_date')) && <p className="mt-1.5 text-[12.5px] text-red-600">{error('start_date') || error('end_date')}</p>}

                {!isCuti && (
                    <>
                        <div className="my-4 border-t border-dashed border-slate-200" />
                        <div className="mb-2.5 flex items-center justify-between">
                            <p className="text-[12.5px] font-semibold text-slate-700">Jam <span className="font-normal text-slate-400">(WIB)</span></p>
                            <Toggle on={d.allDay} onClick={toggleAllDay} label="Seharian" />
                        </div>
                        {d.allDay ? (
                            <p className="text-[12.5px] text-slate-500">Tanpa jam, agenda berlaku sepanjang hari.</p>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-2">
                                    <TimePicker label="Mulai" value={d.start_time} onChange={(v) => onChange({ start_time: v })} />
                                    <TimePicker label="Selesai" value={d.end_time} onChange={(v) => onChange({ end_time: v })} />
                                </div>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] text-slate-400">Pilihan durasi:</span>
                                    {DURATIONS.map(([m, l]) => (
                                        <button key={m} type="button" onClick={() => setDuration(m)}
                                            className={cx('rounded-md border px-2 py-0.5 text-[11px] font-medium transition',
                                                currentDuration === m ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-500 hover:border-brand-200')}>
                                            {l}
                                        </button>
                                    ))}
                                </div>
                                {!d.end_time && <p className="mt-1.5 text-[11px] text-slate-500">Jam selesai boleh dikosongkan; durasi dianggap 2 jam.</p>}
                                {error('end_time') && <p className="mt-1.5 text-[12.5px] text-red-600">{error('end_time')}</p>}
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

function Section({ label, error, children }) {
    return (
        <div>
            <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">{label}</p>
            {children}
            {error && <p className="mt-1.5 text-[12.5px] text-red-600">{error}</p>}
        </div>
    );
}

function Toggle({ on, onClick, label }) {
    return (
        <button type="button" onClick={onClick} className="inline-flex items-center gap-2 text-[12px] font-medium text-slate-600">
            {label}
            <span className={cx('relative h-[18px] w-8 rounded-full transition', on ? 'bg-brand-600' : 'bg-slate-300')}>
                <span className={cx('absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all', on ? 'left-[16px]' : 'left-0.5')} />
            </span>
        </button>
    );
}
