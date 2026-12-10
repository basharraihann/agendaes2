import { Head, router, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { confirmDialog } from '../../Components/confirm';
import { Modal, UnitIcon, cx } from '../../Components/ui';
import Icon from '../../Components/Icon';
import { DicebearImg } from '../../Components/ProfilePhoto';
import { AdminHeader, FormSection, ModalFooter, PrimaryButton, SearchInput, Switch, TextField } from '../../Components/admin';
import { unitMeta } from '../../lib/units';

export default function Units({ units }) {
    const [editing, setEditing] = useState(null);
    const [q, setQ] = useState('');

    const shown = useMemo(() => {
        const s = q.trim().toLowerCase();
        if (!s) return units;
        return units.filter((u) => [u.name, u.full_name, u.official_name, u.leader_title].some((v) => v?.toLowerCase().includes(s)));
    }, [units, q]);

    const active = units.filter((u) => u.active);
    const stats = [
        { label: 'Unit aktif', value: `${active.length}/${units.length}`, icon: 'building' },
        { label: 'Pejabat terisi', value: units.filter((u) => u.official_name).length, icon: 'users', tone: 'bg-emerald-50 text-emerald-600' },
        { label: 'Akun TU', value: units.reduce((n, u) => n + u.users_count, 0), icon: 'shield', tone: 'bg-violet-50 text-violet-600' },
        { label: 'Total agenda', value: units.reduce((n, u) => n + u.agendas_count, 0).toLocaleString('id-ID'), icon: 'calendar', tone: 'bg-amber-50 text-amber-600' },
    ];

    return (
        <div className="space-y-5">
            <Head title="Unit & Pejabat" />
            <AdminHeader icon="building" title="Unit & Pejabat"
                subtitle="Daftar unit beserta pejabat yang sedang menjabat. Urutan di sini dipakai pada dashboard, kalender, mode TV, dan rekap WhatsApp."
                action={<PrimaryButton onClick={() => setEditing('new')}>Tambah unit</PrimaryButton>}
                stats={stats} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <SearchInput value={q} onChange={setQ} placeholder="Cari unit atau nama pejabat…" className="w-full sm:w-80" />
                <p className="text-[12.5px] text-slate-500">{shown.length} dari {units.length} unit</p>
            </div>

            {shown.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-400">Tidak ada unit yang cocok dengan “{q}”.</div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {shown.map((u) => <UnitCard key={u.id} unit={u} onEdit={() => setEditing(u)} />)}
                </div>
            )}

            <UnitForm key={editing?.id ?? editing ?? 'none'} unit={editing === 'new' ? null : editing} open={!!editing} onClose={() => setEditing(null)} />
        </div>
    );
}

function UnitCard({ unit: u, onEdit }) {
    const full = u.full_name || unitMeta(u).full;
    return (
        <div className={cx('group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-16px_rgba(30,64,175,.28)]',
            u.active ? 'border-slate-200/80 hover:border-brand-200' : 'border-dashed border-slate-300 opacity-75')}>
            <div className="flex items-start gap-3.5 px-5 pb-4 pt-5">
                <UnitIcon unit={u} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className="truncate text-[15.5px] font-bold leading-tight text-brand-800">{u.name}</p>
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-slate-500 tabular">#{u.sort_order}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-slate-500">{full}</p>
                </div>
                <span className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                    u.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-200')}>
                    <span className={cx('h-1.5 w-1.5 rounded-full', u.active ? 'bg-emerald-500' : 'bg-slate-400')} />{u.active ? 'Aktif' : 'Nonaktif'}
                </span>
            </div>

            {/* Pejabat */}
            <div className="mx-5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[.08em] text-slate-400">{u.leader_title || 'Pejabat'}</p>
                {u.official_name ? (
                    <div className="flex items-center gap-3">
                        <DicebearImg style="initials" seed={u.official_name} alt={u.official_name} className="h-10 w-10 shrink-0 rounded-full ring-2 ring-white" />
                        <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-slate-900">{u.official_name}</p>
                            <p className="truncate text-[12px] text-slate-500">{u.official_position || '—'}</p>
                        </div>
                    </div>
                ) : (
                    <p className="flex items-center gap-2 text-[12.5px] font-medium text-amber-700"><Icon name="alert" className="h-4 w-4" />Pejabat belum diisi</p>
                )}
            </div>

            <div className="mt-4 flex items-center gap-4 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[12px] text-slate-500">
                <span className="inline-flex items-center gap-1.5"><Icon name="shield" className="h-3.5 w-3.5 text-slate-400" /><b className="font-semibold text-slate-700 tabular">{u.users_count}</b> akun TU</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="calendar" className="h-3.5 w-3.5 text-slate-400" /><b className="font-semibold text-slate-700 tabular">{u.agendas_count.toLocaleString('id-ID')}</b> agenda</span>
                <span className="flex-1" />
                <button type="button" onClick={onEdit}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 transition hover:border-brand-200 hover:text-brand-700">
                    <Icon name="edit" className="h-3.5 w-3.5" />Ubah
                </button>
            </div>
        </div>
    );
}

