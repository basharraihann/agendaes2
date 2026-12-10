import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Button, Req, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';

const inputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50/70 py-[clamp(9px,calc(9px+(100svh-760px)*.019),10.5px)] pl-10 pr-3 text-[13.5px] focus:bg-white lg:bg-white lg:py-2 lg:text-[13.5px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100';
const UNITS = ['Inspektorat', 'Biro KBMN', 'Biro UHM', 'Biro SDMO', 'Biro HKS', 'Biro MKDI'];

export default function Login() {
    const form = useForm({ username: '', password: '', remember: true });
    const [show, setShow] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <div className="min-h-screen bg-white lg:h-screen lg:bg-slate-50 lg:min-h-0 lg:overflow-hidden">
            <Head title="Masuk" />
            <div className="grid min-h-screen lg:h-full lg:min-h-0 lg:grid-cols-[1fr_1.08fr] lg:gap-4 lg:p-4">

                {/* Kiri: form masuk */}
                <main className="no-scrollbar relative flex flex-col lg:min-h-0 lg:overflow-y-auto lg:px-10 lg:py-4 [@media(max-height:640px)]:lg:py-2">
                    {/* Pola titik halus (desktop) */}
                    <div className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(#dbe3ee_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] lg:block" />
                    <div className="pointer-events-none absolute -left-24 top-1/3 hidden h-72 w-72 rounded-full bg-brand-100/70 blur-3xl lg:block" />

                    <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="relative hidden h-9 w-auto shrink-0 self-start lg:block" />

                    <MobileHero />

                    <div className="relative z-10 mx-auto -mt-6 w-full max-w-md px-4 lg:my-auto lg:max-w-[23.5rem] lg:px-0 lg:py-3">
                      <div className="rounded-[26px] bg-white shadow-[0_24px_48px_-28px_rgba(15,23,42,.45),0_2px_6px_-2px_rgba(15,23,42,.06)] ring-1 ring-slate-200/60 p-[clamp(20px,calc(20px+(100svh-760px)*.05),24px)] lg:rounded-3xl lg:p-6 [@media(max-height:760px)]:lg:p-5">
                        <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient lg:h-10 lg:w-10 text-white shadow-md shadow-blue-600/25">
                                <Icon name="calendar" className="h-[18px] w-[18px]" />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-[18px] font-bold leading-tight tracking-tight text-slate-900 lg:text-[21px]">Selamat datang</h1>
                                <p className="text-[12px] text-slate-500">Masuk untuk mengelola agenda unit Anda</p>
                            </div>
                        </div>
                        
                        <form onSubmit={submit} className="mt-[clamp(16px,calc(16px+(100svh-760px)*.05),20px)] space-y-[clamp(12px,calc(12px+(100svh-760px)*.038),15px)] lg:mt-5 lg:space-y-3">
                            <label className="block">
                                <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Nama pengguna<Req /></span>
                                <span className="relative block">
                                    <Icon name="users" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input className={inputCls} autoFocus autoCapitalize="none" autoComplete="username" placeholder="mis. tu-mkdi"
                                        value={form.data.username} onChange={(e) => form.setData('username', e.target.value.toLowerCase())} />
                                </span>
                                {form.errors.username && <span className="mt-1.5 block text-[12.5px] text-red-600">{form.errors.username}</span>}
                            </label>

                            <label className="block">
                                <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Kata sandi<Req /></span>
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

                            <Button type="submit" size="lg" className="h-[clamp(44px,calc(44px+(100svh-760px)*.038),47px)] w-full rounded-xl bg-brand-600 lg:h-11 text-[15px] shadow-md shadow-blue-600/20 hover:bg-brand-700" disabled={form.processing}>
                                {form.processing ? 'Memproses…' : 'Masuk'}
                            </Button>
                        </form>

                        <div className="my-[clamp(14px,calc(14px+(100svh-760px)*.038),17px)] flex items-center gap-3 text-[11.5px] text-slate-400 lg:my-3.5">
                            <span className="h-px flex-1 bg-slate-200" />atau<span className="h-px flex-1 bg-slate-200" />
                        </div>

                        <Link href="/" className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-[clamp(10px,calc(10px+(100svh-760px)*.0125),11px)] transition hover:border-brand-200 lg:p-2.5 hover:bg-white hover:shadow-sm">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="eye" className="h-[18px] w-[18px]" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[13px] font-semibold text-slate-800">Lihat agenda tanpa masuk akun</span>
                                <span className="hidden text-[11.5px] text-slate-500 lg:block">Posisi dan jadwal seluruh Eselon 2</span>
                            </span>
                            <Icon name="right" className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                        </Link>
                      </div>

                        <p className="mt-4 hidden items-center justify-center gap-1.5 text-[11.5px] text-slate-400 lg:flex [@media(max-height:760px)]:lg:hidden">
                            <Icon name="shield" className="h-3.5 w-3.5" />Akses aman, hanya untuk akun terdaftar
                        </p>
                    </div>

                    <p className="relative mt-auto shrink-0 px-6 pb-2 pt-2 text-center text-[11px] text-slate-400 lg:p-0">© {new Date().getFullYear()} Sekretariat Kementerian Koordinator Bidang Pangan</p>
                </main>

                {/* Kanan: panel biru + cuplikan aplikasi */}
                <aside className="relative hidden flex-col overflow-hidden rounded-3xl bg-navy px-10 pt-11 text-white lg:flex xl:px-12 [@media(max-height:860px)]:pt-8">
                    <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-brand-400/30 blur-3xl" />

                    <div className="login-copy relative max-w-lg">
                        <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-brand-100">Sekretariat Kemenko Pangan</p>
                        <h2 className="mt-2.5 text-[25px] font-semibold leading-tight tracking-tight [text-wrap:balance] xl:text-[28px]">Pemantauan agenda Eselon 2 dalam satu layar</h2>
                        <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-brand-100">Waktu, jadwal, dan tempat kegiatan Kepala Biro dan Inspektur tersaji secara ringkas. Diisi oleh TU unit dan dapat dipantau oleh Sekretaris Kementerian kapan saja.</p>
                    </div>

                    <FitPreview />

                    <div className="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/15 py-5 text-[12px] font-semibold text-white/55 [@media(max-height:860px)]:py-3.5">
                        {UNITS.map((u) => <span key={u}>{u}</span>)}
                    </div>
                </aside>
            </div>
        </div>
    );
}

/* ---------- Kepala di HP/tablet: logo, judul, cuplikan aplikasi kecil (ilustrasi) ---------- */

function MobileHero() {
    const [clock, setClock] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setClock(new Date()), 30000);
        return () => clearInterval(t);
    }, []);
    const time = clock.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

    return (
        <div className="relative overflow-hidden rounded-b-[28px] bg-navy px-5 pb-8 pt-4 text-white sm:px-8 lg:hidden">
            {/* Hiasan latar: garis kisi halus + cahaya lembut */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-sky-400/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-sky-300/20 blur-3xl" />

            <div className="relative mx-auto max-w-md">
                <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex rounded-lg bg-white px-2 py-1 shadow-sm">
                        <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-5 w-auto" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white/85 ring-1 ring-inset ring-white/15">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />{time} WIB
                    </span>
                </div>

                <p className="mt-4 text-[9.5px] font-semibold uppercase tracking-[.2em] text-sky-200/90">Sekretariat Kemenko Pangan</p>
                <h2 className="mt-1 text-[18px] font-semibold leading-[1.25] tracking-tight">Posisi &amp; jadwal Eselon 2<br />dalam satu layar</h2>

                <HeroShots />
            </div>
        </div>
    );
}

