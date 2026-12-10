import { Head, Link, router, usePage, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import AgendaBoard from '../../Components/agenda/AgendaBoard';
import StatusBreakdown from '../../Components/agenda/StatusBreakdown';
import FindSlot from '../../Components/agenda/FindSlot';
import InstallButton from '../../Components/InstallButton';
import AgendaCalendar, { DetailModal, Legend, UnitPicker } from '../../Components/agenda/AgendaCalendar';
import { agendasOn, statusAt } from '../../lib/agenda';
import { fmtClock, fmtDate, minToHm, nowWib } from '../../lib/time';

const POLL = { only: ['agendas', 'calendar', 'units', 'generatedAt', 'today'] };
const TABS = [['kartu', 'Kartu Eselon 2', 'dashboard'], ['kalender', 'Kalender', 'calendar'], ['cari', 'Cari waktu', 'search']];
const remember = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* abaikan */ } };
const recall = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };

/** Halaman publik: agenda Kepala Biro & Inspektur, bisa dilihat tanpa login. */
export default function PublicBoard({ units, agendas, calendar, generatedAt }) {
    const user = usePage().props.auth?.user;

    const [tab, setTab] = useState(() => { const t = recall('public.tab', 'kartu'); return TABS.some(([k]) => k === t) ? t : 'kartu'; });
    const chooseTab = (t) => { setTab(t); remember('public.tab', t); };
    const [unitFilter, setUnitFilter] = useState(() => { const v = recall('public.unit', 'all'); return v === 'all' ? 'all' : Number(v); });
    const chooseUnit = (v) => { setUnitFilter(v); remember('public.unit', v); };
    const [calView] = useState(() => recall('public.calView', typeof window !== 'undefined' && window.innerWidth < 768 ? 'listWeek' : 'dayGridMonth'));
    const [detail, setDetail] = useState(null);
    const visibleUnits = unitFilter === 'all' ? units : units.filter((u) => u.id === unitFilter);
    const unitByOfficial = useMemo(() => Object.fromEntries(units.filter((u) => u.official).map((u) => [u.official.id, u])), [units]);

    // Muat agenda lagi bila kalender digeser keluar rentang yang sudah ada.
    const onRange = ({ start, end, view }) => {
        remember('public.calView', view);
        if (start < calendar.range.start || end > calendar.range.end) {
            router.reload({ data: { start, end }, only: ['calendar'] });
        }
    };

    usePoll(30000, POLL);
    const [now, setNow] = useState(() => nowWib());
    useEffect(() => {
        const t = setInterval(() => setNow(nowWib()), 30000);
        const onVisible = () => {
            if (document.visibilityState === 'visible') { setNow(nowWib()); router.reload(POLL); }
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
    }, []);

    const rows = useMemo(() => units.map((u) => {
        const list = u.official ? agendasOn(agendas, u.official.id, now.date) : [];
        return { unit: u, st: statusAt(list, now.minutes) };
    }), [units, agendas, now]);
    const inOffice = rows.filter((r) => r.st.code === 'kantor').length;
    const stale = Date.now() - new Date(generatedAt).getTime() > 3 * 60 * 1000;

    return (
        <div className="min-h-screen bg-canvas">
            <Head title="Agenda Kepala Biro & Inspektur" />

            {/* Bar atas */}
            <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
                <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6 lg:px-8">
                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-8 w-auto sm:h-9" />
                    <span className="flex-1" />
                    <InstallButton compact />
                    <a href="/tv" className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex">
                        <Icon name="tv" className="h-4 w-4" />Mode TV
                    </a>
                    {user ? (
                        <Link href="/dashboard" className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white sm:px-3.5 transition hover:bg-brand-700">
                            <Icon name="dashboard" className="h-4 w-4" /><span className="hidden sm:inline">Buka dashboard</span><span className="sm:hidden">Dashboard</span>
                        </Link>
                    ) : (
                        <Link href="/login" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                            <Icon name="logout" className="h-4 w-4 rotate-180" />Masuk
                        </Link>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-7xl space-y-3.5 px-3 py-3.5 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
                {/* Ringkasan */}
                <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                    <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-100/60 blur-3xl" />
                    <div className="relative flex flex-wrap items-start justify-between gap-x-5 gap-y-1">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                                <p className="text-[12.5px] font-medium text-gray-500 sm:text-sm">{fmtDate(now.date)}</p>
                                {/* Jam: di HP sebaris dengan tanggal */}
                                <p className="shrink-0 text-[15px] font-bold text-gray-900 tabular sm:hidden">{minToHm(now.minutes)}<span className="ml-1 text-[11px] font-semibold text-gray-400">WIB</span></p>
                            </div>
                            <h1 className="mt-1 text-[19px] font-bold leading-snug text-gray-900 sm:text-2xl">
                                {inOffice === units.length ? 'Seluruh Eselon 2 berada di kantor' : `${inOffice} dari ${units.length} Eselon 2 berada di kantor`}
                            </h1>
                            <StatusBreakdown rows={rows} className="mt-2.5 sm:mt-3" />
                        </div>
                        <div className="w-full sm:w-auto sm:text-right">
                            <p className="hidden text-4xl font-bold text-gray-900 tabular sm:block">{minToHm(now.minutes)}<span className="ml-1 text-sm font-semibold text-gray-400">WIB</span></p>
                            <p className={cx('mt-2 text-[11.5px] sm:mt-1 sm:text-xs', stale ? 'font-semibold text-red-600' : 'text-gray-400')}>
                                {stale ? `Terakhir diperbarui ${fmtClock(generatedAt)} WIB, koneksi mungkin terputus` : `Diperbarui otomatis · ${fmtClock(generatedAt)} WIB`}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tab tampilan */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                    <div role="tablist" className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto">
                        {TABS.map(([k, label, icon]) => (
                            <button key={k} role="tab" aria-selected={tab === k} onClick={() => chooseTab(k)}
                                className={cx('inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 py-2 text-[12.5px] font-semibold transition sm:gap-2 sm:px-4 sm:text-sm',
                                    tab === k ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800')}>
                                <Icon name={icon} className="h-4 w-4 shrink-0" />{label}
                            </button>
                        ))}
                    </div>
                    {tab === 'kalender' && <UnitPicker units={units} value={unitFilter} onChange={chooseUnit} />}
                </div>

                {tab === 'kartu' ? (
                    <AgendaBoard units={units} agendas={agendas} now={now} title="Agenda Kepala Biro & Inspektur" />
                ) : tab === 'cari' ? (
                    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                        <FindSlot units={units} agendas={agendas} today={now.date} now={now} maxDays={31} />
                    </section>
                ) : (
                    <section className="rounded-2xl border border-gray-100 bg-white p-2.5 shadow-sm sm:p-4">
                        <AgendaCalendar units={units} agendas={calendar.agendas} visibleUnits={visibleUnits} showUnit={unitFilter === 'all'}
                            initialView={calView} initialDate={now.date} onRange={onRange} onOpen={setDetail} />
                        <Legend className="mt-4 border-t border-gray-100 pt-3" />
                    </section>
                )}

                <DetailModal agenda={detail} unit={detail ? unitByOfficial[detail.official_id] : null} onClose={() => setDetail(null)} />

                <p className="px-2 pb-4 text-center text-[11.5px] leading-relaxed text-gray-400 sm:text-xs">
                    Posisi Eselon 2 ditentukan berdasarkan agenda yang diisi oleh TU masing-masing unit, bukan berdasarkan data absensi.
                </p>
            </main>
        </div>
    );
}

PublicBoard.layout = (page) => page;
