import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { confirmDialog } from '../../Components/confirm';
import { Modal, Req, UnitIcon, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import { Avatar } from '../../Components/ProfilePhoto';
import { AdminHeader, FormSection, ModalFooter, PrimaryButton, SearchInput, Switch, TextField } from '../../Components/admin';

// Tampilan & keterangan tiap peran.
const ROLE = {
    admin: { label: 'Administrator', icon: 'settings', badge: 'bg-slate-900 text-white ring-slate-900', hint: 'Mengelola unit, pejabat, dan akun.' },
    sesmenko: { label: 'TU Sesmenko', icon: 'users', badge: 'bg-violet-50 text-violet-700 ring-violet-200', hint: 'Menjadwalkan rapat lintas unit.' },
    viewer: { label: 'Pemantau', icon: 'eye', badge: 'bg-sky-50 text-sky-700 ring-sky-200', hint: 'Hanya melihat dashboard & kalender.' },
    tu: { label: 'TU unit', icon: 'edit', badge: 'bg-brand-50 text-brand-700 ring-brand-200', hint: 'Mengisi agenda Eselon 2 unitnya.' },
};
const roleOf = (k) => ROLE[k] ?? { label: k, icon: 'users', badge: 'bg-slate-100 text-slate-600 ring-slate-200', hint: '' };

export default function Users({ users, units, roles }) {
    const me = usePage().props.auth.user;
    const [editing, setEditing] = useState(null);
    const [q, setQ] = useState('');
    const [role, setRole] = useState('all');

    const unitById = useMemo(() => Object.fromEntries(units.map((u) => [u.id, u])), [units]);
    const shown = useMemo(() => {
        const s = q.trim().toLowerCase();
        return users.filter((u) => (role === 'all' || u.role === role)
            && (!s || [u.name, u.username, u.unit_name].some((v) => v?.toLowerCase().includes(s))));
    }, [users, q, role]);

    const count = (k) => users.filter((u) => u.role === k).length;
    const stats = [
        { label: 'Total akun', value: users.length, icon: 'users' },
        { label: 'Akun aktif', value: users.filter((u) => u.active).length, icon: 'check', tone: 'bg-emerald-50 text-emerald-600' },
        { label: 'TU unit', value: count('tu'), icon: 'edit', tone: 'bg-brand-50 text-brand-600' },
        { label: 'Admin & Sesmenko', value: count('admin') + count('sesmenko'), icon: 'shield', tone: 'bg-violet-50 text-violet-600' },
    ];
    const tabs = [['all', 'Semua', users.length], ...Object.keys(roles).map((k) => [k, roleOf(k).label, count(k)])];

    return (
        <div className="space-y-5">
            <Head title="Manajemen Akun" />
            <AdminHeader icon="users" title="Manajemen Akun"
                subtitle="Atur siapa yang bisa masuk dan apa yang bisa dilakukan. TU hanya dapat mengisi agenda unitnya sendiri; satu unit boleh punya beberapa akun TU."
                action={<PrimaryButton onClick={() => setEditing('new')}>Tambah akun</PrimaryButton>}
                stats={stats} />

            <div className="flex flex-wrap items-center gap-3">
                <div className="no-scrollbar -mx-1 flex max-w-full overflow-x-auto px-1">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                        {tabs.map(([k, l, n]) => (
                            <button key={k} type="button" onClick={() => setRole(k)}
                                className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition', role === k ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                                {l}<span className={cx('rounded-md px-1.5 text-[11px] tabular', role === k ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>{n}</span>
                            </button>
                        ))}
                    </div>
                </div>
                <span className="flex-1" />
                <SearchInput value={q} onChange={setQ} placeholder="Cari nama, pengguna, atau unit…" className="w-full sm:w-72" />
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {shown.length === 0 ? (
                    <div className="px-4 py-12 text-center text-sm text-slate-400">Tidak ada akun yang cocok.</div>
                ) : (
                    <>
                        {/* Desktop: tabel */}
                        <table className="hidden w-full text-sm md:table">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-slate-400">
                                    <th className="px-5 py-3">Pengguna</th><th className="px-4 py-3">Peran</th><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Status</th><th className="px-5 py-3" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {shown.map((u) => {
                                    const unit = unitById[u.unit_id];
                                    return (
                                        <tr key={u.id} className="group transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar user={u} className={cx(!u.active && 'grayscale')} />
                                                    <div className="min-w-0">
                                                        <p className={cx('truncate font-semibold', u.active ? 'text-slate-900' : 'text-slate-400')}>
                                                            {u.name}{u.id === me.id && <span className="ml-1.5 rounded bg-accent-50 px-1.5 py-0.5 text-[10px] font-semibold text-accent-700">Anda</span>}
                                                        </p>
                                                        <p className="font-mono text-[12px] text-slate-500">@{u.username}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                                            <td className="px-4 py-3">
                                                {unit ? <span className="inline-flex items-center gap-2 text-slate-700"><UnitIcon unit={unit} size="xs" />{unit.name}</span> : <span className="text-slate-300">—</span>}
                                            </td>
                                            <td className="px-4 py-3"><StatusDot active={u.active} /></td>
                                            <td className="px-5 py-3 text-right">
                                                <button type="button" onClick={() => setEditing(u)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 transition hover:border-brand-200 hover:text-brand-700">
                                                    <Icon name="edit" className="h-3.5 w-3.5" />Ubah
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        {/* HP: kartu */}
                        <ul className="divide-y divide-slate-100 md:hidden">
                            {shown.map((u) => (
                                <li key={u.id}>
                                    <button type="button" onClick={() => setEditing(u)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50">
                                        <Avatar user={u} className={cx(!u.active && 'grayscale')} />
                                        <div className="min-w-0 flex-1">
                                            <p className={cx('truncate font-semibold', u.active ? 'text-slate-900' : 'text-slate-400')}>{u.name}</p>
                                            <p className="truncate text-[12px] text-slate-500">@{u.username}{u.unit_name && ` · ${u.unit_name}`}</p>
                                            <div className="mt-1.5 flex items-center gap-2"><RoleBadge role={u.role} /><StatusDot active={u.active} /></div>
                                        </div>
                                        <Icon name="right" className="h-4 w-4 shrink-0 text-slate-300" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>

            <UserForm key={editing?.id ?? editing ?? 'none'} user={editing === 'new' ? null : editing} open={!!editing}
                onClose={() => setEditing(null)} units={units} roles={roles} />
        </div>
    );
}

function RoleBadge({ role }) {
    const R = roleOf(role);
    return (
        <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset', R.badge)}>
            <Icon name={R.icon} className="h-3 w-3" strokeWidth={2.2} />{R.label}
        </span>
    );
}

function StatusDot({ active }) {
    return (
        <span className={cx('inline-flex items-center gap-1.5 text-[12px] font-medium', active ? 'text-emerald-700' : 'text-slate-400')}>
            <span className={cx('h-2 w-2 rounded-full', active ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,.15)]' : 'bg-slate-300')} />
            {active ? 'Aktif' : 'Nonaktif'}
        </span>
    );
}

function randomPassword() {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const buf = new Uint32Array(12);
    crypto.getRandomValues(buf);
    return Array.from(buf, (n) => chars[n % chars.length]).join('');
}

function UserForm({ user, open, onClose, units, roles }) {
    const me = usePage().props.auth.user;
    const [showPw, setShowPw] = useState(!user);
    const form = useForm({
        name: user?.name ?? '',
        username: user?.username ?? '',
        role: user?.role ?? 'tu',
        unit_id: user?.unit_id ?? '',
        active: user?.active ?? true,
        password: '',
    });
    const d = form.data;
    const isMe = user && user.id === me.id;

    const submit = (e) => {
        e?.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        user ? form.put(`/admin/akun/${user.id}`, opts) : form.post('/admin/akun', opts);
    };

    const remove = async () => {
        if (!(await confirmDialog({ title: 'Hapus akun ini?', message: `Akun ${user.username} tidak dapat digunakan untuk masuk setelah dihapus.`, confirmText: 'Ya, hapus' }))) return;
        router.delete(`/admin/akun/${user.id}`, { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <Modal open={open} onClose={onClose} wide title={user ? `Ubah akun ${user.name}` : 'Tambah akun'}
            subtitle={user ? `@${user.username}` : 'Akun baru bisa langsung dipakai untuk masuk'}
            icon={user ? <Avatar user={user} /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="users" className="h-5 w-5" /></span>}
            footer={<ModalFooter onDelete={user && !isMe ? remove : null} onCancel={onClose} onSubmit={submit} processing={form.processing} submitLabel={user ? 'Simpan perubahan' : 'Buat akun'} />}>
            <form onSubmit={submit} className="space-y-6">
                <FormSection title="Identitas" icon="users">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <TextField label="Nama" required placeholder="TU Biro …" value={d.name} error={form.errors.name} onChange={(e) => form.setData('name', e.target.value)} />
                        <TextField label="Nama pengguna" required icon="text" autoCapitalize="none" placeholder="tu-mkdi2" hint="Huruf kecil, angka, dan tanda minus, mis. tu-mkdi."
                            value={d.username} error={form.errors.username} onChange={(e) => form.setData('username', e.target.value.toLowerCase())} />
                    </div>
                </FormSection>

                <FormSection title="Peran & akses" icon="shield">
                    <div className="grid gap-2 sm:grid-cols-2">
                        {Object.keys(roles).map((k) => {
                            const R = roleOf(k);
                            const on = d.role === k;
                            const locked = isMe && k !== 'admin';
                            return (
                                <button key={k} type="button" disabled={locked} onClick={() => form.setData('role', k)}
                                    className={cx('flex items-start gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40',
                                        on ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:border-slate-300')}>
                                    <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', on ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>
                                        <Icon name={R.icon} className="h-4 w-4" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className={cx('block text-[13px] font-semibold', on ? 'text-brand-800' : 'text-slate-800')}>{R.label}</span>
                                        <span className="block text-[11.5px] leading-snug text-slate-500">{R.hint}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    {form.errors.role && <p className="text-[12px] text-red-600">{form.errors.role}</p>}

                    {d.role === 'tu' && (
                        <div>
                            <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">Unit<Req /></p>
                            <div className="grid gap-1.5 sm:grid-cols-3">
                                {units.map((u) => {
                                    const on = String(d.unit_id) === String(u.id);
                                    return (
                                        <button key={u.id} type="button" onClick={() => form.setData('unit_id', u.id)}
                                            className={cx('flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[12.5px] font-semibold transition',
                                                on ? 'border-brand-500 bg-brand-50/60 text-brand-800 ring-2 ring-brand-100' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300')}>
                                            <UnitIcon unit={u} size="xs" /><span className="truncate">{u.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            {form.errors.unit_id && <p className="mt-1.5 text-[12px] text-red-600">{form.errors.unit_id}</p>}
                        </div>
                    )}
                </FormSection>

                <FormSection title="Keamanan" icon="settings">
                    <div>
                        <p className="mb-1.5 flex items-baseline justify-between text-[12.5px] font-semibold text-slate-700">
                            <span>{user ? 'Kata sandi baru' : <>Kata sandi<Req /></>}</span>
                            <button type="button" onClick={() => { form.setData('password', randomPassword()); setShowPw(true); }} className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 hover:underline">
                                <Icon name="refresh" className="h-3.5 w-3.5" />Buat acak
                            </button>
                        </p>
                        <div className="relative">
                            <input type={showPw ? 'text' : 'password'} autoComplete="new-password" value={d.password} onChange={(e) => form.setData('password', e.target.value)}
                                placeholder={user ? 'Kosongkan bila tidak diganti' : 'Minimal 8 karakter'}
                                className={cx('w-full rounded-xl border bg-white px-3 py-2.5 pr-11 font-mono text-[14px] outline-none transition focus:ring-4',
                                    form.errors.password ? 'border-red-300 focus:ring-red-100' : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100')} />
                            <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Sembunyikan' : 'Tampilkan'}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                                <Icon name="eye" className="h-4 w-4" />
                            </button>
                        </div>
                        {form.errors.password
                            ? <p className="mt-1 text-[12px] text-red-600">{form.errors.password}</p>
                            : <p className="mt-1 text-[11.5px] text-slate-500">{user ? 'Kosongkan bila tidak ingin mengganti kata sandi.' : 'Sampaikan kata sandi ini ke pemilik akun; minta segera diganti.'}</p>}
                    </div>
                    <Switch checked={d.active} onChange={(v) => !isMe && form.setData('active', v)} label="Akun aktif"
                        hint={isMe ? 'Akun Anda sendiri tidak dapat dinonaktifkan.' : 'Akun nonaktif tidak dapat masuk, tetapi riwayatnya tetap tersimpan.'} />
                </FormSection>
                <button type="submit" className="hidden" />
            </form>
        </Modal>
    );
}
