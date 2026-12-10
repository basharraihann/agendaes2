import { useMemo, useState } from 'react';
import { cx } from '../ui';
import Icon from '../Icon';
import { STATUS, agendasOn, isOfficeDay, multiDayNote, sayStatus, statusAt, timeLabel } from '../../lib/agenda';
import { addDays, fmtDateShort, minToHm, relativeDay } from '../../lib/time';
import { unitMeta } from '../../lib/units';

export const SPANS = [
    [1, 'Hari ini'],
    [3, '3 hari'],
    [7, '7 hari'],
    [30, '1 bulan'],
];

/**
 * Papan agenda per unit: posisi sekarang + jadwal untuk rentang terpilih
 * (hari ini, 3 hari, 7 hari, atau 1 bulan ke depan). Dipakai di Dashboard & halaman publik.
 */
export default function AgendaBoard({ units, agendas, now, title = 'Agenda pimpinan', className }) {
    const [span, setSpan] = useState(() => {
        try { return Number(localStorage.getItem('board.span')) || 1; } catch { return 1; }
    });
    const choose = (n) => { setSpan(n); try { localStorage.setItem('board.span', String(n)); } catch { /* abaikan */ } };

    const last = addDays(now.date, span - 1);
    const rangeLabel = span === 1
        ? `${fmtDateShort(now.date)} · ${minToHm(now.minutes)} WIB`
        : `${fmtDateShort(now.date)} – ${fmtDateShort(last)}`;

    return (
        <section className={cx('rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm sm:p-6', className)}>
            <div className="mb-3.5 flex flex-wrap items-start justify-between gap-3 sm:mb-5">
                <div className="flex min-w-0 items-start gap-3 px-0.5 sm:px-0">
                    <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 sm:flex"><Icon name="users" className="h-[18px] w-[18px]" /></span>
                    <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold text-gray-900 sm:text-base">{title}</h2>
                        <p className="text-[12.5px] text-gray-500 sm:text-sm">
                            {span === 1 ? 'Posisi terkini setiap pimpinan beserta jadwal hari ini.' : `Posisi terkini beserta jadwal ${SPANS.find(([n]) => n === span)?.[1]} ke depan.`}
                            <span className="block whitespace-nowrap text-gray-400 sm:ml-1 sm:inline">({rangeLabel})</span>
                        </p>
                    </div>
                </div>
                <div className="grid w-full grid-cols-4 rounded-xl border border-gray-200 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto">
                    {SPANS.map(([n, l]) => (
                        <button key={n} type="button" onClick={() => choose(n)}
                            className={cx('rounded-lg px-2 py-1.5 text-[12.5px] font-semibold transition sm:px-3', span === n ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                            {l}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
                {units.map((u) => <UnitCard key={u.id} unit={u} agendas={agendas} now={now} span={span} />)}
            </div>
        </section>
    );
}

function UnitCard({ unit, agendas, now, span }) {
    const todayList = useMemo(() => (unit.official ? agendasOn(agendas, unit.official.id, now.date) : []), [unit, agendas, now.date]);
    const st = statusAt(todayList, now.minutes);
    const empty = st.code === 'kosong';
    const S = STATUS[st.code];
    const cur = !empty && st.current && !st.current.slot.allDay ? st.current.slot : null;
    const progress = cur ? Math.min(100, Math.max(4, ((now.minutes - cur.start) / Math.max(1, cur.end - cur.start)) * 100)) : null;
    const meta = unitMeta(unit);

    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_14px_32px_-16px_rgba(30,64,175,.28)]">
            {/* Kepala kartu */}
            <div className="px-4 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pt-5">
                <div className="relative flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Icon name={meta.icon} className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[15.5px] font-bold leading-tight text-brand-800">{unit.name}</p>
                        <p className="mt-1 text-[12px] leading-snug text-slate-500">{unit.leader_title} · {meta.full}</p>
                    </div>
                </div>
            </div>

            {/* Posisi saat ini */}
            <div className="px-4 sm:px-5">
                <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white py-3 pl-4 pr-3.5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                    <span className={cx('absolute inset-y-0 left-0 w-1', S.bar)} />
                    <div className="flex items-center gap-3">
                        <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center', empty ? 'text-amber-500' : 'text-slate-500')}>
                            <Icon name={S.icon} className="h-5 w-5" strokeWidth={1.6} />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[.08em] text-slate-400">
                                <span className="relative flex h-1.5 w-1.5">
                                    {!empty && <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', S.dot)} />}
                                    <span className={cx('relative inline-flex h-1.5 w-1.5 rounded-full', S.dot)} />
                                </span>
                                Posisi saat ini
                            </p>
                            <p className={cx('mt-0.5 text-[14px] font-semibold leading-snug', empty ? 'text-slate-500' : 'text-slate-900')}>{sayStatus(st)}</p>
                        </div>
                        {cur && <span className="shrink-0 text-right text-[11px] leading-tight text-slate-400">s.d.<b className="block text-[13px] font-semibold text-slate-700 tabular">{minToHm(cur.end)}</b></span>}
                    </div>
                    {progress !== null && (
                        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${progress}%` }} />
                        </div>
                    )}
                </div>
            </div>

            {span === 1
                ? <TodayTimeline list={todayList} st={st} now={now} unit={unit} />
                : <RangeList unit={unit} agendas={agendas} now={now} span={span} />}
        </div>
    );
}

function TodayTimeline({ list, st, now, unit }) {
    const items = list.filter((a) => !isOfficeDay(a));
    const officeDay = list.some(isOfficeDay);
    const next = items.find((a) => !a.slot.allDay && a.slot.start > now.minutes);

    return (
        <>
            <div className="flex-1 px-4 pb-4 pt-3.5 sm:px-5 sm:pt-4">
                <SectionLabel>Jadwal hari ini</SectionLabel>
                {st.code === 'kosong' ? (
                    <Note icon="alert">Jadwal hari ini belum diisi oleh TU {unit.name}.</Note>
                ) : items.length === 0 ? (
                    <Note icon="office">{officeDay ? 'Berada di kantor sepanjang hari, tanpa agenda rapat.' : 'Tidak ada agenda lain hari ini.'}</Note>
                ) : (
                    <AgendaList items={items} date={now.date} nowMin={now.minutes} currentId={st.current?.id} />
                )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:px-5 text-[11.5px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                    <Icon name="calendar" className="h-3.5 w-3.5 text-slate-400" />
                    <b className="font-semibold text-slate-700">{items.length}</b> agenda
                </span>
                {next ? (
                    <span className="inline-flex items-center gap-1.5 text-right">
                        <Icon name="clock" className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                        <span>Berikutnya <b className="font-semibold text-slate-700 tabular">{minToHm(next.slot.start)}</b></span>
                    </span>
                ) : <span className="text-slate-400">Tidak ada agenda berikutnya</span>}
            </div>
        </>
    );
}

function SectionLabel({ children }) {
    return <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[.08em] text-slate-400">{children}</p>;
}

function Note({ icon, children }) {
    return (
        <p className="flex items-center gap-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3.5 py-3 text-[12.5px] text-slate-500">
            <Icon name={icon} className="h-4 w-4 shrink-0 text-slate-400" />{children}
        </p>
    );
}

/** Rentang beberapa hari: semua agenda (termasuk "di kantor seharian") dikelompokkan per tanggal. */
function RangeList({ unit, agendas, now, span }) {
    const days = useMemo(() => {
        if (!unit.official) return [];
        const seen = new Set();
        const out = [];
        for (let i = 0; i < span; i++) {
            const d = addDays(now.date, i);
            // Agenda beberapa hari cukup tampil sekali, di hari pertama yang masuk rentang.
            const list = agendasOn(agendas, unit.official.id, d).filter((a) => !seen.has(a.id));
            list.forEach((a) => seen.add(a.id));
            if (list.length) out.push({ date: d, list });
        }
        return out;
    }, [unit, agendas, now.date, span]);
    const total = days.reduce((n, d) => n + d.list.length, 0);

    return (
        <>
            <div className="scrollbar-thin max-h-[360px] flex-1 space-y-3.5 overflow-y-auto px-4 pb-4 pt-3.5 sm:px-5 sm:pt-4">
                {!days.length && <Note icon="office">Belum ada agenda pada rentang ini.</Note>}
                {days.map(({ date, list }) => {
                    const rel = relativeDay(date, now.date);
                    const [dn, ...rest] = fmtDateShort(date).split(' ');
                    return (
                        <div key={date} className="flex gap-3">
                            <div className={cx('flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-center', date === now.date ? 'bg-brand-600 text-white shadow-[0_6px_14px_-8px_rgba(37,99,235,.8)]' : 'bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-200/70')}>
                                <span className={cx('text-[9.5px] font-semibold uppercase', date === now.date ? 'text-brand-100' : 'text-slate-400')}>{dn.replace(',', '')}</span>
                                <span className="text-[16px] font-bold leading-none tabular">{rest[0]}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="mb-0.5 text-[11px] font-semibold text-slate-400">{rel ?? fmtDateShort(date)}{rel && <span className="font-normal"> · {fmtDateShort(date)}</span>}</p>
                                <AgendaList items={list} date={date} nowMin={date === now.date ? now.minutes : -1} compact />
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="flex items-center gap-1.5 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:px-5 text-[11.5px] text-slate-500">
                <Icon name="calendar" className="h-3.5 w-3.5 text-slate-400" />
                <b className="font-semibold text-slate-700">{total}</b> agenda pada rentang ini
            </div>
        </>
    );
}

/** Daftar agenda: chip jam, kegiatan, dan tempat. Agenda yang sedang berjalan disorot. */
function AgendaList({ items, date, nowMin, currentId, compact }) {
    return (
        <ol className={compact ? 'space-y-1' : 'space-y-1.5'}>
            {items.map((a) => {
                const current = currentId === a.id;
                const done = nowMin >= 0 && !a.slot.allDay && a.slot.end <= nowMin;
                const time = a.slot.allDay ? 'Sehari' : timeLabel(a, date);
                return (
                    <li key={a.id} className={cx('flex items-start gap-3 rounded-xl px-2.5 py-2 transition', current ? 'bg-brand-50/80 ring-1 ring-inset ring-brand-100' : 'hover:bg-slate-50', compact && '-mx-2.5', !compact && '-mx-2.5', done && 'opacity-50')}>
                        <span className={cx('mt-px shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular', current ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600')}>{time}</span>
                        <div className="min-w-0 flex-1">
                            <p className={cx('text-[13.5px] font-semibold leading-snug', done ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-800')}>
                                {a.status === 'cuti' ? 'Cuti' : a.title}
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[12px] text-slate-500">
                                <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', STATUS[a.status].dot)} />
                                <span className="shrink-0">{STATUS[a.status].label}</span>
                                {a.status !== 'cuti' && <><span className="text-slate-300">·</span><span className="inline-flex max-w-full items-start gap-1"><Icon name="pin" className="mt-[3px] h-3 w-3 shrink-0 text-slate-400" /><span>{a.location}</span></span></>}
                                {a.start_date !== a.end_date && <span className="text-slate-400">· {multiDayNote(a)}</span>}
                            </p>
                            {current && <span className="mt-1.5 inline-flex rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-brand-700 ring-1 ring-brand-200">Sedang berlangsung</span>}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
