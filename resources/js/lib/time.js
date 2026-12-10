// Semua perhitungan jam memakai zona Asia/Jakarta, apa pun zona perangkatnya.
export const TZ = 'Asia/Jakarta';

const partsFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** { date: 'YYYY-MM-DD', minutes: menit sejak 00.00 } untuk saat ini di WIB. */
export function nowWib(d = new Date()) {
    const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export const toMin = (t) => {
    if (!t) return null;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
};

export const minToHm = (m) => {
    const h = Math.floor(m / 60), mm = m % 60;
    return `${String(h).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
};

/** "09:30" → "09.30" (gaya penulisan jam Indonesia). */
export const fmtTime = (t) => (t ? t.slice(0, 5).replace(':', '.') : '');

const utc = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
};

export const addDays = (s, n) => {
    const d = utc(s);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
};

export const dayDiff = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);

export const fmtDate = (s, opts = {}) =>
    utc(s).toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', ...opts });

export const fmtDateShort = (s) => utc(s).toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });

export const fmtClock = (iso) =>
    new Date(iso).toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(':', '.');

export function relativeDay(s, today) {
    const diff = dayDiff(today, s);
    if (diff === 0) return 'Hari ini';
    if (diff === 1) return 'Besok';
    if (diff === -1) return 'Kemarin';
    if (diff === 2) return 'Lusa';
    return null;
}
