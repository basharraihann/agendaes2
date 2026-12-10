import { toMin, minToHm, fmtTime, fmtDate } from './time';

// event: kotak agenda bergaya pastel (latar muda + garis tepi berwarna) seperti kalender modern.
// Palet lembut yang mudah dibedakan.
const HEX = { emerald: '#10b981', blue: '#3b82f6', violet: '#8b5cf6', rose: '#f43f5e', amber: '#f59e0b' };
export const STATUS = {
    kantor: { label: 'Di kantor', icon: 'office', hint: 'Di gedung', dot: 'bg-emerald-500', chip: 'border-emerald-200 bg-emerald-50 text-emerald-700', bar: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-800', event: 'bg-emerald-50 border-emerald-200 text-emerald-900', time: 'text-emerald-700', hex: HEX.emerald },
    rapat_luar: { label: 'Rapat luar', icon: 'briefcase', hint: 'Instansi lain', dot: 'bg-blue-500', chip: 'border-blue-200 bg-blue-50 text-blue-700', bar: 'bg-blue-500', soft: 'bg-blue-50 text-blue-800', event: 'bg-blue-50 border-blue-200 text-blue-900', time: 'text-blue-700', hex: HEX.blue },
    dinas_luar: { label: 'Dinas luar', icon: 'plane', hint: 'Luar kota', dot: 'bg-violet-500', chip: 'border-violet-200 bg-violet-50 text-violet-700', bar: 'bg-violet-500', soft: 'bg-violet-50 text-violet-800', event: 'bg-violet-50 border-violet-200 text-violet-900', time: 'text-violet-700', hex: HEX.violet },
    cuti: { label: 'Cuti', icon: 'sun', hint: 'Cuti / libur', dot: 'bg-rose-500', chip: 'border-rose-200 bg-rose-50 text-rose-700', bar: 'bg-rose-500', soft: 'bg-rose-50 text-rose-800', event: 'bg-rose-50 border-rose-200 text-rose-900', time: 'text-rose-700', hex: HEX.rose },
    kosong: { label: 'Belum diisi', icon: 'alert', hint: 'Agenda belum diisi oleh TU', dot: 'bg-amber-500', chip: 'border-amber-200 bg-amber-50 text-amber-700', bar: 'bg-amber-400', soft: 'bg-amber-50 text-amber-800', event: 'bg-white border-dashed border-amber-300 text-amber-700', time: 'text-amber-600', hex: HEX.amber },
};

/** Kalimat posisi pejabat saat ini. */
export function sayStatus(st) {
    const a = st.current;
    switch (st.code) {
        case 'kosong': return 'Belum diisi, posisi belum diketahui';
        case 'rapat_luar': return a ? `Sedang rapat di ${a.location}` : 'Sedang rapat di luar';
        case 'dinas_luar': return a ? `Sedang dinas ke ${a.location}` : 'Sedang dinas luar';
        case 'cuti': return 'Sedang cuti';
        default: return a && !isOfficeDay(a) ? `Di kantor · ${a.title}` : 'Berada di kantor';
    }
}

/** Agenda "Di kantor"/"Kantor" berarti sekadar hadir di kantor, bukan kegiatan yang membuat sibuk. */
export const isOfficePresence = (a) => a.status === 'kantor' && ['di kantor', 'kantor'].includes((a.title ?? '').trim().toLowerCase());
export const isOfficeDay = (a) => isOfficePresence(a) && !a.start_time;

export const isOut = (status) => status === 'rapat_luar' || status === 'dinas_luar' || status === 'cuti';

/** Default durasi agenda yang hanya punya jam mulai. */
const OPEN_END_MINUTES = 120;

export const covers = (a, date) => a.start_date <= date && a.end_date >= date;

/**
 * Rentang menit agenda pada tanggal tertentu.
 * allDay: tidak berjam (atau hari tengah pada agenda beberapa hari).
 */
export function slotOn(a, date) {
    if (!a.start_time) return { allDay: true, start: 0, end: 1440 };
    const start = date === a.start_date ? toMin(a.start_time) : 0;
    let end, openEnd = false;
    if (date === a.end_date || a.start_date === a.end_date) {
        if (a.end_time) end = toMin(a.end_time);
        else { end = Math.min(start + OPEN_END_MINUTES, 1440); openEnd = true; }
    } else end = 1440;
    if (start === 0 && end === 1440) return { allDay: true, start, end };
    return { allDay: false, start, end: Math.max(end, start + 15), openEnd };
}

export function agendasOn(agendas, officialId, date) {
    return agendas
        .filter((a) => a.official_id === officialId && covers(a, date))
        .map((a) => ({ ...a, slot: slotOn(a, date) }))
        .sort((x, y) => (x.slot.allDay === y.slot.allDay ? x.slot.start - y.slot.start : x.slot.allDay ? -1 : 1));
}

/**
 * Status pejabat pada tanggal & menit tertentu, murni dari agenda.
 * - Tidak ada agenda sama sekali → "kosong" (belum diisi), BUKAN di kantor.
 * - Agenda berjam yang sedang berlangsung menang.
 * - Lalu agenda seharian di luar kantor (dinas/cuti/rapat seharian).
 * - Selain itu: di kantor (ada agenda hari itu, dan saat ini tidak sedang di luar).
 */
export function statusAt(list, minutes) {
    if (!list.length) return { code: 'kosong', current: null, next: null };

    const running = list.filter((a) => !a.slot.allDay && a.slot.start <= minutes && minutes < a.slot.end);
    const next = list.find((a) => !a.slot.allDay && a.slot.start > minutes) || null;

    if (running.length) {
        // jika tumpang tindih, yang di luar kantor lebih penting untuk diketahui
        const pick = running.find((a) => isOut(a.status)) || running[running.length - 1];
        return { code: pick.status, current: pick, next };
    }

    const allDayOut = list.find((a) => a.slot.allDay && isOut(a.status));
    if (allDayOut) return { code: allDayOut.status, current: allDayOut, next };

    const allDayOffice = list.find((a) => a.slot.allDay && a.status === 'kantor');
    return { code: 'kantor', current: allDayOffice || null, next, gap: !allDayOffice };
}

export function timeLabel(a, date) {
    const s = a.slot ?? slotOn(a, date);
    if (s.allDay) {
        if (a.start_date !== a.end_date) return 'Seharian';
        return 'Seharian';
    }
    return s.openEnd ? `${minToHm(s.start)}–selesai` : `${minToHm(s.start)}–${minToHm(s.end)}`;
}

export function multiDayNote(a) {
    if (a.start_date === a.end_date) return '';
    const f = (d) => fmtDate(d, { weekday: undefined, year: undefined, month: 'short' });
    return `${f(a.start_date)} s.d. ${f(a.end_date)}`;
}

/* ---------- Cari waktu kumpul ---------- */

function mergeIntervals(list) {
    const s = [...list].sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [a, b] of s) {
        if (out.length && a <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b);
        else out.push([a, b]);
    }
    return out;
}

