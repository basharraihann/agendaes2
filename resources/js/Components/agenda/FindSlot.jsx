import { useMemo, useState } from 'react';
import { agendasOn, findMeetingSlots } from '../../lib/agenda';
import { addDays, minToHm, relativeDay, toMin } from '../../lib/time';
import { UnitIcon, cx } from '../ui';
import { DatePicker, TimePicker } from '../pickers';
import Icon from '../Icon';
import ScheduleMeeting from './ScheduleMeeting';

const DURATIONS = [[30, '30 mnt'], [60, '1 jam'], [90, '1,5 jam'], [120, '2 jam']];

/** Cari jam ketika semua pejabat terpilih ada di kantor dan tidak sedang berkegiatan (hari kerja, 7 hari ke depan). */
export default function FindSlot({ units, agendas, today, now, canSchedule = false, maxDays = 60 }) {
    const [scheduling, setScheduling] = useState(null); // { win: [mulai, akhir], units } yang dipilih untuk dijadwalkan
    const withOfficial = units.filter((u) => u.official);
    const [date, setDate] = useState(today);
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    const [picked, setPicked] = useState(() => new Set(withOfficial.map((u) => u.id)));
    const [duration, setDuration] = useState(60);
    const [start, setStart] = useState('08:00');
    const [end, setEnd] = useState('16:00');
    const [travel, setTravel] = useState(true);

    const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
    const allOn = picked.size === withOfficial.length;

    const tooLate = date === now.date && now.minutes + duration > toMin(end);
    const result = useMemo(() => {
        const people = withOfficial.filter((u) => picked.has(u.id)).map((u) => ({ id: u.id, name: u.name, list: agendasOn(agendas, u.official.id, date) }));
        if (!people.length) return null;
        let from = toMin(start);
        if (date === now.date) from = Math.max(from, now.minutes);
        return findMeetingSlots(people, { from, to: toMin(end), duration, travel: travel ? 30 : 0 });
    }, [withOfficial, picked, agendas, date, start, end, duration, travel, now]);

    return (
        <div>
            <div className="mb-4 flex items-start gap-3 sm:mb-5">
                <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 sm:flex"><Icon name="search" className="h-[18px] w-[18px]" /></span>
                <div>
                    <h2 className="text-[15px] font-semibold text-gray-900 sm:text-base">{canSchedule ? 'Cari waktu & jadwalkan rapat' : 'Cari waktu pertemuan'}</h2>
                    <p className="text-[12.5px] leading-relaxed text-gray-500 sm:text-sm">
                        Pilih tanggal dan Eselon 2 yang akan hadir untuk melihat jam yang tersedia bagi semua.
                        {canSchedule && ' Klik "Jadwalkan" pada jam yang cocok untuk langsung memasukkan rapat ke agenda semua peserta.'}
                    </p>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
                {/* Pilihan */}
                <div className="space-y-5">
                    <Group label="Tanggal">
                        <div className="max-w-xs">
                            <DatePicker value={date} min={today} max={addDays(today, maxDays)} onChange={setDate} />
                        </div>
                        {weekend && <p className="mt-1.5 text-[11px] text-accent-700">Tanggal ini hari libur. Mohon pastikan ketersediaan Eselon 2.</p>}
                    </Group>

                    <Group label="Peserta" action={
                        <button type="button" onClick={() => setPicked(allOn ? new Set() : new Set(withOfficial.map((u) => u.id)))} className="text-xs font-semibold text-brand-600 hover:underline">
                            {allOn ? 'Kosongkan' : 'Pilih semua'}
                        </button>
                    }>
                        <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-3">
                            {withOfficial.map((u) => {
                                const on = picked.has(u.id);
                                return (
                                    <button key={u.id} type="button" onClick={() => toggle(u.id)}
                                        className={cx('flex items-center gap-2 rounded-xl border px-2 py-2 text-left transition sm:gap-2.5 sm:px-2.5',
                                            on ? 'border-brand-200 bg-brand-50/50' : 'border-gray-200 bg-white opacity-60 hover:opacity-100')}>
                                        <span className="hidden sm:contents"><UnitIcon unit={u} size="sm" /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-semibold text-gray-800">{u.name}</span>
                                            <span className="block truncate text-[11px] text-gray-500">{u.official.name}</span>
                                        </span>
                                        <span className={cx('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition',
                                            on ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-300 bg-white')}>
                                            {on && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </Group>

                    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
                        <Group label="Durasi">
                            <div className="inline-flex rounded-lg bg-slate-100 p-1">
                                {DURATIONS.map(([m, l]) => (
                                    <button key={m} type="button" onClick={() => setDuration(m)}
                                        className={cx('rounded-md px-3 py-1 text-xs font-semibold transition', duration === m ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                                        {l}
                                    </button>
                                ))}
                            </div>
                        </Group>
                        <Group label="Jam kerja">
                            <div className="flex items-center gap-1.5 text-sm text-gray-400">
                                <div className="w-[128px]"><TimePicker value={start} onChange={setStart} /></div>
                                –
                                <div className="w-[128px]"><TimePicker value={end} onChange={setEnd} /></div>
                            </div>
                        </Group>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-gray-600">
                        <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={travel} onChange={(e) => setTravel(e.target.checked)} />
                        Beri jeda 30 menit untuk perjalanan dari rapat luar
                    </label>
                </div>

                {/* Hasil */}
                <div className="flex flex-col rounded-2xl border border-gray-100 bg-slate-50/70 p-4">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Jam yang tersedia</p>
                    {tooLate ? (
                        <Empty text={`Sisa jam kerja hari ini kurang dari ${duration} menit. Silakan pilih hari lain.`} />
                    ) : !result ? (
                        <Empty text="Pilih minimal satu Eselon 2." />
                    ) : result.windows.length > 0 ? (
                        <>
                            <ul className="space-y-2">
                                {result.windows.map(([s, e]) => (
                                    <li key={s} className="flex items-center gap-3 rounded-xl border border-brand-100 bg-white px-3 py-2.5">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon name="clock" className="h-4 w-4" /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[15px] font-bold text-gray-900 tabular">{minToHm(s)} – {minToHm(e)}</span>
                                            <span className="block text-[11px] text-gray-500">Semua {picked.size} orang bisa</span>
                                        </span>
                                        {canSchedule && (
                                            <button type="button" onClick={() => setScheduling({ win: [s, e], units: withOfficial.filter((u) => picked.has(u.id)) })}
                                                className="shrink-0 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-brand-700">
                                                Jadwalkan
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-3 text-[11px] leading-relaxed text-gray-400">Rapat {DURATIONS.find(([m]) => m === duration)?.[1]} dapat dimulai kapan saja dalam rentang ini, selama selesai sebelum batas akhirnya.</p>
                        </>
                    ) : (
                        <>
                            <p className="mb-2 text-[13px] font-medium text-gray-700">Belum ada jam yang sesuai untuk semua peserta. Pilihan terdekat{canSchedule && ' (rapat tetap bisa dijadwalkan untuk Eselon 2 yang bisa)'}:</p>
                            <ul className="space-y-2">
                                {result.best.map((b) => (
                                    <li key={b.start} className="rounded-xl border border-gray-200 bg-white px-3 py-2.5">
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-gray-900 tabular">{minToHm(b.start)} – {minToHm(b.end)}</span>
                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 tabular">{b.avail.length}/{b.avail.length + b.missing.length} bisa</span>
                                        </div>
                                        <Who ok names={b.avail} unknown={result.unknown} />
                                        <Who names={b.missing} />
                                        {canSchedule && b.avail.length > 0 && (
                                            <button type="button"
                                                onClick={() => setScheduling({ win: [b.start, b.end], units: withOfficial.filter((u) => picked.has(u.id) && b.avail.includes(u.name)), skipped: b.missing })}
                                                className="mt-2.5 w-full rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-brand-700">
                                                Jadwalkan untuk {b.avail.length} yang bisa
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {result.best.length === 0 && <Empty text="Seluruh jadwal pada hari ini sudah terisi." />}
                        </>
                    )}
                    {scheduling && (
                        <ScheduleMeeting open onClose={() => setScheduling(null)} date={date} window={scheduling.win} duration={duration}
                            units={scheduling.units} skipped={scheduling.skipped} />
                    )}
                    {result?.unknown.length > 0 && !tooLate && (
                        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-accent-50 px-2.5 py-2 text-[11px] leading-snug text-accent-700">
                            <Icon name="info" className="mt-px h-3.5 w-3.5 shrink-0" />
                            <span><b>{result.unknown.join(', ')}</b> belum mengisi agenda sehingga dianggap bisa (bertanda <b>?</b>). Mohon dikonfirmasi terlebih dahulu.</span>
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

function Group({ label, action, children }) {
    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
                {action}
            </div>
            {children}
        </div>
    );
}

/** Baris daftar peserta yang bisa (hijau) atau tidak bisa (merah). Yang belum mengisi agenda ditandai kuning. */
function Who({ ok = false, names, unknown = [] }) {
    if (!names.length) return null;
    return (
        <div className="mt-1.5 flex items-start gap-1.5">
            <span className={cx('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white', ok ? 'bg-emerald-500' : 'bg-red-500')}>
                <Icon name={ok ? 'check' : 'close'} className="h-2.5 w-2.5" strokeWidth={3.2} />
            </span>
            <div className="min-w-0 flex-1">
                <span className={cx('mr-1 text-[11px] font-semibold', ok ? 'text-emerald-700' : 'text-red-600')}>{ok ? 'Bisa' : 'Tidak bisa'}</span>
                <span className="inline-flex flex-wrap gap-1 align-middle">
                    {names.map((n) => {
                        const unsure = ok && unknown.includes(n);
                        return (
                            <span key={n} title={unsure ? 'Belum mengisi agenda, dianggap bisa' : undefined}
                                className={cx('rounded-md px-1.5 py-px text-[11px] font-medium',
                                    unsure ? 'bg-accent-50 text-accent-700 ring-1 ring-inset ring-accent-200' : ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}>
                                {n}{unsure && ' ?'}
                            </span>
                        );
                    })}
                </span>
            </div>
        </div>
    );
}

function Empty({ text }) {
    return <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white px-3 py-6 text-center text-xs text-gray-400">{text}</p>;
}
