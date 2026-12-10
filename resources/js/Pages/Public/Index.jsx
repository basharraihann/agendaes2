import { Head, Link, router, usePage, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import AgendaBoard from '../../Components/agenda/AgendaBoard';
import StatusBreakdown from '../../Components/agenda/StatusBreakdown';
import InstallButton from '../../Components/InstallButton';
import AgendaCalendar, { DetailModal, Legend, UnitPicker } from '../../Components/agenda/AgendaCalendar';
import { agendasOn, statusAt } from '../../lib/agenda';
import { fmtClock, fmtDate, minToHm, nowWib } from '../../lib/time';

const POLL = { only: ['agendas', 'calendar', 'units', 'generatedAt', 'today'] };
const TABS = [['kartu', 'Kartu pimpinan', 'dashboard'], ['kalender', 'Kalender', 'calendar']];
const remember = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* abaikan */ } };
const recall = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };

/** Halaman publik: agenda Kepala Biro & Inspektur, bisa dilihat tanpa login. */
export default function PublicBoard({ units, agendas, calendar, generatedAt }) {
    const user = usePage().props.auth?.user;

    const [tab, setTab] = useState(() => (recall('public.tab', 'kartu') === 'kalender' ? 'kalender' : 'kartu'));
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
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-8 w-auto sm:h-9" />
                    <span className="hidden h-7 w-px bg-slate-200 md:block" />
                    <span className="hidden leading-tight md:block">
                        <span className="block text-sm font-bold text-slate-900">Agenda Pimpinan</span>
                        <span className="block text-[11px] text-slate-500">Sekretariat · Karo & Inspektur</span>
                    </span>
                    <span className="flex-1" />
                    <InstallButton compact />
                    <a href="/tv" className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex">
                        <Icon name="tv" className="h-4 w-4" />Mode TV
                    </a>
                    {user ? (
                        <Link href="/dashboard" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-sm font-semibold text-white transition hover:bg-brand-700">
                            <Icon name="dashboard" className="h-4 w-4" />Buka dashboard
                        </Link>
                    ) : (
                        <Link href="/login" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                            <Icon name="logout" className="h-4 w-4 rotate-180" />Masuk
                        </Link>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {/* Ringkasan */}
                <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                    <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-100/60 blur-3xl" />
                    <div className="relative flex flex-wrap items-start justify-between gap-5">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-500">{fmtDate(now.date)}</p>
                            <h1 className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                                {inOffice === units.length ? 'Seluruh pimpinan berada di kantor' : `${inOffice} dari ${units.length} pimpinan berada di kantor`}
                            </h1>
                            <StatusBreakdown rows={rows} className="mt-3" />
                        </div>
                        <div className="text-right">
                            <p className="text-3xl font-bold text-gray-900 tabular sm:text-4xl">{minToHm(now.minutes)}<span className="ml-1 text-sm font-semibold text-gray-400">WIB</span></p>
                            <p className={cx('mt-1 text-xs', stale ? 'font-semibold text-red-600' : 'text-gray-400')}>
                                {stale ? `Terakhir diperbarui ${fmtClock(generatedAt)} WIB, koneksi mungkin terputus` : `Diperbarui otomatis · ${fmtClock(generatedAt)} WIB`}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tab tampilan */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div role="tablist" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                        {TABS.map(([k, label, icon]) => (
                            <button key={k} role="tab" aria-selected={tab === k} onClick={() => chooseTab(k)}
                                className={cx('inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition',
                                    tab === k ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800')}>
                                <Icon name={icon} className="h-4 w-4" />{label}
                            </button>
                        ))}
                    </div>
                    {tab === 'kalender' && <UnitPicker units={units} value={unitFilter} onChange={chooseUnit} />}
                </div>

                {tab === 'kartu' ? (
                    <AgendaBoard units={units} agendas={agendas} now={now} title="Agenda Kepala Biro & Inspektur" />
                ) : (
                    <section className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-4">
                        <AgendaCalendar units={units} agendas={calendar.agendas} visibleUnits={visibleUnits} showUnit={unitFilter === 'all'}
                            initialView={calView} initialDate={now.date} onRange={onRange} onOpen={setDetail} />
                        <Legend className="mt-4 border-t border-gray-100 pt-3" />
                    </section>
                )}

                <DetailModal agenda={detail} unit={detail ? unitByOfficial[detail.official_id] : null} onClose={() => setDetail(null)} />

                <p className="pb-4 text-center text-xs text-gray-400">
                    Posisi pimpinan ditentukan berdasarkan agenda yang diisi oleh TU masing-masing unit, bukan berdasarkan data absensi.
                </p>
            </main>
        </div>
    );
}

PublicBoard.layout = (page) => page;
