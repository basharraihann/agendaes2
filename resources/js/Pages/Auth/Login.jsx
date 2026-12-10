import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Button, Req, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100';
const UNITS = ['Inspektorat', 'Biro KBMN', 'Biro UHM', 'Biro SDMO', 'Biro HKS', 'Biro MKDI'];

export default function Login() {
    const form = useForm({ username: '', password: '', remember: true });
    const [show, setShow] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <div className="min-h-screen bg-white lg:bg-slate-100 lg:p-4">
            <Head title="Masuk" />
            <div className="grid min-h-screen bg-white lg:min-h-[calc(100vh-2rem)] lg:grid-cols-[1fr_1.08fr] lg:gap-3 lg:rounded-[28px] lg:p-3 lg:shadow-sm">

                {/* Kiri: form masuk */}
                <main className="flex flex-col px-6 py-8 sm:px-10 lg:px-14 lg:py-6">
                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-10 w-auto self-start" />

                    <div className="mx-auto my-auto w-full max-w-sm py-10 lg:py-4">
                        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Selamat datang</h1>
                        <p className="mt-1.5 text-sm text-slate-500">Silakan masuk untuk mengelola agenda pimpinan unit Anda. Khusus untuk TU unit dan administrator.</p>

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <label className="block">
                                <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Nama pengguna<Req /></span>
                                <span className="relative block">
                                    <Icon name="users" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input className={inputCls} autoFocus autoCapitalize="none" autoComplete="username" placeholder="mis. tu-mkdi"
                                        value={form.data.username} onChange={(e) => form.setData('username', e.target.value.toLowerCase())} />
                                </span>
                                {form.errors.username && <span className="mt-1.5 block text-[12.5px] text-red-600">{form.errors.username}</span>}
                            </label>

                            <label className="block">
                                <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Kata sandi<Req /></span>
                                <span className="relative block">
                                    <Icon name="shield" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input type={show ? 'text' : 'password'} className={cx(inputCls, 'pr-11')} autoComplete="current-password" placeholder="Kata sandi"
                                        value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                                    <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
                                        <Icon name="eye" className="h-4 w-4" />
                                    </button>
                                </span>
                                {form.errors.password && <span className="mt-1.5 block text-[12.5px] text-red-600">{form.errors.password}</span>}
                            </label>

                            <label className="flex items-center gap-2 text-[13px] text-slate-600">
                                <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.data.remember}
                                    onChange={(e) => form.setData('remember', e.target.checked)} />
                                Ingat saya di perangkat ini
                            </label>

                            <Button type="submit" size="lg" className="w-full bg-brand-600 hover:bg-brand-700" disabled={form.processing}>
                                {form.processing ? 'Memproses…' : 'Masuk'}
                            </Button>
                        </form>

                        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                            <span className="h-px flex-1 bg-slate-200" />atau<span className="h-px flex-1 bg-slate-200" />
                        </div>

                        <Link href="/" className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-brand-200 hover:shadow-sm">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="eye" className="h-5 w-5" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-slate-800">Lihat agenda tanpa masuk akun</span>
                                <span className="block text-[12px] text-slate-500">Posisi dan jadwal seluruh pimpinan</span>
                            </span>
                            <Icon name="right" className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                        </Link>
                    </div>

                    <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} Sekretariat Kementerian Koordinator Bidang Pangan</p>
                </main>

                {/* Kanan: panel biru + cuplikan aplikasi */}
                <aside className="relative hidden flex-col overflow-hidden rounded-[22px] bg-brand-600 px-10 pt-14 text-white lg:flex xl:px-14 [@media(max-height:860px)]:pt-9">
                    <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-brand-400/30 blur-3xl" />

                    <div className="login-copy relative max-w-lg">
                        <p className="text-xs font-semibold uppercase tracking-[.18em] text-brand-100">Sekretariat Kemenko Pangan</p>
                        <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight xl:text-[34px]">Pemantauan agenda pimpinan dalam satu layar</h2>
                        <p className="mt-3 text-[14px] leading-relaxed text-brand-100">Waktu, jadwal, dan tempat kegiatan Kepala Biro dan Inspektur tersaji secara ringkas. Diisi oleh TU unit dan dapat dipantau oleh Sekretaris Kementerian kapan saja.</p>
                    </div>

                    <FitPreview />

                    <div className="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/15 py-6 text-[13px] font-semibold text-white/60 [@media(max-height:860px)]:py-4">
                        {UNITS.map((u) => <span key={u}>{u}</span>)}
                    </div>
                </aside>
            </div>
        </div>
    );
}

/* ---------- Cuplikan aplikasi (ilustrasi, bukan data sungguhan) ---------- */

const DAYS = [['Sen', 7], ['Sel', 8], ['Rab', 9], ['Kam', 10], ['Jum', 11]];
const HOURS = ['08', '10', '12', '14'];
// [kolom hari, jam mulai, durasi jam, judul, warna]
const EVENTS = [
    [0, 8.5, 1.5, 'Rapat koordinasi', 'border-emerald-500 bg-emerald-50 text-emerald-800'],
    [1, 10, 2, 'Rapat RPP', 'border-blue-500 bg-blue-50 text-blue-800'],
    [2, 8, 6, 'Kunjungan kerja', 'border-violet-500 bg-violet-50 text-violet-800'],
    [3, 9, 2, 'Rapat data pangan', 'border-blue-500 bg-blue-50 text-blue-800'],
    [3, 13, 1, 'Audiensi', 'border-emerald-500 bg-emerald-50 text-emerald-800'],
    [4, 8, 6, 'Cuti', 'border-rose-400 bg-rose-50 text-rose-700'],
];
const STATUSES = [['briefcase', 'Rapat luar', true], ['office', 'Di kantor'], ['plane', 'Dinas luar'], ['sun', 'Cuti']];