/** Interval sibuk seorang pejabat pada tanggal tertentu. */
export function busyIntervals(list, { travel = 0 } = {}) {
    const busy = [];
    for (const a of list) {
        if (a.slot.allDay) {
            if (isOut(a.status)) busy.push([0, 1440]);
            continue;
        }
        // "Kantor 09.00–16.00" = ada di kantor pada jam itu, jadi justru tersedia.
        if (isOfficePresence(a)) continue;
        const pad = isOut(a.status) ? travel : 0;
        busy.push([Math.max(0, a.slot.start - pad), Math.min(1440, a.slot.end + pad)]);
    }
    return mergeIntervals(busy);
}

const isFree = (busy, s, e) => !busy.some(([a, b]) => a < e && s < b);

/**
 * people: [{ id, name, list }]
 * Hasil: { windows: [[s,e]...] semua bisa, best: [{start, avail:[..], missing:[..]}], unknown:[nama] }
 */
export function findMeetingSlots(people, { from, to, duration, travel, step = 15 }) {
    const unknown = people.filter((p) => !p.list.length).map((p) => p.name);
    const withBusy = people.map((p) => ({ ...p, busy: busyIntervals(p.list, { travel }) }));

    const allFree = [];
    const scored = [];
    const startAt = Math.ceil(from / step) * step;
    for (let t = startAt; t + duration <= to; t += step) {
        const avail = withBusy.filter((p) => isFree(p.busy, t, t + duration));
        if (avail.length === withBusy.length) allFree.push([t, t + duration]);
        scored.push({ start: t, avail: avail.map((p) => p.name), missing: withBusy.filter((p) => !avail.includes(p)).map((p) => p.name) });
    }

    const windows = mergeIntervals(allFree);
    let best = [];
    if (!windows.length && scored.length) {
        const max = Math.max(...scored.map((s) => s.avail.length));
        if (max > 0) {
            // gabungkan slot berurutan dengan peserta yang sama
            const top = scored.filter((s) => s.avail.length === max);
            for (const s of top) {
                const last = best[best.length - 1];
                if (last && last.end >= s.start && last.missing.join() === s.missing.join()) last.end = s.start + duration;
                else best.push({ ...s, end: s.start + duration });
            }
            best = best.slice(0, 4);
        }
    }
    return { windows, best, unknown };
}

/* ---------- Rekap WhatsApp ---------- */

export function buildWaRecap({ units, agendas, date, generatedAt, fmtClock, title = 'Agenda Karo & Inspektur' }) {
    const lines = [];
    lines.push(`*${title}*`);
    lines.push(`*${fmtDate(date)}*`);
    lines.push('');

    for (const u of units) {
        const name = u.official ? u.official.name : '(pejabat belum diisi)';
        lines.push(`*${u.name}* — ${name}`);
        const list = u.official ? agendasOn(agendas, u.official.id, date) : [];
        if (!list.length) {
            lines.push('_belum diisi_');
        } else {
            for (const a of list) {
                if (a.slot.allDay && isOfficeDay(a)) {
                    lines.push('• Di kantor seharian');
                    continue;
                }
                const time = a.slot.allDay ? 'Seharian' : timeLabel(a, date);
                const range = a.start_date !== a.end_date ? ` (${multiDayNote(a)})` : '';
                const status = STATUS[a.status]?.label ?? a.status;
                const title = a.status === 'cuti' ? 'Cuti' : `${a.title} — ${a.location}`;
                lines.push(`• ${time}: ${title} [${status}]${range}`);
            }
        }
        lines.push('');
    }
    lines.push(`_Berdasarkan agenda yang diisi oleh TU, bukan data absensi. Diperbarui ${fmtClock(generatedAt)} WIB._`);
    return lines.join('\n');
}

export { fmtTime };
