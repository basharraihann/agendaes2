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
        return () => { window.removeEventListener('mousemove', wake); clearTimeout(t); };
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
        <div className={cx('relative flex h-screen flex-col overflow-hidden bg-canvas text-slate-900', idle && 'cursor-none')}>
            <Head title="Mode layar TV" />

            {/* Kepala: putih bersih, garis biru di atas */}
            <header className="relative border-b border-slate-200/80 bg-white">
                <span className="absolute inset-x-0 top-0 h-[0.6vh] bg-brand-gradient" />
                <div className="flex items-center gap-[2vw] px-[3vw] pb-[2vh] pt-[2.6vh]">
                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-[6.5vh] w-auto shrink-0" />
                    <span className="h-[6vh] w-px bg-slate-200" />
                    <div className="min-w-0 flex-1">
                        <h1 className="text-[3.4vh] font-bold leading-tight text-slate-900">Agenda Kepala Biro & Inspektur</h1>
                        <p className="mt-[0.4vh] text-[1.9vh] text-slate-500">
                            <b className="font-semibold text-brand-700">{inOffice} dari {rows.length}</b> pimpinan berada di kantor
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-[7vh] font-bold leading-none text-brand-800 tabular">
                            {minToHm(now.minutes)}<span className="text-[3.4vh] text-brand-400">:{String(clock.getSeconds()).padStart(2, '0')}</span>
                            <span className="ml-[0.8vw] text-[2.2vh] font-semibold text-slate-400">WIB</span>
                        </p>
                        <p className="mt-[0.6vh] text-[2vh] font-medium text-slate-500">{fmtDate(now.date)}</p>
                    </div>
                </div>
            </header>

            {/* Penanda layar */}
            <div className="flex items-center gap-[1vw] px-[3vw] py-[1.8vh]">
                <div className="inline-flex rounded-[1.4vh] border border-slate-200 bg-white p-[0.5vh] shadow-sm">
                    {SCREENS.map(([k, label], i) => (
                        <button key={k} type="button" onClick={() => setScreen(i)}
                            className={cx('rounded-[1vh] px-[1.2vw] py-[0.7vh] text-[1.7vh] font-semibold transition', i === screen ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                            {label}
                        </button>
                    ))}
                </div>
                <span className="h-[0.5vh] flex-1 overflow-hidden rounded-full bg-slate-200/70">
                    {!paused && <span key={screen} className="block h-full rounded-full bg-brand-500" style={{ animation: `tv-progress ${ROTATE_MS}ms linear` }} />}
                </span>
            </div>

            <main className="min-h-0 flex-1 px-[3vw] pb-[2vh]">
                {key === 'sekarang' && <NowGrid rows={rows} now={now} />}
                {key === 'jadwal' && <Schedule units={units} agendas={agendas} date={now.date} nowMin={now.minutes} />}
                {key === 'besok' && <Schedule units={units} agendas={agendas} date={addDays(now.date, 1)} nowMin={-1} />}
            </main>

            {/* Kaki */}
            <footer className="flex items-center gap-[1.5vw] border-t border-slate-200/80 bg-white px-[3vw] py-[1.4vh] text-[1.6vh] text-slate-500">
                {['kantor', 'rapat_luar', 'dinas_luar', 'cuti', 'kosong'].map((k) => (
                    <span key={k} className="inline-flex items-center gap-[0.5vw]"><span className={cx('h-[1.2vh] w-[1.2vh] rounded-full', STATUS[k].dot)} />{STATUS[k].label}</span>
                ))}
                <span className="flex-1" />
                <span className={stale ? 'font-semibold text-red-600' : ''}>
                    {stale ? `Koneksi terputus · data terakhir ${fmtClock(generatedAt)} WIB` : `Diperbarui otomatis · ${fmtClock(generatedAt)} WIB`}
                </span>
                <div className={cx('flex gap-[0.5vw] transition-opacity', idle ? 'opacity-0' : 'opacity-100')}>
                    <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-lg border border-slate-200 bg-white px-[0.8vw] py-[0.5vh] font-semibold text-slate-700 hover:bg-slate-50">
                        {paused ? 'Putar otomatis' : 'Jeda'}
                    </button>
                    <button type="button" onClick={toggleFull} className="inline-flex items-center gap-[0.4vw] rounded-lg bg-brand-600 px-[0.8vw] py-[0.5vh] font-semibold text-white hover:bg-brand-700">
                        <Icon name={full ? 'minimize' : 'maximize'} className="h-[1.8vh] w-[1.8vh]" />{full ? 'Keluar layar penuh' : 'Layar penuh'}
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
        <div className="grid h-full gap-[1.6vh]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: '1fr' }}>
            {rows.map(({ unit, list, st }) => {
                const S = STATUS[st.code];
                const empty = st.code === 'kosong';
                const cur = st.current && !st.current.slot.allDay ? st.current.slot : null;
                const progress = cur ? Math.min(100, Math.max(3, ((now.minutes - cur.start) / Math.max(1, cur.end - cur.start)) * 100)) : null;
                const next = list.find((a) => !a.slot.allDay && a.slot.start > now.minutes && !isOfficeDay(a));
                return (
                    <div key={unit.id} className="relative flex min-h-0 flex-col overflow-hidden rounded-[2vh] border border-slate-200/80 bg-white p-[2.2vh] shadow-[0_1px_2px_rgba(15,23,42,.04),0_12px_28px_-18px_rgba(30,64,175,.25)]">
                        <span className={cx('absolute inset-y-0 left-0 w-[0.6vh]', S.bar)} />
                        <div className="flex items-center gap-[1vw]">
                            <span className="flex h-[5vh] w-[5vh] shrink-0 items-center justify-center rounded-[1.2vh] bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
                                <Icon name={unitMeta(unit).icon} className="h-[2.6vh] w-[2.6vh]" strokeWidth={1.7} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[2.4vh] font-bold leading-tight text-brand-800">{unit.official?.name ?? unit.name}</p>
                                <p className="truncate text-[1.6vh] text-slate-500">{unit.leader_title} · {unit.name}</p>
                            </div>
                        </div>
                        <div className="mt-[1.8vh] flex items-center gap-[0.6vw]">
                            <span className={cx('inline-flex items-center gap-[0.5vw] rounded-full border px-[1vw] py-[0.5vh] text-[1.8vh] font-bold', S.chip)}>
                                <span className="relative flex h-[1.2vh] w-[1.2vh]">
                                    {!empty && <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', S.dot)} />}
                                    <span className={cx('relative inline-flex h-[1.2vh] w-[1.2vh] rounded-full', S.dot)} />
                                </span>
                                {S.label}
                            </span>
                            {cur && <span className="text-[1.7vh] text-slate-500">s.d. <b className="font-semibold text-slate-800 tabular">{minToHm(cur.end)}</b></span>}
                        </div>
                        <p className={cx('mt-[1vh] line-clamp-2 text-[2.3vh] font-semibold leading-snug', empty ? 'text-slate-500' : 'text-slate-900')}>{sayStatus(st)}</p>
                        {progress !== null && (
                            <div className="mt-[1vh] h-[0.6vh] overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                        <div className="mt-auto border-t border-slate-100 pt-[1.2vh] text-[1.7vh] text-slate-500">
                            {next
                                ? <p className="truncate"><Icon name="clock" className="mr-[0.4vw] inline h-[1.8vh] w-[1.8vh] align-[-0.3vh] text-brand-500" />Berikutnya <b className="font-semibold text-slate-800 tabular">{minToHm(next.slot.start)}</b> · {next.title} · {next.location}</p>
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
        <div className="flex h-full flex-col">
            <p className="mb-[1.2vh] text-[2vh] font-semibold text-slate-600">{fmtDate(date)}</p>
            {items.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-[2vh] border-2 border-dashed border-slate-200 bg-white text-[2.4vh] text-slate-400">
                    Belum ada agenda di luar kantor pada hari ini.
                </div>
            ) : (
                <ol className="grid min-h-0 flex-1 content-start gap-[1.2vh] overflow-hidden" style={{ gridTemplateColumns: `repeat(${items.length > 6 ? 2 : 1}, minmax(0, 1fr))` }}>
                    {items.slice(0, 14).map((a) => {
                        const live = nowMin >= 0 && !a.slot.allDay && a.slot.start <= nowMin && nowMin < a.slot.end;
                        const done = nowMin >= 0 && !a.slot.allDay && a.slot.end <= nowMin;
                        const S = STATUS[a.status];
                        return (
                            <li key={a.id} className={cx('flex items-center gap-[1.2vw] rounded-[1.6vh] border bg-white px-[1.4vw] py-[1.2vh] shadow-sm', live ? 'border-brand-300 ring-2 ring-brand-100' : 'border-slate-200/80', done && 'opacity-50')}>
                                <span className={cx('w-[9vw] shrink-0 text-[2.2vh] font-bold tabular', live ? 'text-brand-700' : 'text-slate-800')}>{a.slot.allDay ? 'Seharian' : timeLabel(a, date)}</span>
                                <span className={cx('h-[4.5vh] w-[0.5vh] shrink-0 rounded-full', S.bar)} />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[2.2vh] font-semibold text-slate-900">{a.status === 'cuti' ? 'Cuti' : a.title}</p>
                                    <p className="truncate text-[1.7vh] text-slate-500">{a.unit.official?.name} · {a.unit.name}{a.status !== 'cuti' && ` · ${a.location}`}</p>
                                </div>
                                {live
                                    ? <span className="shrink-0 rounded-full bg-brand-600 px-[0.8vw] py-[0.3vh] text-[1.5vh] font-bold text-white">Berlangsung</span>
                                    : <span className={cx('shrink-0 rounded-full border px-[0.8vw] py-[0.3vh] text-[1.5vh] font-semibold', S.chip)}>{S.label}</span>}
                            </li>
                        );
                    })}
                </ol>
            )}
            {office.length > 0 && <p className="mt-[1.2vh] text-[1.7vh] text-slate-500">Di kantor seharian: <b className="font-semibold text-slate-800">{office.join(', ')}</b></p>}
        </div>
    );
}

Tv.layout = (page) => page;
