import { router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import multiMonthPlugin from '@fullcalendar/multimonth';
import interactionPlugin from '@fullcalendar/interaction';
import idLocale from '@fullcalendar/core/locales/id';
import { Modal, StatusBadge, UnitIcon, cx } from '../ui';
import Icon from '../Icon';
import { confirmDialog } from '../confirm';
import { STATUS, isOfficeDay } from '../../lib/agenda';
import { addDays, fmtDate, toMin } from '../../lib/time';
import { shortUnit, unitMeta } from '../../lib/units';

const VIEWS = [
    ['timeGridDay', 'Hari'],
    ['timeGridWeek', 'Minggu'],
    ['dayGridMonth', 'Bulan'],
    ['multiMonthYear', 'Tahun', 'hidden md:block'],
    ['listWeek', 'Daftar'],
];
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const addDaysDate = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/**
 * Kalender agenda (toolbar + FullCalendar). Dipakai di halaman Kalender (TU) dan halaman publik.
 * onRange({start,end,view,date}) dipanggil tiap tampilan berganti.
 */
export default function AgendaCalendar({ units, agendas, visibleUnits, showUnit, initialView, initialDate, onRange, onOpen, onDateClick }) {
    const calRef = useRef(null);
    const [title, setTitle] = useState({ main: '', sub: '' });
    const [activeView, setActiveView] = useState(initialView);
    const unitByOfficial = useMemo(() => Object.fromEntries(units.filter((u) => u.official).map((u) => [u.official.id, u])), [units]);

    const events = useMemo(() => {
        const ids = new Set(visibleUnits.map((u) => u.official?.id).filter(Boolean));
        return agendas.filter((a) => ids.has(a.official_id)).map((a) => {
            const unit = unitByOfficial[a.official_id];
            const timed = !!a.start_time && a.start_date === a.end_date;
            const endMin = a.end_time ? toMin(a.end_time) : Math.min(toMin(a.start_time ?? '00:00') + 120, 23 * 60 + 59);
            const label = isOfficeDay(a) ? 'Di kantor' : a.title;
            return {
                id: String(a.id),
                title: showUnit ? `${shortUnit(unit?.name)} · ${label}` : label,
                start: timed ? `${a.start_date}T${a.start_time}` : a.start_date,
                end: timed ? `${a.start_date}T${hm(endMin)}` : addDays(a.end_date, 1),
                allDay: !timed,
                classNames: ['ev', `w-${a.status}`],
                extendedProps: { agenda: a, unit, label },
            };
        });
    }, [agendas, visibleUnits, unitByOfficial, showUnit]);

    // Jam yang tampil di tampilan Hari/Minggu: 07.00–18.00, melebar bila ada agenda di luar itu.
    const slotRange = useMemo(() => {
        let lo = 7 * 60, hi = 18 * 60;
        for (const e of events) if (!e.allDay) {
            lo = Math.min(lo, toMin(e.start.slice(11)));
            hi = Math.max(hi, toMin(e.end.slice(11)));
        }
        return { min: `${hm(Math.floor(lo / 60) * 60)}:00`, max: `${hm(Math.min(Math.ceil(hi / 60) * 60, 24 * 60 - 1))}:00` };
    }, [events]);

    const onDatesSet = (info) => {
        const t = info.view.type;
        const cur = info.view.currentStart;
        setActiveView(t);
        setTitle(t === 'multiMonthYear'
            ? { main: String(cur.getFullYear()), sub: 'Setahun penuh' }
            : t === 'timeGridDay'
                ? { main: cur.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }), sub: String(cur.getFullYear()) }
                : { main: cur.toLocaleDateString('id-ID', { month: 'long' }), sub: String(cur.getFullYear()) });
        onRange?.({ start: ymd(info.start), end: ymd(addDaysDate(info.end, -1)), view: t, date: ymd(info.view.calendar.getDate()) });
    };

    // Tampilan Minggu di HP bisa digeser ke samping: arahkan ke kolom hari ini (atau awal minggu).
    const kalRef = useRef(null);
    useEffect(() => {
        const box = kalRef.current;
        if (activeView !== 'timeGridWeek' || !box || box.scrollWidth <= box.clientWidth) return;
        const id = requestAnimationFrame(() => {
            const col = box.querySelector('.fc-col-header-cell.fc-day-today');
            box.scrollLeft = col ? col.offsetLeft - 56 : 0;
        });
        return () => cancelAnimationFrame(id);
    }, [activeView, title]);

    const api = () => calRef.current?.getApi();

    // HP: tampilan Bulan hanya garis warna, jadi ketukan pada tanggal/agenda membuka tampilan Hari.
    const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);
    useEffect(() => {
        const mq = window.matchMedia('(max-width: 767px)');
        const on = () => setCompact(mq.matches);
        mq.addEventListener('change', on);
        return () => mq.removeEventListener('change', on);
    }, []);
    const openDay = (date) => api()?.changeView('timeGridDay', date);
    const monthTap = (view) => compact && view.type === 'dayGridMonth';

    return (
        <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-0.5 sm:px-0">
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <div className="order-first min-w-0 flex-1 leading-tight sm:order-none sm:ml-2 sm:min-w-[7rem] sm:flex-none">
                        <p className="truncate text-base font-bold capitalize text-gray-900">{title.main}</p>
                        <p className="text-xs text-gray-400">{title.sub}</p>
                    </div>
                    <button onClick={() => api()?.today()} className="kb sm:order-first">Hari ini</button>
                    <button onClick={() => api()?.prev()} className="kb w-8 px-0 sm:order-first" aria-label="Sebelumnya"><Icon name="left" className="h-4 w-4" strokeWidth={2.4} /></button>
                    <button onClick={() => api()?.next()} className="kb w-8 px-0 sm:order-first" aria-label="Berikutnya"><Icon name="right" className="h-4 w-4" strokeWidth={2.4} /></button>
                </div>
                <div className="seg seg-full">
                    {VIEWS.map(([v, l, cls]) => (
                        <button key={v} onClick={() => api()?.changeView(v)} className={cx(cls, activeView === v && 'aktif')}>{l}</button>
                    ))}
                </div>
            </div>

            <div id="kal" ref={kalRef} className={cx(activeView === 'timeGridWeek' && 'kal-week')}>
                <FullCalendar
                    ref={calRef}
                    plugins={[dayGridPlugin, timeGridPlugin, listPlugin, multiMonthPlugin, interactionPlugin]}
                    locale={idLocale}
                    initialView={initialView}
                    initialDate={initialDate}
                    headerToolbar={false}
                    height="auto"
                    events={events}
                    dayMaxEvents={3}
                    nowIndicator
                    navLinks
                    slotMinTime={slotRange.min}
                    slotMaxTime={slotRange.max}
                    slotDuration="01:00:00"
                    slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                    eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                    displayEventEnd
                    slotEventOverlap={false}
                    eventMinHeight={36}
                    allDayText="Seharian"
                    noEventsText="Tidak ada agenda pada rentang ini"
                    multiMonthMaxColumns={3}
                    multiMonthMinWidth={200}
                    moreLinkText={(n) => (compact ? `+${n}` : `+${n} lagi`)}
                    moreLinkClick={compact ? 'timeGridDay' : 'popover'}
                    datesSet={onDatesSet}
                    dayHeaderContent={(arg) => {
                        const t = arg.view.type;
                        if (t !== 'timeGridWeek' && t !== 'timeGridDay') return arg.text;
                        return (
                            <div className="dh">
                                <span className="dh-n">{arg.date.toLocaleDateString('id-ID', { weekday: 'short' })}</span>
                                <span className="dh-d">{arg.date.getDate()}</span>
                            </div>
                        );
                    }}
                    eventContent={(arg) => {
                        const t = arg.view.type;
                        if (t === 'multiMonthYear' || t === 'listWeek') return true;
                        const { agenda, label, unit } = arg.event.extendedProps;
                        return (
                            <div className="ev-card">
                                <div className="ev-ttl">{showUnit && <b>{shortUnit(unit?.name)} · </b>}{label}</div>
                                <div className="ev-jam">{arg.event.allDay ? (isOfficeDay(agenda) || agenda.status === 'kantor' || agenda.status === 'cuti' ? 'Seharian' : `Seharian · ${agenda.location}`) : `${arg.timeText}${t !== 'dayGridMonth' ? ` · ${agenda.location}` : ''}`}</div>
                            </div>
                        );
                    }}
                    eventDidMount={(info) => {
                        const { agenda, unit } = info.event.extendedProps;
                        info.el.title = `${unit?.name ?? ''}\n${agenda.title}\n${agenda.status === 'cuti' ? '' : `${agenda.location} · `}${STATUS[agenda.status].label}`;
                    }}
                    eventClick={(info) => {
                        info.jsEvent.preventDefault();
                        if (monthTap(info.view)) return openDay(info.event.start);
                        onOpen?.(info.event.extendedProps.agenda);
                    }}
                    dateClick={(arg) => {
                        if (monthTap(arg.view)) return openDay(arg.date);
                        if (!onDateClick) return;
                        const d = ymd(arg.date);
                        if (arg.allDay) return onDateClick({ date: d });
                        const m = arg.date.getHours() * 60 + arg.date.getMinutes();
                        onDateClick({ date: d, start_time: hm(m), end_time: hm(Math.min(m + 60, 23 * 60 + 59)) });
                    }}
                />
            </div>
        </>
    );
}

