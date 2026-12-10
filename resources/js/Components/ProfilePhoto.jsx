import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Button, Modal, Req, cx } from './ui';
import Icon from './Icon';
import { AVATAR_STYLES, randomSeed, useDicebear } from '../lib/avatar';

/** Gambar avatar DiceBear (dibuat di browser); lingkaran kosong selama gaya dimuat. */
export function DicebearImg({ style, seed, alt, className }) {
    const uri = useDicebear(style, seed);
    return uri
        ? <img src={uri} alt={alt} className={className} />
        : <span role="img" aria-label={alt} className={cx('block animate-pulse', className)} />;
}

/** Foto profil bulat: unggahan pengguna atau avatar DiceBear pilihan. */
export function Avatar({ user, size = 'md', className }) {
    const s = { sm: 'h-8 w-8', md: 'h-11 w-11', xl: 'h-24 w-24' }[size];
    const cls = cx('shrink-0 rounded-full bg-brand-50 object-cover ring-2 ring-white shadow-sm', s, className);
    const alt = `Foto profil ${user?.name ?? ''}`;
    return user?.photo
        ? <img src={user.photo} alt={alt} loading="lazy" className={cls} />
        : <DicebearImg style={user?.avatar_style ?? 'initials'} seed={user?.avatar_seed ?? user?.name ?? ''} alt={alt} className={cls} />;
}

/**
 * Modal ubah foto profil:
 * - pilih avatar dari API DiceBear (beberapa gaya, bisa diacak), atau
 * - unggah foto sendiri.
 */