/** Cuplikan aplikasi (kalender kecil, form tambah agenda, status sekarang) diperkecil mengikuti lebar layar HP. */
function HeroShots() {
    const box = useRef(null);
    const [scale, setScale] = useState(0.5);
    useEffect(() => {
        const el = box.current;
        if (!el) return undefined;
        const fit = () => setScale(Math.min((el.clientWidth - 6) / PREVIEW_W, 0.52));
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return (
        <div ref={box} className="pointer-events-none mt-3 flex justify-center pl-1.5" aria-hidden="true" style={{ height: PREVIEW_H_SM * scale }}>
            <Scaled scale={scale} w={PREVIEW_W} h={PREVIEW_H_SM}><AppPreview small /></Scaled>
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
const PREVIEW_H_SM = 290; // versi HP: kalender lebih kecil

/** Mengisi ruang kosong di panel biru: skala cuplikan dihitung dari ruang yang tersedia. */
function FitPreview() {
    const box = useRef(null);
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const el = box.current;
        if (!el) return undefined;
        const fit = () => {
            const { width, height } = el.getBoundingClientRect();
            setScale(Math.max(0.45, Math.min((width * 0.88) / PREVIEW_W, (height - 64) / PREVIEW_H, 1.05)));
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    return (
        <div ref={box} className="relative min-h-[220px] flex-1">
            <div className="absolute inset-0 flex items-center justify-center py-5">
                <Scaled scale={scale} w={PREVIEW_W} h={PREVIEW_H}><AppPreview /></Scaled>
            </div>
        </div>
    );
}

/**
 * Memperkecil isi secara utuh dengan transform (bukan CSS zoom):
 * Safari iPhone tidak ikut mengecilkan teks bila memakai zoom, sehingga tulisan jadi besar dan bertabrakan.
 */
function Scaled({ scale, w, h, children }) {
    return (
        <div className="relative shrink-0" style={{ width: w * scale, height: h * scale }}>
            <div className="absolute left-0 top-0 origin-top-left [-webkit-text-size-adjust:100%] [text-size-adjust:100%]" style={{ width: w, height: h, transform: `scale(${scale})` }}>
                {children}
            </div>
        </div>
    );
}

function AppPreview({ small = false }) {
    const calH = small ? 'h-32' : 'h-52';
    return (
        <div className="relative" style={{ width: PREVIEW_W, height: small ? PREVIEW_H_SM : PREVIEW_H }}>
            {/* Kalender minggu (di HP dibuat lebih kecil) */}
            <div className={cx('rounded-2xl bg-white text-slate-800 shadow-[0_24px_60px_-20px_rgba(15,23,42,.5)]', small ? 'w-[62%] p-3' : 'w-[86%] p-4')}>
                <div className={cx('flex items-center justify-between', small ? 'mb-2' : 'mb-3')}>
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
                    <div className={cx('relative', calH)}>
                        {HOURS.map((h, i) => <span key={h} className="absolute right-1 -translate-y-1/2 text-[9px] text-slate-400" style={{ top: `${(i * 2 / 6) * 100}%` }}>{h}.00</span>)}
                    </div>
                    {DAYS.map(([d], col) => (
                        <div key={d} className={cx('relative rounded-md bg-[repeating-linear-gradient(to_bottom,#f1f5f9_0,#f1f5f9_1px,transparent_1px,transparent_33.33%)]', calH)}>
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
            <div className={cx('absolute -left-3 flex items-center gap-2.5 rounded-xl bg-white py-2 pl-2 pr-3.5 text-slate-800 shadow-xl', small ? 'top-[212px]' : 'bottom-8')}>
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