/** Popup detail agenda (hanya lihat). */
export function DetailModal({ agenda, unit, onClose, note, canCancelMeeting = false }) {
    const cancelMeeting = async () => {
        const ok = await confirmDialog({
            title: 'Batalkan rapat ini?',
            message: 'Rapat akan dihapus dari agenda semua Eselon 2 peserta.',
            detail: <b className="block font-semibold text-slate-900">{agenda.title}</b>,
            confirmText: 'Ya, batalkan',
        });
        if (ok) router.delete(`/rapat/${agenda.meeting_uid}`, { preserveScroll: true, preserveState: true, onSuccess: onClose });
    };
    return (
        <Modal open={!!agenda} onClose={onClose} title={agenda ? (isOfficeDay(agenda) ? 'Di kantor seharian' : agenda.title) : ''} subtitle={unit?.official?.name} icon={unit && <UnitIcon unit={unit} />}>
            {agenda && (
                <div className="space-y-4 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge code={agenda.status} big />
                        <span className="text-xs text-gray-500">{unitMeta(unit).full}</span>
                    </div>
                    <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
                        <Row icon="calendar" label="Tanggal">{fmtDate(agenda.start_date)}{agenda.start_date !== agenda.end_date && ` s.d. ${fmtDate(agenda.end_date)}`}</Row>
                        <Row icon="clock" label="Jam">{agenda.start_time ? `${agenda.start_time}${agenda.end_time ? `–${agenda.end_time}` : ''} WIB` : 'Seharian'}</Row>
                        {agenda.status !== 'cuti' && <Row icon="pin" label="Lokasi">{agenda.location}</Row>}
                    </dl>
                    {agenda.meeting_uid && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50/60 px-3 py-2.5 text-xs text-brand-800">
                            <span className="inline-flex items-center gap-1.5"><Icon name="users" className="h-4 w-4" />Rapat bersama yang dijadwalkan TU Sesmenko</span>
                            {canCancelMeeting && (
                                <button type="button" onClick={cancelMeeting}
                                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-600 transition hover:bg-red-50">
                                    Batalkan rapat
                                </button>
                            )}
                        </div>
                    )}
                    {note && <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-gray-500">{note}</p>}
                </div>
            )}
        </Modal>
    );
}

