// Ikon & nama lengkap tiap unit. Dicocokkan dari singkatan di nama unit.
const MAP = [
    { match: /mkdi/i, icon: 'chart', full: 'Biro Manajemen Kinerja, Data, dan Informasi' },
    { match: /hks/i, icon: 'scale', full: 'Biro Hukum dan Kerja Sama' },
    { match: /sdmo/i, icon: 'users', full: 'Biro Sumber Daya Manusia dan Organisasi' },
    { match: /uhm/i, icon: 'megaphone', full: 'Biro Umum dan Hubungan Masyarakat' },
    { match: /kbmn/i, icon: 'wallet', full: 'Biro Keuangan dan Barang Milik Negara' },
    { match: /inspektorat/i, icon: 'shield', full: 'Inspektorat' },
];

export function unitMeta(unit) {
    const m = MAP.find((x) => x.match.test(unit?.name ?? '')) ?? { icon: 'building' };
    return { icon: m.icon, full: unit?.full_name || m.full || unit?.name || '' };
}

/** "Biro MKDI" → "MKDI", "Inspektorat" → "Inspektorat" */
export const shortUnit = (name = '') => name.replace(/^Biro\s+/i, '');
