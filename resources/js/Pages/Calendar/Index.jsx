import { Head, router, usePage, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { Button, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import AgendaForm from '../../Components/agenda/AgendaForm';
import AgendaCalendar, { DetailModal, Legend, UnitPicker } from '../../Components/agenda/AgendaCalendar';
import { STATUS, agendasOn, buildWaRecap, isOfficeDay, timeLabel } from '../../lib/agenda';
import { fmtClock, fmtDate, nowWib } from '../../lib/time';

const POLL = { only: ['agendas', 'units', 'generatedAt', 'today', 'range'] };

export default function CalendarPage({ units, agendas, range, date, view, today, generatedAt, myUnitId, locationSuggestions, titleSuggestions }) {
    const authUser = usePage().props.auth.user;
    usePoll(30000, POLL);
    const [now, setNow] = useState(() => nowWib());
    useEffect(() => {
        const t = setInterval(() => setNow(nowWib()), 30000);
        return () => clearInterval(t);
    }, []);

    // Filter unit (diingat per perangkat). TU bawaannya melihat unitnya sendiri.
    const [unitFilter, setUnitFilter] = useState(() => {
        try {
            const v = localStorage.getItem('cal.unit');
            if (v) return v === 'all' ? 'all' : Number(v);
        } catch { /* abaikan */ }
        return myUnitId ?? 'all';
    });
    const chooseUnit = (v) => { setUnitFilter(v); try { localStorage.setItem('cal.unit', String(v)); } catch { /* abaikan */ } };

    const [form, setForm] = useState(null);     // { agenda } | { defaults }
    const [detail, setDetail] = useState(null); // agenda unit lain (hanya lihat)

    const visibleUnits = unitFilter === 'all' ? units : units.filter((u) => u.id === unitFilter);
    const unitByOfficial = useMemo(() => Object.fromEntries(units.filter((u) => u.official).map((u) => [u.official.id, u])), [units]);
    const myUnit = units.find((u) => u.id === myUnitId);
    const showUnit = unitFilter === 'all';

    // Jadwal hari ini (panel kiri)
    const todayList = useMemo(() => visibleUnits
        .flatMap((u) => (u.official ? agendasOn(agendas, u.official.id, now.date).map((a) => ({ ...a, unit: u })) : []))
        .sort((a, b) => (a.slot.allDay ? -1 : a.slot.start) - (b.slot.allDay ? -1 : b.slot.start)),
    [visibleUnits, agendas, now.date]);
    // Salin agenda hari ini (sesuai filter unit) sebagai teks untuk grup WhatsApp.
    const [copied, setCopied] = useState(false);
    const copyAgenda = async () => {
        const text = buildWaRecap({
            units: visibleUnits, agendas, date: now.date, generatedAt, fmtClock,
            title: unitFilter === 'all' ? 'Agenda Karo & Inspektur' : `Agenda ${visibleUnits[0]?.leader_title ?? visibleUnits[0]?.name ?? ''}`,
        });
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const ta = document.createElement('textarea');
            ta.value = text; document.body.appendChild(ta); ta.select();
            document.execCommand('copy'); ta.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    const myOfficeToday =myUnit?.official && agendasOn(agendas, myUnit.official.id, now.date).some(isOfficeDay);

    const openAgenda = (a) => {
        if (myUnitId && a.unit_id === myUnitId) setForm({ agenda: a });
        else setDetail(a);
    };
    const canAdd = !!(myUnitId && myUnit?.official);
    const addAt = (defaults) => canAdd && setForm({ defaults });

    // Ambil data baru bila tampilan keluar dari rentang yang sudah dimuat.
    const onRange = ({ start, end, view: t, date: d }) => {
        if (start < range.start || end > range.end || t !== view) {
            router.reload({ data: { start, end, view: t, date: d }, only: POLL.only.concat(['date', 'view']) });
        }
    };

    return (
        <div className="sm:rounded-2xl sm:border sm:border-gray-100 sm:bg-white sm:p-6 sm:shadow-sm">
            <Head title="Kalender" />
            <div className="mb-3.5 flex flex-wrap items-start justify-between gap-3 sm:mb-5">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 sm:flex"><Icon name="calendar" className="h-[18px] w-[18px]" /></span>
                    <div className="min-w-0">
                        <h1 className="text-[17px] font-bold text-gray-900 sm:text-base sm:font-semibold">Kalender agenda</h1>
                        <p className="text-[12.5px] text-gray-500 sm:text-sm">Jadwal seluruh Eselon 2 dalam satu tampilan · diperbarui {fmtClock(generatedAt)} WIB</p>
                    </div>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <UnitPicker units={units} value={unitFilter} onChange={chooseUnit} myUnitId={myUnitId} className="min-w-0 flex-1 sm:flex-none" />
                    {myUnitId && (
                        <Button onClick={() => addAt({ date: today })} disabled={!canAdd} className="shrink-0">
                            <Icon name="plus" strokeWidth={2.5} className="h-4 w-4" /> Tambah agenda
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid items-start gap-3.5 sm:gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
                {/* Kiri: jadwal hari ini */}
                <aside className="space-y-3.5 sm:space-y-4 lg:sticky lg:top-20">
                    {canAdd && (
                        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm sm:p-3.5 sm:shadow-none">
                            <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', myOfficeToday ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
                                <Icon name={myOfficeToday ? 'check' : 'office'} className="h-[18px] w-[18px]" strokeWidth={myOfficeToday ? 2.4 : 1.9} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[12.5px] font-semibold leading-tight text-gray-800">{myOfficeToday ? 'Tercatat di kantor hari ini' : 'Di kantor sepanjang hari?'}</p>
                                <p className="mt-0.5 text-[11px] leading-snug text-gray-500">{myOfficeToday ? `${myUnit.official.name} tercatat di kantor.` : 'Tandai dengan satu klik.'}</p>
                            </div>
                            {!myOfficeToday && (
                                <button onClick={() => router.post('/input/kantor', { date: now.date }, { preserveScroll: true, preserveState: true })}
                                    className="h-8 shrink-0 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700">
                                    Tandai
                                </button>
                            )}
                        </div>
                    )}
                    <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm sm:p-4 sm:shadow-none lg:bg-slate-50/40">
                        <div className="mb-3 flex items-start justify-between gap-2">
                            <div>
                                <p className="text-sm font-semibold text-gray-800">Jadwal hari ini</p>
                                <p className="text-[11px] text-gray-400">{fmtDate(now.date)}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{todayList.length}</span>
                                <button type="button" onClick={copyAgenda}
                                    title={unitFilter === 'all' ? 'Salin agenda hari ini semua unit untuk WhatsApp' : `Salin agenda hari ini ${visibleUnits[0]?.name ?? ''} untuk WhatsApp`}
                                    className={cx('inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition',
                                        copied ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:text-brand-700')}>
                                    <Icon name={copied ? 'check' : 'copy'} className="h-3.5 w-3.5" strokeWidth={2.2} />{copied ? 'Tersalin' : 'Copy'}
                                </button>
                            </div>
                        </div>

                        {todayList.length === 0 ? (
                            <div className="rounded-xl bg-slate-50 px-3 py-6 text-center text-xs text-gray-400">Belum ada jadwal untuk hari ini.</div>
                        ) : (
                            <ol className="scrollbar-thin max-h-[264px] space-y-2 overflow-y-auto pr-0.5 lg:max-h-[440px]">
                                {todayList.map((a) => {
                                    const live = !a.slot.allDay && a.slot.start <= now.minutes && now.minutes < a.slot.end;
                                    const done = !a.slot.allDay && a.slot.end <= now.minutes;
                                    return (
                                        <li key={a.id}>
                                            <button onClick={() => openAgenda(a)}
                                                className={cx('w-full rounded-xl border border-l-4 border-slate-100 bg-white px-3 py-2 text-left transition hover:bg-slate-50 hover:shadow-sm', `w-${a.status} rp-item`, done && 'opacity-50')}>
                                                <span className="flex items-center justify-between gap-2">
                                                    <span className="text-[11px] font-bold text-brand-700 tabular">{a.slot.allDay ? 'Seharian' : timeLabel(a, now.date)}</span>
                                                    {live
                                                        ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-500" />Berlangsung</span>
                                                        : <span className="text-[10px] font-medium text-gray-400">{STATUS[a.status].label}</span>}
                                                </span>
                                                <span className="mt-0.5 block text-[12.5px] font-semibold leading-snug text-gray-900">{isOfficeDay(a) ? 'Di kantor seharian' : a.title}</span>
                                                <span className="mt-0.5 block text-[11px] text-gray-500">{a.unit.name}{!isOfficeDay(a) && a.status !== 'cuti' && ` · ${a.location}`}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}

                    </div>

                    <div className="hidden rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm sm:p-4 sm:shadow-none lg:block lg:bg-slate-50/40">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Keterangan warna</p>
                        <Legend className="grid grid-cols-2" />
                    </div>
                </aside>

                {/* Kanan: kalender */}
                <div className="min-w-0 rounded-2xl border border-slate-200/70 bg-white p-2.5 shadow-sm sm:p-4 sm:shadow-none">
                    <AgendaCalendar units={units} agendas={agendas} visibleUnits={visibleUnits} showUnit={showUnit}
                        initialView={view} initialDate={date} onRange={onRange} onOpen={openAgenda}
                        onDateClick={canAdd ? addAt : undefined} />
                    <Legend className="mt-3 border-t border-slate-100 px-1 pt-3 lg:hidden" />
                    {canAdd && <p className="mt-2.5 px-1 text-[11.5px] text-gray-400 sm:mt-3 sm:text-xs"><span className="md:hidden">Ketuk tanggal untuk membuka harinya, lalu ketuk jam yang kosong untuk menambahkan agenda {myUnit.name}.</span><span className="hidden md:inline">Klik tanggal atau jam yang kosong untuk menambahkan agenda {myUnit.name}.</span></p>}
                </div>
            </div>

            {form && (
                <AgendaForm
                    key={form.agenda?.id ?? JSON.stringify(form.defaults)}
                    open
                    agenda={form.agenda ?? null}
                    defaults={form.defaults}
                    today={today}
                    onClose={() => setForm(null)}
                    subtitle={myUnit ? `${myUnit.name} · ${myUnit.official?.name ?? ''}` : undefined}
                    locationSuggestions={locationSuggestions}
                    titleSuggestions={titleSuggestions}
                />
            )}

            <DetailModal agenda={detail} unit={detail ? unitByOfficial[detail.official_id] : null} onClose={() => setDetail(null)} canCancelMeeting={!!authUser?.can_schedule}
                note={myUnitId ? 'Agenda ini milik unit lain sehingga hanya dapat dilihat. Jika terdapat kekeliruan, silakan hubungi TU unit terkait.' : null} />
        </div>
    );
}
