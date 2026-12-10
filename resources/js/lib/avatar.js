import { useEffect, useState } from 'react';
import { Avatar as DiceAvatar, Style } from '@dicebear/core/lite';

/*
 * Avatar DiceBear (https://www.dicebear.com) dibuat langsung di browser dengan
 * @dicebear/core + @dicebear/styles. Hasilnya sama persis dengan api.dicebear.com,
 * tetapi tidak perlu akses ke server luar (aman bila domain itu diblokir jaringan
 * kantor / ad-blocker) dan nama pengguna tidak terkirim ke pihak lain.
 * Daftar gaya harus sama dengan User::AVATAR_STYLES.
 */
const LOADERS = {
    initials: () => import('@dicebear/styles/initials.json'),
    cats: () => import('@dicebear/styles/cats.json'),
    notionists: () => import('@dicebear/styles/notionists.json'),
    avataaars: () => import('@dicebear/styles/avataaars.json'),
    adventurer: () => import('@dicebear/styles/adventurer.json'),
    lorelei: () => import('@dicebear/styles/lorelei.json'),
    micah: () => import('@dicebear/styles/micah.json'),
    personas: () => import('@dicebear/styles/personas.json'),
    'big-smile': () => import('@dicebear/styles/big-smile.json'),
    'open-peeps': () => import('@dicebear/styles/open-peeps.json'),
    'fun-emoji': () => import('@dicebear/styles/fun-emoji.json'),
    bottts: () => import('@dicebear/styles/bottts.json'),
    'pixel-art': () => import('@dicebear/styles/pixel-art.json'),
};

export const AVATAR_STYLES = [
    ['initials', 'Inisial'],
    ['cats', 'Kucing'],
    ['notionists', 'Notionists'],
    ['avataaars', 'Avataaars'],
    ['adventurer', 'Adventurer'],
    ['lorelei', 'Lorelei'],
    ['micah', 'Micah'],
    ['personas', 'Personas'],
    ['big-smile', 'Big Smile'],
    ['open-peeps', 'Open Peeps'],
    ['fun-emoji', 'Fun Emoji'],
    ['bottts', 'Bottts'],
    ['pixel-art', 'Pixel Art'],
];

const BG = {
    initials: ['1d4ed8', '2563eb', '0369a1', '4338ca'],
    other: ['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf'],
};

const styles = new Map(); // nama gaya → Promise<Style>
const uris = new Map();   // "gaya|seed" → data URI

function loadStyle(name) {
    const key = LOADERS[name] ? name : 'initials';
    if (!styles.has(key)) {
        styles.set(key, LOADERS[key]().then((m) => new Style(m.default ?? m)));
    }
    return styles.get(key);
}

export async function dicebearUri(style, seed) {
    const k = `${style}|${seed}`;
    if (uris.has(k)) return uris.get(k);
    const s = await loadStyle(style);
    const uri = new DiceAvatar(s, { seed: String(seed ?? ''), backgroundColor: style === 'initials' ? BG.initials : BG.other }).toDataUri();
    uris.set(k, uri);
    return uri;
}

/** Data URI avatar DiceBear; null selama definisi gaya masih dimuat. */
export function useDicebear(style, seed) {
    const k = `${style}|${seed}`;
    const [state, setState] = useState(() => ({ k, uri: uris.get(k) ?? null }));
    useEffect(() => {
        let alive = true;
        if (uris.has(k)) { setState({ k, uri: uris.get(k) }); return undefined; }
        dicebearUri(style, seed).then((uri) => alive && setState({ k, uri })).catch(() => {});
        return () => { alive = false; };
    }, [k, style, seed]);
    return state.k === k ? state.uri : (uris.get(k) ?? null);
}

export const randomSeed = () => Math.random().toString(36).slice(2, 10);