// Ukuran asli cuplikan (px). Diperbesar/diperkecil utuh supaya proporsinya tidak berubah.
const PREVIEW_W = 640;
const PREVIEW_H = 400;

/** Mengisi ruang kosong di panel biru: skala cuplikan dihitung dari ruang yang tersedia. */
function FitPreview() {
    const box = useRef(null);
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const el = box.current;
        if (!el) return undefined;
        const fit = () => {
            const { width, height } = el.getBoundingClientRect();
            setScale(Math.max(0.45, Math.min(width / PREVIEW_W, (height - 48) / PREVIEW_H, 1.35)));
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    return (
        <div ref={box} className="relative min-h-[220px] flex-1">
            <div className="absolute inset-0 flex items-center justify-center py-5">
                <div style={{ zoom: scale }}>
                    <AppPreview />
                </div>
            </div>
        </div>
    );
}

function AppPreview() {
    return (
        <div className="relative" style={{ width: PREVIEW_W, height: PREVIEW_H }}>
            {/* Kalender minggu */}
            <div className="w-[86%] rounded-2xl bg-white p-4 text-slate-800 shadow-[0_24px_60px_-20px_rgba(15,23,42,.5)]">
                <div className="mb-3 flex items-center justify-between">
                    <div>
                        <p className="text-[13px] font-bold">Kalender agenda</p>
                        <p className="text-[10px] text-slate-400">7 – 11 Desember 2026</p>
                    </div>
                    <div className="flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-semibold text-slate-500">
                        <span className="px-2 py-1">Hari</span>
                        <span className="rounded-md bg-accent-600 px-2 py-1 text-white">Minggu</span>
                        <span className="px-2 py-1">Bulan</span>
                    </div>
                </div>
                <div className="grid grid-cols-[30px_repeat(5,1fr)] gap-x-1.5">
                    <span />
                    {DAYS.map(([d, n]) => (
                        <div key={d} className="pb-1.5 text-center">
                            <p className="text-[9px] font-semibold uppercase text-slate-400">{d}</p>
                            <p className={cx('mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold', n === 9 ? 'bg-brand-600 text-white' : 'text-slate-700')}>{n}</p>
                        </div>
                    ))}
                    <div className="relative h-52">
                        {HOURS.map((h, i) => <span key={h} className="absolute right-1 -translate-y-1/2 text-[9px] text-slate-400" style={{ top: `${(i * 2 / 6) * 100}%` }}>{h}.00</span>)}
                    </div>
                    {DAYS.map(([d], col) => (
                        <div key={d} className="relative h-52 rounded-md bg-[repeating-linear-gradient(to_bottom,#f1f5f9_0,#f1f5f9_1px,transparent_1px,transparent_33.33%)]">
                            {EVENTS.filter((e) => e[0] === col).map(([, start, dur, title, color]) => (
                                <div key={title} className={cx('absolute inset-x-0.5 overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-[9.5px] font-semibold leading-tight', color)}
                                    style={{ top: `${((start - 8) / 6) * 100}%`, height: `calc(${(dur / 6) * 100}% - 3px)` }}>
                                    {title}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Status sekarang */}
            <div className="absolute bottom-8 -left-3 flex items-center gap-2.5 rounded-xl bg-white py-2 pl-2 pr-3.5 text-slate-800 shadow-xl">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><Icon name="office" className="h-4 w-4" /></span>
                <span className="leading-tight">
                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">Sekarang</span>
                    <span className="block text-[12px] font-bold">4 dari 6 di kantor</span>
                </span>
            </div>

            {/* Form tambah agenda */}
            <div className="absolute bottom-0 right-0 w-[50%] rounded-2xl bg-white p-3.5 text-slate-800 shadow-[0_24px_60px_-16px_rgba(15,23,42,.55)]">
                <div className="mb-2.5 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-600"><Icon name="plus" className="h-3.5 w-3.5" strokeWidth={2.5} /></span>
                    <p className="text-[12px] font-bold">Tambah agenda</p>
                </div>
                <div className="grid grid-cols-4 gap-1">
                    {STATUSES.map(([icon, label, on]) => (
                        <span key={label} className={cx('flex flex-col items-center gap-0.5 rounded-lg border py-1.5 text-[8.5px] font-semibold', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-500')}>
                            <Icon name={icon} className="h-3.5 w-3.5" />{label}
                        </span>
                    ))}
                </div>
                <div className="mt-2 space-y-1.5 text-[10.5px]">
                    <Field icon="text" label="Kegiatan">Rapat koordinasi data pangan</Field>
                    <div className="grid grid-cols-2 gap-1.5">
                        <Field icon="calendar" label="Jadwal">Kam, 10 Des</Field>
                        <Field icon="clock" label="Waktu">09.00–11.00</Field>
                    </div>
                    <Field icon="pin" label="Tempat">Bappenas, Jakarta</Field>
                </div>
                <div className="mt-2.5 rounded-lg bg-brand-600 py-1.5 text-center text-[11px] font-semibold text-white">Simpan agenda</div>
            </div>
        </div>
    );
}

function Field({ icon, label, children }) {
    return (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5">
            <Icon name={icon} className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="min-w-0 leading-tight">
                <span className="block text-[8.5px] text-slate-400">{label}</span>
                <span className="block truncate font-semibold">{children}</span>
            </span>
        </div>
    );
}