export function ProfileModal({ user, open, onClose }) {
    const input = useRef(null);
    const [tab, setTab] = useState('dicebear');
    const [seed, setSeed] = useState(() => user?.avatar_seed ?? user?.name ?? 'avatar');
    const [style, setStyle] = useState(null); // gaya DiceBear yang baru dipilih (belum disimpan)
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [name, setName] = useState(user?.name ?? '');
    const [nameErr, setNameErr] = useState(null);
    // Isi ulang nama tiap kali modal dibuka (nama bisa sudah berubah).
    useEffect(() => { if (open) { setName(user?.name ?? ''); setNameErr(null); } }, [open, user?.name]);

    const reset = () => {
        if (preview) URL.revokeObjectURL(preview);
        setFile(null); setPreview(null); setError(null); setStyle(null);
        setSeed(user?.avatar_seed ?? user?.name ?? 'avatar');
        if (input.current) input.current.value = '';
    };
    const close = () => { reset(); onClose(); };

    const pick = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setError('Format foto harus JPG, PNG, atau WEBP.'); return; }
        if (f.size > 2 * 1024 * 1024) { setError('Ukuran foto maksimal 2 MB.'); return; }
        if (preview) URL.revokeObjectURL(preview);
        setError(null); setFile(f); setPreview(URL.createObjectURL(f));
    };

    const opts = { preserveScroll: true, preserveState: true, onSuccess: close, onFinish: () => setBusy(false) };
    const pending = tab === 'upload' ? !!file : !!style;
    const nameChanged = name.trim() !== (user?.name ?? '');
    const canSave = pending || nameChanged;
    const saveAvatar = () => {
        if (!pending) return;
        setBusy(true);
        if (tab === 'upload') {
            router.post('/profil/foto', { avatar: file }, { ...opts, forceFormData: true, onError: (e) => setError(e.avatar ?? 'Foto gagal diunggah.') });
        } else {
            router.post('/profil/avatar', { style, seed }, { ...opts, onError: () => setError('Avatar gagal disimpan.') });
        }
    };
    const save = () => {
        if (!canSave || busy) return;
        if (!nameChanged) return saveAvatar();
        if (!name.trim()) { setNameErr('Nama wajib diisi.'); return; }
        setBusy(true);
        router.put('/profil/nama', { name: name.trim() }, {
            preserveScroll: true, preserveState: true,
            onError: (e) => { setNameErr(e.name ?? 'Nama gagal disimpan.'); setBusy(false); },
            onSuccess: () => (pending ? saveAvatar() : close()),
            onFinish: () => { if (!pending) setBusy(false); },
        });
    };
    const remove = () => { setBusy(true); router.delete('/profil/foto', opts); };

    const activeStyle = style ?? (!user?.has_photo ? user?.avatar_style : null);
    const previewCls = 'h-24 w-24 rounded-full bg-brand-50 object-cover ring-4 ring-brand-50';

    return (
        <Modal open={open} onClose={close} title="Profil saya" subtitle={user?.username ? `@${user.username}` : user?.name} wide
            icon={<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon name="users" className="h-[18px] w-[18px]" /></span>}
            footer={(
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {user?.has_photo && !pending
                        ? <Button variant="ghost" size="sm" onClick={remove} disabled={busy} className="text-red-600 hover:bg-red-50"><Icon name="trash" className="h-4 w-4" />Hapus foto unggahan</Button>
                        : <span />}
                    <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={close} disabled={busy}>Batal</Button>
                        <Button size="sm" onClick={save} disabled={!canSave || busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
                    </div>
                </div>
            )}>
            <label className="mb-5 block">
                <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Nama tampilan<Req /></span>
                <input value={name} maxLength={100} onChange={(e) => { setName(e.target.value); setNameErr(null); }}
                    onKeyDown={(e) => e.key === 'Enter' && save()}
                    className={cx('w-full rounded-xl border bg-white px-3 py-2.5 text-[14px] text-slate-800 outline-none transition focus:ring-4',
                        nameErr ? 'border-red-300 focus:ring-red-100' : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100')} />
                {nameErr
                    ? <span className="mt-1 block text-[12px] text-red-600">{nameErr}</span>
                    : <span className="mt-1 block text-[11.5px] text-slate-500">Tampil di sapaan dashboard dan riwayat perubahan. Nama pengguna untuk masuk tidak berubah.</span>}
            </label>
            <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.12em] text-slate-400">Foto profil<span className="h-px flex-1 bg-slate-100" /></p>
            <div className="flex flex-col items-center gap-4">
                {tab === 'upload' && preview
                    ? <img src={preview} alt="Pratinjau foto profil" className={previewCls} />
                    : tab === 'dicebear' && style
                        ? <DicebearImg style={style} seed={seed} alt="Pratinjau avatar" className={previewCls} />
                        : <Avatar user={user} className="!h-24 !w-24 ring-4 ring-brand-50" />}

                <div role="tablist" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                    {[['dicebear', 'Pilih avatar', 'sparkle'], ['upload', 'Unggah foto', 'plus']].map(([k, l, ic]) => (
                        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setError(null); }}
                            className={cx('inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition', tab === k ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                            <Icon name={ic} className="h-4 w-4" />{l}
                        </button>
                    ))}
                </div>

                {tab === 'dicebear' ? (
                    <div className="w-full">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="text-xs text-gray-500">Avatar dari <a href="https://www.dicebear.com" target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">DiceBear</a>. Pilih gaya, lalu acak untuk variasi lain.</p>
                            <Button variant="secondary" size="xs" onClick={() => { setSeed(randomSeed()); if (!style && activeStyle) setStyle(activeStyle); }}>
                                <Icon name="refresh" className="h-3.5 w-3.5" />Acak
                            </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {AVATAR_STYLES.map(([k, label]) => {
                                const on = activeStyle === k;
                                return (
                                    <button key={k} type="button" onClick={() => setStyle(k)} aria-pressed={on}
                                        className={cx('flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition',
                                            on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50')}>
                                        <DicebearImg style={k} seed={seed} alt={`Avatar gaya ${label}`} className="h-14 w-14 rounded-full bg-slate-100" />
                                        <span className={cx('text-[11px] font-semibold', on ? 'text-brand-700' : 'text-slate-600')}>{label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-3 text-center">
                        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
                        <Button variant="soft" onClick={() => input.current?.click()} disabled={busy}>
                            <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} />{file ? 'Ganti pilihan foto' : 'Pilih foto dari perangkat'}
                        </Button>
                        <p className="text-xs text-gray-500">JPG, PNG, atau WEBP, maksimal 2 MB.</p>
                    </div>
                )}
                {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
        </Modal>
    );
}