function UnitForm({ unit, open, onClose }) {
    const form = useForm({
        name: unit?.name ?? '',
        full_name: unit?.full_name ?? '',
        leader_title: unit?.leader_title ?? 'Karo',
        sort_order: unit?.sort_order ?? '',
        active: unit?.active ?? true,
        official_name: unit?.official_name ?? '',
        official_position: unit?.official_position ?? '',
        replace_official: false,
    });
    const d = form.data;
    const nameChanged = unit && unit.official_name && d.official_name !== unit.official_name;

    const submit = (e) => {
        e?.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        unit ? form.put(`/admin/unit/${unit.id}`, opts) : form.post('/admin/unit', opts);
    };

    const remove = async () => {
        if (!(await confirmDialog({ title: `Hapus ${unit.name}?`, message: 'Jika unit ini masih memiliki agenda atau akun, unit hanya akan dinonaktifkan, tidak dihapus.', confirmText: 'Ya, hapus' }))) return;
        router.delete(`/admin/unit/${unit.id}`, { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <Modal open={open} onClose={onClose} wide title={unit ? `Ubah ${unit.name}` : 'Tambah unit'}
            subtitle={unit ? 'Perbarui data unit dan pejabatnya' : 'Unit baru langsung tampil di dashboard bila aktif'}
            icon={unit ? <UnitIcon unit={unit} /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name="building" className="h-5 w-5" /></span>}
            footer={<ModalFooter onDelete={unit ? remove : null} onCancel={onClose} onSubmit={submit} processing={form.processing} submitLabel={unit ? 'Simpan perubahan' : 'Tambah unit'} />}>
            <form onSubmit={submit} className="space-y-6">
                <FormSection title="Unit" icon="building">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
                        <TextField label="Nama singkat" required placeholder="Biro …" value={d.name} error={form.errors.name} onChange={(e) => form.setData('name', e.target.value)} />
                        <TextField label="Urutan" type="number" optional value={d.sort_order} error={form.errors.sort_order} onChange={(e) => form.setData('sort_order', e.target.value)} />
                    </div>
                    <TextField label="Nama lengkap" optional placeholder="Biro Manajemen Kinerja, Data, dan Informasi" value={d.full_name ?? ''} error={form.errors.full_name} onChange={(e) => form.setData('full_name', e.target.value)} />
                    <TextField label="Sebutan pimpinan" required hint="Contoh: Karo, Inspektur" value={d.leader_title} error={form.errors.leader_title} onChange={(e) => form.setData('leader_title', e.target.value)} />
                </FormSection>

                <FormSection title="Pejabat yang menjabat" icon="users">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <DicebearImg style="initials" seed={d.official_name || '?'} alt="" className="h-11 w-11 shrink-0 rounded-full ring-2 ring-white" />
                        <p className="text-[12.5px] text-slate-500">{d.official_name ? <><b className="font-semibold text-slate-800">{d.official_name}</b><br />{d.official_position || 'Jabatan belum diisi'}</> : 'Isi nama pejabat di bawah.'}</p>
                    </div>
                    <TextField label="Nama pejabat" required value={d.official_name} error={form.errors.official_name} onChange={(e) => form.setData('official_name', e.target.value)} />
                    {nameChanged && (
                        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
                            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-700" checked={d.replace_official} onChange={(e) => form.setData('replace_official', e.target.checked)} />
                            <span>Pejabat <b>berganti orang</b> (bukan salah ketik). Agenda pejabat lama disimpan sebagai riwayat dan tidak lagi ditampilkan di dashboard.</span>
                        </label>
                    )}
                    <TextField label="Jabatan lengkap" optional placeholder="Kepala Biro …" value={d.official_position ?? ''} error={form.errors.official_position} onChange={(e) => form.setData('official_position', e.target.value)} />
                </FormSection>

                <Switch checked={d.active} onChange={(v) => form.setData('active', v)} label="Unit aktif" hint="Unit aktif tampil di dashboard, kalender, landing page, dan mode TV." />
                <button type="submit" className="hidden" />
            </form>
        </Modal>
    );
}