function Row({ icon, label, children }) {
    return (
        <div className="flex items-start gap-3 px-3.5 py-2.5">
            <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <dt className="w-16 shrink-0 text-gray-500">{label}</dt>
            <dd className="font-medium text-gray-900">{children}</dd>
        </div>
    );
}

/** Dropdown pilih unit: "Semua unit" atau satu biro. */
export function UnitPicker({ units, value, onChange, myUnitId, className }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return;
        const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [open]);
    const current = units.find((u) => u.id === value);

    return (
        <div ref={ref} className={cx('relative', className)}>
            <button onClick={() => setOpen((v) => !v)} className="kb h-[34px] w-full gap-2 pl-1.5 pr-2.5 sm:w-auto">
                {current
                    ? <UnitIcon unit={current} size="xs" />
                    : <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-500"><Icon name="users" className="h-3.5 w-3.5" /></span>}
                <span className="min-w-0 flex-1 truncate text-left">{current ? current.name : 'Semua unit'}</span>
                <Icon name="down" className={cx('h-3.5 w-3.5 text-slate-400 transition', open && 'rotate-180')} />
            </button>
            {open && (
                <div className="animate-pop-in absolute left-0 z-30 mt-1.5 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl sm:left-auto sm:right-0">
                    <Opt on={value === 'all'} onClick={() => { onChange('all'); setOpen(false); }}
                        icon={<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon name="users" className="h-4 w-4" /></span>}
                        title="Semua unit" sub="Tampilkan semua Eselon 2" />
                    <div className="my-1 border-t border-gray-100" />
                    {units.map((u) => (
                        <Opt key={u.id} on={value === u.id} onClick={() => { onChange(u.id); setOpen(false); }}
                            icon={<UnitIcon unit={u} size="sm" />}
                            title={<>{u.name}{myUnitId && u.id === myUnitId && <span className="ml-1.5 rounded bg-accent-50 px-1.5 py-0.5 text-[10px] font-semibold text-accent-700">unit Anda</span>}</>}
                            sub={unitMeta(u).full} />
                    ))}
                </div>
            )}
        </div>
    );
}

function Opt({ on, onClick, icon, title, sub }) {
    return (
        <button onClick={onClick} className={cx('flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition', on ? 'bg-brand-50' : 'hover:bg-slate-50')}>
            {icon}
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-800">{title}</span>
                <span className="block truncate text-[11.5px] text-gray-500">{sub}</span>
            </span>
            {on && <Icon name="check" className="h-4 w-4 text-brand-600" strokeWidth={2.5} />}
        </button>
    );
}

/** Keterangan warna status. */
export function Legend({ className }) {
    return (
        <ul className={cx('flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-600', className)}>
            {['kantor', 'rapat_luar', 'dinas_luar', 'cuti'].map((k) => (
                <li key={k} className="flex items-center gap-2"><span className={cx('h-2.5 w-2.5 rounded-full', STATUS[k].dot)} />{STATUS[k].label}</li>
            ))}
        </ul>
    );
}
