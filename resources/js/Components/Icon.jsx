import {
    AlignLeft, Trash2, Briefcase, Building2, CalendarDays, ChartColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, Eye,
    Funnel, Info, LayoutDashboard, List, LogOut, MapPin, Megaphone, Menu, PenLine, Plane, Plus, RefreshCw, Scale, Search,
    Settings, ShieldCheck, Sparkles, TreePalm, TriangleAlert, Users, Wallet, X, History, Tv, Bell, BellOff, Download, Maximize, Minimize,
} from 'lucide-react';

// Ikon Lucide: garis rapi, konsisten, mudah dibaca. Nama lama tetap dipakai di seluruh aplikasi.
const ICONS = {
    dashboard: LayoutDashboard, calendar: CalendarDays, edit: PenLine, building: Building2, users: Users, logout: LogOut,
    menu: Menu, close: X, left: ChevronLeft, right: ChevronRight, down: ChevronDown, plus: Plus, clock: Clock, pin: MapPin,
    copy: Copy, check: Check, search: Search, refresh: RefreshCw, sparkle: Sparkles, alert: TriangleAlert, filter: Funnel,
    chart: ChartColumn, scale: Scale, megaphone: Megaphone, wallet: Wallet, shield: ShieldCheck, briefcase: Briefcase,
    plane: Plane, sun: TreePalm, trash: Trash2, office: Building2, text: AlignLeft, eye: Eye, settings: Settings, list: List, info: Info,
    history: History, tv: Tv, bell: Bell, bellOff: BellOff, download: Download, maximize: Maximize, minimize: Minimize,
};

export default function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.9 }) {
    const C = ICONS[name] ?? Info;
    return <C className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
