import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { cx } from '../Components/ui';
import { Avatar, ProfileModal } from '../Components/ProfilePhoto';
import { unitMeta } from '../lib/units';
import Icon from '../Components/Icon';
import { ConfirmHost } from '../Components/confirm';
import AppTools from '../Components/AppTools';
import InstallButton from '../Components/InstallButton';

const ROLE_LABEL = { admin: 'Administrator', viewer: 'Pemantau', tu: 'Tata Usaha', sesmenko: 'TU Sesmenko' };

function navGroups(user) {
    const agenda = [
        { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { href: '/kalender', label: 'Kalender', icon: 'calendar' },
        { href: '/riwayat', label: 'Riwayat perubahan', icon: 'history' },
        { href: '/tv', label: 'Mode layar TV', icon: 'tv', external: true },
    ];
    const groups = [{ label: null, items: agenda.slice(0, 1) }, { label: 'Agenda', items: agenda.slice(1) }];
    if (user?.role === 'admin') {
        groups.push({ label: 'Master Data', items: [
            { href: '/admin/unit', label: 'Unit & Pejabat', icon: 'building' },
            { href: '/admin/akun', label: 'Manajemen Akun', icon: 'users' },
        ] });
    }
    return groups;
}

const isActive = (url, href) => url === href || url.startsWith(`${href}?`) || url.startsWith(`${href}/`);

export default function AppLayout({ children }) {
    const { auth, flash } = usePage().props;
    const url = usePage().url;
    const user = auth.user;
    const groups = navGroups(user);
    const [toast, setToast] = useState(null);
    const [open, setOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(() => {
        try { return localStorage.getItem('sidebarCollapsed') === 'true'; } catch { return false; }
    });
    const toggleCollapsed = () => setCollapsed((v) => { try { localStorage.setItem('sidebarCollapsed', String(!v)); } catch { /* abaikan */ } return !v; });

    useEffect(() => {
        const msg = flash?.success || flash?.error;
        if (!msg) return;
        setToast({ msg, error: !!flash.error });
        const t = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(t);
    }, [flash]);
    useEffect(() => setOpen(false), [url]);

    const wide = open || !collapsed; // label menu tampil?

    const link = 'group/link relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3.5 py-1.5 text-[13.5px] font-medium transition-colors duration-150';
    const tile = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150';

    // Navigasi bawah (HP)
    const bottom = [
        { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { href: '/kalender', label: 'Kalender', icon: 'calendar' },
        ...(user?.role === 'admin' ? [{ href: '/admin/unit', label: 'Unit', icon: 'building' }] : []),
    ];

    return (
        <div className="flex min-h-screen bg-canvas">
            <ConfirmHost />
            <ProfileModal user={user} open={profileOpen} onClose={() => setProfileOpen(false)} />
            {/* Sidebar */}
            <aside className={cx('fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200/80 bg-gradient-to-b from-white via-white to-slate-50 shadow-[4px_0_24px_-12px_rgba(15,23,42,.12)] transition-[width,transform] duration-300 ease-[cubic-bezier(.4,0,.2,1)] will-change-transform',
                open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0', collapsed ? 'lg:w-20' : 'lg:w-60')}>
                <button onClick={toggleCollapsed} aria-label="Lipat / buka sidebar"
                    className="absolute -right-3 top-1/2 z-50 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-md transition hover:border-brand-200 hover:text-brand-600 lg:flex">
                    <Icon name="left" className={cx('h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)]', collapsed && 'rotate-180')} strokeWidth={2.5} />
                </button>

                <div className="flex h-full flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-5 pt-4 lg:hidden">
                        <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Menu</span>
                        <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="Tutup menu"><Icon name="close" /></button>
                    </div>

                    {/* Profil singkat */}
                    <div className="px-3 pt-4">
                        <button type="button" onClick={() => setProfileOpen(true)} title={`${user?.name} · ubah foto profil`}
                            className={cx('group/profile flex w-full items-center gap-3 overflow-hidden rounded-2xl border py-[5px] pl-[5px] pr-2.5 text-left transition-colors duration-300 ease-[cubic-bezier(.4,0,.2,1)] hover:border-brand-200 hover:bg-brand-50/40', wide ? 'border-slate-200/80 bg-white' : 'border-transparent bg-transparent')}>
                            <span className="relative shrink-0">
                                <Avatar user={user} />
                                <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-slate-500 shadow ring-1 ring-slate-200 transition group-hover/profile:text-brand-600">
                                    <Icon name="edit" className="h-2.5 w-2.5" strokeWidth={2.4} />
                                </span>
                            </span>
                            {(
                                <span className={cx('min-w-0 shrink-0 overflow-hidden transition-[max-width,opacity] duration-300 ease-[cubic-bezier(.4,0,.2,1)]', wide ? 'max-w-[140px] opacity-100' : 'max-w-0 opacity-0')}>
                                  <span className="block w-[140px]">
                                    <span className="block truncate text-[13.5px] font-semibold leading-tight text-slate-900">{user?.name}</span>
                                    <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-slate-500">{user?.unit ? unitMeta(user.unit).full : ROLE_LABEL[user?.role]}</span>
                                  </span>
                                </span>
                            )}
                        </button>
                    </div>

                    <nav className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-2 pt-3">
                        {groups.map((g, gi) => (
                            <div key={gi} className={gi ? 'pt-3' : ''}>
                                {g.label && (
                                    <div className="relative mb-0.5 h-6">
                                        <p className={cx('absolute inset-0 flex items-center gap-2 whitespace-nowrap px-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500 transition-opacity duration-300 ease-[cubic-bezier(.4,0,.2,1)]', wide ? 'opacity-100' : 'opacity-0')}>
                                            <span>{g.label}</span><span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                                        </p>
                                        <span className={cx('absolute inset-x-3 top-1/2 border-t border-slate-200 transition-opacity duration-300 ease-[cubic-bezier(.4,0,.2,1)]', wide ? 'opacity-0' : 'opacity-100')} />
                                    </div>
                                )}
                                <div className="space-y-0.5">
                                    {g.items.map((it) => {
                                        const act = isActive(url, it.href);
                                        return (
                                            <Link key={it.href} href={it.href} title={!wide ? it.label : undefined} aria-current={act ? 'page' : undefined}
                                                {...(it.external ? { as: 'a', target: '_blank', rel: 'noopener' } : {})}
                                                onClick={it.external ? (e) => { e.preventDefault(); window.open(it.href, '_blank', 'noopener'); } : undefined}
                                                className={cx(link, act ? 'bg-brand-gradient text-white shadow-md shadow-blue-600/25' : 'text-slate-800 hover:bg-slate-100 hover:text-slate-950')}>
                                                <span className={cx(tile, act ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700 group-hover/link:bg-brand-50 group-hover/link:text-brand-600')}>
                                                    <Icon name={it.icon} className="h-[17px] w-[17px]" strokeWidth={1.6} />
                                                </span>
                                                <span className={cx('overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-[cubic-bezier(.4,0,.2,1)]', wide ? 'max-w-[11rem] opacity-100' : 'max-w-0 opacity-0')}>{it.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>

                    <AppTools wide={wide} />

                    <div className="border-t border-slate-200/80 bg-white/60 px-3 pb-4 pt-3">
                        <button onClick={() => router.post('/logout')} title={!wide ? 'Keluar' : undefined}
                            className={cx(link, 'text-slate-800 hover:bg-red-50 hover:text-red-600')}>
                            <span className={cx(tile, 'bg-slate-100 text-slate-700 group-hover/link:bg-red-100 group-hover/link:text-red-600')}>
                                <Icon name="logout" className="h-[17px] w-[17px]" strokeWidth={1.6} />
                            </span>
                            <span className={cx('overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-[cubic-bezier(.4,0,.2,1)]', wide ? 'max-w-[11rem] opacity-100' : 'max-w-0 opacity-0')}>Keluar</span>
                        </button>
                    </div>
                </div>
            </aside>

            <div onClick={() => setOpen(false)} className={cx('fixed inset-0 z-30 bg-black/40 transition-opacity duration-300 ease-[cubic-bezier(.4,0,.2,1)] lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} />

            <div className={cx('flex min-w-0 flex-1 flex-col transition-[margin] duration-300 ease-[cubic-bezier(.4,0,.2,1)]', collapsed ? 'lg:ml-20' : 'lg:ml-60')}>
                {/* Bar atas */}
                <div className="sticky top-0 z-20 flex min-h-[60px] items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:min-h-16 lg:px-8">
                    <button onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Buka menu"><Icon name="menu" /></button>
                    <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
                        <img src="/images/logo-kemenko.webp" alt="Kementerian Koordinator Bidang Pangan Republik Indonesia" className="h-8 w-auto shrink-0 sm:h-9" />
                    </Link>
                    <span className="flex-1" />
                    <InstallButton compact />
                    <button type="button" onClick={() => setProfileOpen(true)} title="Ubah foto profil" className="rounded-full transition hover:opacity-90" aria-label="Ubah foto profil">
                        <Avatar user={user} size="sm" />
                    </button>
                </div>

                <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-24 pt-3.5 sm:px-6 sm:pt-5 lg:px-8 lg:pb-10 lg:pt-7">{children}</main>
            </div>

            {/* Navigasi bawah (HP) */}
            <nav className="fixed inset-x-0 bottom-0 z-20 grid h-16 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(15,23,42,.18)] backdrop-blur lg:hidden"
                style={{ gridTemplateColumns: `repeat(${bottom.length + 1}, minmax(0,1fr))` }}>
                {bottom.map((b) => {
                    const act = isActive(url, b.href);
                    return (
                        <Link key={b.href} href={b.href} className={cx('relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold', act ? 'text-brand-600' : 'text-slate-400')}>
                            {act && <span className="absolute top-0 h-[3px] w-6 rounded-b bg-brand-600" />}
                            <Icon name={b.icon} className="h-[22px] w-[22px]" />{b.label}
                        </Link>
                    );
                })}
                <button onClick={() => setOpen(true)} className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-400">
                    <Icon name="menu" className="h-[22px] w-[22px]" />Menu
                </button>
            </nav>

            {/* Toast pojok kanan atas */}
            {toast && (
                <div className="fixed right-4 top-4 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-white px-4 py-3 shadow-[0_10px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)]">
                    <span className={cx('flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full', toast.error ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600')}>
                        <Icon name={toast.error ? 'close' : 'check'} className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </span>
                    <span className="text-sm font-medium text-gray-800">{toast.msg}</span>
                </div>
            )}
        </div>
    );
}
