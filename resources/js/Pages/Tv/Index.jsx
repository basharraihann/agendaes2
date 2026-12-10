import { Head, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import { STATUS, agendasOn, isOfficeDay, sayStatus, statusAt, timeLabel } from '../../lib/agenda';
import { addDays, fmtClock, fmtDate, minToHm, nowWib } from '../../lib/time';
import { unitMeta } from '../../lib/units';

const POLL = { only: ['agendas', 'units', 'generatedAt'] };
const ROTATE_MS = 20000;
const SCREENS = [['sekarang', 'Posisi pimpinan saat ini'], ['jadwal', 'Jadwal hari ini'], ['besok', 'Jadwal besok']];

/**
 * Mode layar TV / kiosk: tampilan layar penuh untuk TV di ruang pimpinan atau lobi.
 * Jam berdetak tiap detik, data diperbarui tiap 30 detik, layar berganti tiap 20 detik.
 */
export default function Tv({ units, agendas, generatedAt }) {
    usePoll(30000, POLL);

    const [clock, setClock] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setClock(new Date()), 1000);
        return () => clearInterval(t);
    }, []);
    const now = nowWib(clock);

    // Halaman TV dibiarkan menyala berhari-hari: muat ulang penuh tiap ganti hari.
    useEffect(() => {
        const startDay = nowWib().date;
        const t = setInterval(() => { if (nowWib().date !== startDay) window.location.reload(); }, 60000);
        return () => clearInterval(t);
    }, []);

    const [screen, setScreen] = useState(0);
    const [paused, setPaused] = useState(false);
    useEffect(() => {
        if (paused) return undefined;
        const t = setInterval(() => setScreen((s) => (s + 1) % SCREENS.length), ROTATE_MS);
        return () => clearInterval(t);
    }, [paused]);

    // Kursor & tombol disembunyikan bila mouse diam 3 detik.
    const [idle, setIdle] = useState(false);
    useEffect(() => {
        let t;
        const wake = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 3000); };
        wake();
        window.addEventListener('mousemove', wake);
        window.addEventListener('touchstart', wake, { passive: true });
        return () => { window.removeEventListener('mousemove', wake); window.removeEventListener('touchstart', wake); clearTimeout(t); };
    }, []);

    const [full, setFull] = useState(false);
    useEffect(() => {
        const on = () => setFull(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', on);
        return () => document.removeEventListener('fullscreenchange', on);
    }, []);
    const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

    const rows = useMemo(() => units.map((u) => {
        const list = u.official ? agendasOn(agendas, u.official.id, now.date) : [];
        return { unit: u, list, st: statusAt(list, now.minutes) };
    }), [units, agendas, now.date, now.minutes]);
    const inOffice = rows.filter((r) => r.st.code === 'kantor').length;
    const stale = clock.getTime() - new Date(generatedAt).getTime() > 3 * 60 * 1000;
    const [key] = SCREENS[screen];

    return (
        <div className={cx('tv relative flex min-h-screen flex-col bg-canvas text-slate-900 lg:h-screen lg:overflow-hidden', idle && 'cursor-none')}>
            <Head title="Mode layar TV" />

            {/* Kepala: putih bersih, garis biru di atas */}
            <header className="relative border-b border-slate-200/80 bg-white">
                <span className="absolute inset-x-0 top-0 h-[calc(var(--tvh)*0.6)] bg-brand-gradient" />
                <div className="flex flex-wrap items-center gap-x-[calc(var(--tvw)*2)] gap-y-2 px-[calc(var(--tvw)*3)] pb-[calc(var(--tvh)*2)] pt-[calc(var(--tvh)*2.6)]">
                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-[calc(var(--tvh)*6.5)] w-auto shrink-0" />
                    <span className="hidden h-[calc(var(--tvh)*6)] w-px bg-slate-200 lg:block" />
                    <div className="order-last min-w-0 basis-full lg:order-none lg:basis-0 lg:flex-1">
                        <h1 className="text-[calc(var(--tvh)*3.4)] font-bold leading-tight text-slate-900">Agenda Kepala Biro & Inspektur</h1>
                        <p className="mt-[calc(var(--tvh)*0.4)] text-[calc(var(--tvh)*1.9)] text-slate-500">
                            <b className="font-semibold text-brand-700">{inOffice} dari {rows.length}</b> Eselon 2 berada di kantor
                        </p>
                    </div>
                    <div className="ml-auto text-right">
                        <p className="text-[calc(var(--tvh)*7)] font-bold leading-none text-brand-800 tabular">
                            {minToHm(now.minutes)}<span className="text-[calc(var(--tvh)*3.4)] text-brand-400">:{String(clock.getSeconds()).padStart(2, '0')}</span>
                            <span className="ml-[calc(var(--tvw)*0.8)] text-[calc(var(--tvh)*2.2)] font-semibold text-slate-400">WIB</span>
                        </p>
                        <p className="mt-[calc(var(--tvh)*0.6)] text-[calc(var(--tvh)*2)] font-medium text-slate-500">{fmtDate(now.date)}</p>
                    </div>
                </div>
            </header>

            {/* Penanda layar */}
            <div className="flex flex-wrap items-center gap-[calc(var(--tvw)*1)] px-[calc(var(--tvw)*3)] py-[calc(var(--tvh)*1.8)]">
                <div className="inline-flex rounded-[calc(var(--tvh)*1.4)] border border-slate-200 bg-white p-[calc(var(--tvh)*0.5)] shadow-sm">
                    {SCREENS.map(([k, label], i) => (
                        <button key={k} type="button" onClick={() => setScreen(i)}
                            className={cx('rounded-[calc(var(--tvh)*1)] px-[calc(var(--tvw)*1.2)] py-[calc(var(--tvh)*0.7)] text-[calc(var(--tvh)*1.7)] font-semibold transition', i === screen ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                            {label}
                        </button>
                    ))}
                </div>
                <span className="h-[calc(var(--tvh)*0.5)] min-w-[60px] flex-1 overflow-hidden rounded-full bg-slate-200/70">
                    {!paused && <span key={screen} className="block h-full rounded-full bg-brand-500" style={{ animation: `tv-progress ${ROTATE_MS}ms linear` }} />}
                </span>
            </div>

            <main className="flex-1 px-[calc(var(--tvw)*3)] pb-[calc(var(--tvh)*2)]">
                {key === 'sekarang' && <NowGrid rows={rows} now={now} />}
                {key === 'jadwal' && <Schedule units={units} agendas={agendas} date={now.date} nowMin={now.minutes} />}
                {key === 'besok' && <Schedule units={units} agendas={agendas} date={addDays(now.date, 1)} nowMin={-1} />}
            </main>

            {/* Kaki */}
            <footer className="flex flex-wrap items-center gap-x-[calc(var(--tvw)*1.5)] gap-y-1.5 border-t border-slate-200/80 bg-white px-[calc(var(--tvw)*3)] py-[calc(var(--tvh)*1.4)] text-[calc(var(--tvh)*1.6)] text-slate-500">
                {['kantor', 'rapat_luar', 'dinas_luar', 'cuti', 'kosong'].map((k) => (
                    <span key={k} className="inline-flex items-center gap-[calc(var(--tvw)*0.5)]"><span className={cx('h-[calc(var(--tvh)*1.2)] w-[calc(var(--tvh)*1.2)] rounded-full', STATUS[k].dot)} />{STATUS[k].label}</span>
                ))}
                <span className="flex-1" />
                <span className={stale ? 'font-semibold text-red-600' : ''}>
                    {stale ? `Koneksi terputus · data terakhir ${fmtClock(generatedAt)} WIB` : `Diperbarui otomatis · ${fmtClock(generatedAt)} WIB`}
                </span>
                <div className={cx('flex gap-[calc(var(--tvw)*0.5)] transition-opacity', idle ? 'opacity-0' : 'opacity-100')}>
                    <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-lg border border-slate-200 bg-white px-[calc(var(--tvw)*0.8)] py-[calc(var(--tvh)*0.5)] font-semibold text-slate-700 hover:bg-slate-50">
                        {paused ? 'Putar otomatis' : 'Jeda'}
                    </button>
                    <button type="button" onClick={toggleFull} className="inline-flex items-center gap-[calc(var(--tvw)*0.4)] rounded-lg bg-brand-600 px-[calc(var(--tvw)*0.8)] py-[calc(var(--tvh)*0.5)] font-semibold text-white hover:bg-brand-700">
                        <Icon name={full ? 'minimize' : 'maximize'} className="h-[calc(var(--tvh)*1.8)] w-[calc(var(--tvh)*1.8)]" />{full ? 'Keluar layar penuh' : 'Layar penuh'}
                    </button>
                </div>
            </footer>
            <style>{'@keyframes tv-progress { from { width: 0 } to { width: 100% } }'}</style>
        </div>
    );
}

/** Layar 1: kartu besar per pimpinan. */
function NowGrid({ rows, now }) {
    const cols = rows.length <= 4 ? 2 : 3;
    return (
        <div className="grid grid-cols-1 gap-[calc(var(--tvh)*1.6)] sm:grid-cols-2 lg:h-full lg:auto-rows-fr lg:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]" style={{ '--cols': cols }}>
            {rows.map(({ unit, list, st }) => {
                const S = STATUS[st.code];
                const empty = st.code === 'kosong';
                const cur = st.current && !st.current.slot.allDay ? st.current.slot : null;
                const progress = cur ? Math.min(100, Math.max(3, ((now.minutes - cur.start) / Math.max(1, cur.end - cur.start)) * 100)) : null;
                const next = list.find((a) => !a.slot.allDay && a.slot.start > now.minutes && !isOfficeDay(a));
                return (
                    <div key={unit.id} className="relative flex min-h-[150px] flex-col overflow-hidden rounded-[calc(var(--tvh)*2)] border border-slate-200/80 bg-white p-[calc(var(--tvh)*2.2)] shadow-[0_1px_2px_rgba(15,23,42,.04),0_12px_28px_-18px_rgba(30,64,175,.25)]">
                        <span className={cx('absolute inset-y-0 left-0 w-[calc(var(--tvh)*0.6)]', S.bar)} />
                        <div className="flex items-center gap-[calc(var(--tvw)*1)]">
                            <span className="flex h-[calc(var(--tvh)*5)] w-[calc(var(--tvh)*5)] shrink-0 items-center justify-center rounded-[calc(var(--tvh)*1.2)] bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
                                <Icon name={unitMeta(unit).icon} className="h-[calc(var(--tvh)*2.6)] w-[calc(var(--tvh)*2.6)]" strokeWidth={1.7} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[calc(var(--tvh)*2.4)] font-bold leading-tight text-brand-800">{unit.official?.name ?? unit.name}</p>
                                <p className="truncate text-[calc(var(--tvh)*1.6)] text-slate-500">{unit.leader_title} · {unit.name}</p>
                            </div>
                        </div>
                        <div className="mt-[calc(var(--tvh)*1.8)] flex items-center gap-[calc(var(--tvw)*0.6)]">
                            <span className={cx('inline-flex items-center gap-[calc(var(--tvw)*0.5)] rounded-full border px-[calc(var(--tvw)*1)] py-[calc(var(--tvh)*0.5)] text-[calc(var(--tvh)*1.8)] font-bold', S.chip)}>
                                <span className="relative flex h-[calc(var(--tvh)*1.2)] w-[calc(var(--tvh)*1.2)]">
                                    {!empty && <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', S.dot)} />}
                                    <span className={cx('relative inline-flex h-[calc(var(--tvh)*1.2)] w-[calc(var(--tvh)*1.2)] rounded-full', S.dot)} />
                                </span>
                                {S.label}
                            </span>
                            {cur && <span className="text-[calc(var(--tvh)*1.7)] text-slate-500">s.d. <b className="font-semibold text-slate-800 tabular">{minToHm(cur.end)}</b></span>}
                        </div>
                        <p className={cx('mt-[calc(var(--tvh)*1)] line-clamp-2 text-[calc(var(--tvh)*2.3)] font-semibold leading-snug', empty ? 'text-slate-500' : 'text-slate-900')}>{sayStatus(st)}</p>
                        {progress !== null && (
                            <div className="mt-[calc(var(--tvh)*1)] h-[calc(var(--tvh)*0.6)] overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                        <div className="mt-auto border-t border-slate-100 pt-[calc(var(--tvh)*1.2)] text-[calc(var(--tvh)*1.7)] text-slate-500">
                            {next
                                ? <p className="truncate"><Icon name="clock" className="mr-[calc(var(--tvw)*0.4)] inline h-[calc(var(--tvh)*1.8)] w-[calc(var(--tvh)*1.8)] align-[calc(var(--tvh)*-0.3)] text-brand-500" />Berikutnya <b className="font-semibold text-slate-800 tabular">{minToHm(next.slot.start)}</b> · {next.title} · {next.location}</p>
                                : <p className="text-slate-400">{empty ? 'Agenda hari ini belum diisi' : 'Tidak ada agenda berikutnya hari ini'}</p>}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/** Layar 2 & 3: semua agenda pada satu tanggal, diurutkan per jam. */
function Schedule({ units, agendas, date, nowMin }) {
    const items = useMemo(() => units
        .flatMap((u) => (u.official ? agendasOn(agendas, u.official.id, date).filter((a) => !isOfficeDay(a)).map((a) => ({ ...a, unit: u })) : []))
        .sort((a, b) => (a.slot.allDay ? -1 : a.slot.start) - (b.slot.allDay ? -1 : b.slot.start)), [units, agendas, date]);
    const office = units.filter((u) => u.official && agendasOn(agendas, u.official.id, date).some(isOfficeDay)).map((u) => u.name);

    return (
        <div className="flex flex-col lg:h-full">
            <p className="mb-[calc(var(--tvh)*1.2)] text-[calc(var(--tvh)*2)] font-semibold text-slate-600">{fmtDate(date)}</p>
            {items.length === 0 ? (
                <div className="flex min-h-[200px] flex-1 items-center justify-center rounded-[calc(var(--tvh)*2)] border-2 px-4 text-center border-dashed border-slate-200 bg-white text-[calc(var(--tvh)*2.4)] text-slate-400">
                    Belum ada agenda di luar kantor pada hari ini.
                </div>
            ) : (
                <ol className="grid flex-1 grid-cols-1 content-start gap-[calc(var(--tvh)*1.2)] lg:min-h-0 lg:overflow-hidden lg:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]" style={{ '--cols': items.length > 6 ? 2 : 1 }}>
                    {items.slice(0, 14).map((a) => {
                        const live = nowMin >= 0 && !a.slot.allDay && a.slot.start <= nowMin && nowMin < a.slot.end;
                        const done = nowMin >= 0 && !a.slot.allDay && a.slot.end <= nowMin;
                        const S = STATUS[a.status];
                        return (
                            <li key={a.id} className={cx('flex items-center gap-[calc(var(--tvw)*1.2)] rounded-[calc(var(--tvh)*1.6)] border bg-white px-[calc(var(--tvw)*1.4)] py-[calc(var(--tvh)*1.2)] shadow-sm', live ? 'border-brand-300 ring-2 ring-brand-100' : 'border-slate-200/80', done && 'opacity-50')}>
                                <span className={cx('w-[88px] shrink-0 lg:w-[calc(var(--tvw)*9)] text-[calc(var(--tvh)*2.2)] font-bold tabular', live ? 'text-brand-700' : 'text-slate-800')}>{a.slot.allDay ? 'Seharian' : timeLabel(a, date)}</span>
                                <span className={cx('h-[calc(var(--tvh)*4.5)] w-[calc(var(--tvh)*0.5)] shrink-0 rounded-full', S.bar)} />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[calc(var(--tvh)*2.2)] font-semibold text-slate-900">{a.status === 'cuti' ? 'Cuti' : a.title}</p>
                                    <p className="truncate text-[calc(var(--tvh)*1.7)] text-slate-500">{a.unit.official?.name} · {a.unit.name}{a.status !== 'cuti' && ` · ${a.location}`}</p>
                                </div>
                                {live
                                    ? <span className="shrink-0 rounded-full bg-brand-600 px-[calc(var(--tvw)*0.8)] py-[calc(var(--tvh)*0.3)] text-[calc(var(--tvh)*1.5)] font-bold text-white">Berlangsung</span>
                                    : <span className={cx('shrink-0 rounded-full border px-[calc(var(--tvw)*0.8)] py-[calc(var(--tvh)*0.3)] text-[calc(var(--tvh)*1.5)] font-semibold', S.chip)}>{S.label}</span>}
                            </li>
                        );
                    })}
                </ol>
            )}
            {office.length > 0 && <p className="mt-[calc(var(--tvh)*1.2)] text-[calc(var(--tvh)*1.7)] text-slate-500">Di kantor seharian: <b className="font-semibold text-slate-800">{office.join(', ')}</b></p>}
        </div>
    );
}

Tv.layout = (page) => page;
