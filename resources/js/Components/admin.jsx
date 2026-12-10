import { Req, cx } from './ui';
import Icon from './Icon';

/** Kepala halaman master data: ikon, judul, keterangan, aksi utama, dan deretan angka ringkas. */
export function AdminHeader({ icon, title, subtitle, action, stats = [] }) {
    return (
        <section className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <span className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-100/50 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
                <div className="flex min-w-0 items-start gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-md shadow-blue-600/25">
                        <Icon name={icon} className="h-6 w-6" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-brand-600">Master data</p>
                        <h1 className="text-xl font-bold leading-tight text-slate-900">{title}</h1>
                        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>}
                    </div>
                </div>
                {action}
            </div>
            {stats.length > 0 && (
                <div className="relative grid grid-cols-2 divide-slate-100 border-t border-slate-100 sm:grid-cols-4 sm:divide-x">
                    {stats.map((s) => (
                        <div key={s.label} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                            <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', s.tone ?? 'bg-brand-50 text-brand-600')}>
                                <Icon name={s.icon} className="h-[18px] w-[18px]" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xl font-bold leading-none text-slate-900 tabular">{s.value}</p>
                                <p className="mt-1 truncate text-[11.5px] text-slate-500">{s.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export function PrimaryButton({ icon = 'plus', children, ...props }) {
    return (
        <button type="button" {...props}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-brand-700 disabled:opacity-60">
            <Icon name={icon} className="h-4 w-4" strokeWidth={2.4} />{children}
        </button>
    );
}

export function SearchInput({ value, onChange, placeholder = 'Cari…', className }) {
    return (
        <div className={cx('relative', className)}>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-[13.5px] outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
            {value && (
                <button type="button" onClick={() => onChange('')} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100">
                    <Icon name="close" className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}

/** Saklar on/off dengan judul & keterangan. */
export function Switch({ checked, onChange, label, hint }) {
    return (
        <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
            className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-slate-300">
            <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold text-slate-800">{label}</span>
                {hint && <span className="mt-0.5 block text-[12px] text-slate-500">{hint}</span>}
            </span>
            <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand-600' : 'bg-slate-300')}>
                <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
            </span>
        </button>
    );
}

/** Kelompok isian dalam form modal. */
export function FormSection({ title, icon, children }) {
    return (
        <section className="space-y-3">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.12em] text-slate-400">
                {icon && <Icon name={icon} className="h-3.5 w-3.5" />}{title}
                <span className="h-px flex-1 bg-slate-100" />
            </p>
            {children}
        </section>
    );
}

export function TextField({ label, error, hint, optional, required, icon, ...props }) {
    return (
        <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between text-[12.5px] font-semibold text-slate-700">
                <span>{label}{required && <Req />}</span>{optional && <span className="text-[11px] font-normal text-slate-400">opsional</span>}
            </span>
            <span className="relative block">
                {icon && <Icon name={icon} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
                <input {...props}
                    className={cx('w-full rounded-xl border bg-white px-3 py-2.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4',
                        icon && 'pl-9', error ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100')} />
            </span>
            {hint && !error && <span className="mt-1 block text-[11.5px] text-slate-500">{hint}</span>}
            {error && <span className="mt-1 block text-[12px] text-red-600">{error}</span>}
        </label>
    );
}

export function ModalFooter({ onDelete, deleteLabel = 'Hapus', onCancel, submitLabel = 'Simpan', processing, onSubmit }) {
    return (
        <div className="flex items-center gap-2">
            {onDelete && (
                <button type="button" onClick={onDelete}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-[13px] font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50">
                    <Icon name="trash" className="h-4 w-4" />{deleteLabel}
                </button>
            )}
            <span className="flex-1" />
            <button type="button" onClick={onCancel} className="h-9 rounded-lg px-3.5 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100">Batal</button>
            <button type="button" onClick={onSubmit} disabled={processing}
                className="h-9 min-w-[110px] rounded-lg bg-brand-600 px-4 text-[13px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
                {processing ? 'Menyimpan…' : submitLabel}
            </button>
        </div>
    );
}
