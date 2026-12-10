import { Head, Link, router, usePage, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { Card, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import FindSlot from '../../Components/agenda/FindSlot';
import AgendaBoard from '../../Components/agenda/AgendaBoard';
import StatusBreakdown from '../../Components/agenda/StatusBreakdown';
import { agendasOn, statusAt } from '../../lib/agenda';
import { fmtClock, fmtDate, nowWib } from '../../lib/time';

const POLL = { only: ['agendas', 'units', 'generatedAt', 'today'] };

function greeting(minutes) {
    if (minutes < 11 * 60) return 'Selamat pagi';
    if (minutes < 15 * 60) return 'Selamat siang';
    if (minutes < 18 * 60) return 'Selamat sore';
    return 'Selamat malam';
}

export default function Dashboard({ units, agendas, today, generatedAt }) {
    const user = usePage().props.auth.user;

    // Data diambil ulang tiap ±30 detik; status dihitung ulang dari jam tiap 30 detik.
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

    const day = now.date;
    const rows = useMemo(() => units.map((u) => {
        const list = u.official ? agendasOn(agendas, u.official.id, day) : [];
        return { unit: u, list, st: statusAt(list, now.minutes) };
    }), [units, agendas, day, now.minutes]);

    const total = units.length;
    const count = (k) => rows.filter((r) => r.st.code === k).length;
    const inOffice = count('kantor');
    const emptyRows = rows.filter((r) => r.st.code === 'kosong');
    const stale = Date.now() - new Date(generatedAt).getTime() > 3 * 60 * 1000;
    const firstName = (user?.name ?? '').replace(/^TU\s+/i, '') || 'Bapak/Ibu';

    const headline = inOffice === total
        ? 'Seluruh Eselon 2 berada di kantor hari ini'
        : inOffice === 0
            ? 'Belum ada Eselon 2 yang berada di kantor saat ini'
            : `${inOffice} dari ${total} Eselon 2 berada di kantor`;

    return (
        <div className="space-y-3.5 sm:space-y-6">
            <Head title="Dashboard" />

            {/* Sapaan */}
            <Card className="relative overflow-hidden p-4 sm:p-6">
                
                <div className="pointer-events-none absolute -right-4 top-16 h-40 w-40 rounded-full bg-brand-100/60 blur-3xl" />
                <div className="relative flex flex-wrap items-center justify-between gap-4 sm:gap-5">
                    <div className="min-w-0">
                        <p className="text-[13px] font-medium text-gray-500 sm:text-sm">{greeting(now.minutes)}, {firstName}</p>
                        <h1 className="mt-1 text-[19px] font-bold leading-snug text-gray-900 sm:text-2xl">{headline}</h1>
                        <StatusBreakdown rows={rows} className="mt-3" />
                        <p className={cx('mt-3 text-[11.5px] sm:text-xs', stale ? 'font-semibold text-red-600' : 'text-gray-400')}>
                            {fmtDate(day)} · {stale ? `terakhir diperbarui ${fmtClock(generatedAt)} WIB, koneksi mungkin terputus` : `diperbarui otomatis, terakhir ${fmtClock(generatedAt)} WIB`}
                        </p>
                    </div>
                    <div className="flex w-full flex-wrap gap-2 lg:w-auto">
                        {user?.role === 'sesmenko' && (
                            <a href="#jadwalkan-rapat" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-brand-700 sm:flex-none">
                                <Icon name="users" className="h-4 w-4" />Jadwalkan rapat
                            </a>
                        )}
                        {user?.role === 'tu' && (
                            <Link href="/kalender" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-brand-700 sm:flex-none">
                                <Icon name="plus" className="h-4 w-4" strokeWidth={2.5} />Isi agenda
                            </Link>
                        )}
                        <Link href="/kalender" className={cx('inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition sm:flex-none',
                            ['tu', 'sesmenko'].includes(user?.role) ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50' : 'bg-brand-600 text-white shadow-md shadow-blue-600/20 hover:bg-brand-700')}>
                            <Icon name="calendar" className="h-4 w-4" />Buka kalender
                        </Link>
                    </div>
                </div>
            </Card>

            {emptyRows.length > 0 && (
                <div className="flex items-start gap-3 rounded-2xl border border-accent-200 bg-accent-50 px-3.5 py-3 text-[13px] leading-relaxed text-accent-700 sm:px-5 sm:py-4 sm:text-sm">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-accent-600 sm:h-8 sm:w-8 ring-1 ring-inset ring-accent-200"><Icon name="alert" className="h-4 w-4" /></span>
                    <p className="sm:pt-1">
                        <b>{emptyRows.map((r) => r.unit.name).join(', ')}</b> belum mengisi agenda hari ini sehingga posisi Eselon 2 belum diketahui.
                        {user?.role === 'tu' && emptyRows.some((r) => r.unit.id === user.unit?.id) && <> <Link href="/kalender" className="font-semibold underline">Isi agenda sekarang</Link></>}
                    </p>
                </div>
            )}

            <AgendaBoard units={units} agendas={agendas} now={now} />

            {/* Alat bantu */}
            <Card id="jadwalkan-rapat" className="scroll-mt-20 p-4 sm:p-6"><FindSlot units={units} agendas={agendas} today={today} now={now} canSchedule={!!user?.can_schedule} /></Card>
        </div>
    );
}
