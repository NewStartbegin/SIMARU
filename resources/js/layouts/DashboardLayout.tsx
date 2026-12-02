import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, Building2, LogOut, LucideIcon, Menu, UserCog, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { kategoriLabel } from '@/lib/simaru';
import { SharedData } from '@/types';

export interface DashboardNavItem {
    label: string;
    href: string;
    active: boolean;
    icon?: LucideIcon;
    badge?: number;
}

interface Props {
    title: string;
    section: string;
    navItems: DashboardNavItem[];
    children: ReactNode;
}

export default function DashboardLayout({ title, section, navItems, children }: Props) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { auth, flash, notifications } = usePage<SharedData>().props;
    const user = auth.user;
    const unreadCount = notifications?.unread_count ?? 0;

    const logout = () => router.post(route('logout'));

    return (
        <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
            <Head title={title} />
            {mobileOpen && (
                <button
                    aria-label="Tutup navigasi"
                    className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#10253f] text-white transition-transform lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-6">
                    <Link href={route('dashboard')} className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-cyan-300 text-[#10253f]">
                            <Building2 className="size-5" />
                        </div>
                        <div>
                            <p className="font-bold tracking-[0.16em]">SIMARU</p>
                            <p className="text-[11px] text-slate-300">Prodi Informatika</p>
                        </div>
                    </Link>
                    <button
                        className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Tutup menu"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-6">
                    <div className="px-3 pb-3 text-[10px] font-bold tracking-[0.18em] text-slate-400">
                        MENU {section.toUpperCase()}
                    </div>
                    <nav className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                                        item.active
                                            ? 'bg-white/12 text-cyan-200'
                                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    <span className="flex items-center gap-3">
                                        {Icon && <Icon className="size-4 shrink-0 opacity-85" />}
                                        {item.label}
                                    </span>
                                    {typeof item.badge === 'number' && item.badge > 0 && (
                                        <span className="rounded-full bg-cyan-300 px-2 py-0.5 text-[11px] font-bold text-[#10253f]">
                                            {item.badge > 99 ? '99+' : item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="shrink-0 border-t border-white/10 p-4">
                    <Link
                        href={route('profile.edit')}
                        onClick={() => setMobileOpen(false)}
                        className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3 transition hover:bg-white/10"
                    >
                        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-cyan-300 font-semibold text-[#10253f]">
                            {user.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{user.name}</p>
                            <p className="truncate text-xs text-slate-400">{user.nrp_nip}</p>
                        </div>
                        <UserCog className="size-4 shrink-0 text-slate-400" />
                    </Link>
                    <button
                        onClick={logout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
                    >
                        <LogOut className="size-4" />
                        Keluar
                    </button>
                </div>
            </aside>

            <div className="min-h-screen lg:pl-72">
                <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Buka menu"
                        >
                            <Menu className="size-5" />
                        </button>
                        <div>
                            <p className="text-xs font-medium text-slate-400">SIMARU / {section}</p>
                            <h1 className="text-lg font-semibold leading-tight">{title}</h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                        <Link
                            href={route('notifications.index')}
                            aria-label="Notifikasi"
                            className="relative grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                            <Bell className="size-4" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </Link>

                        <Link href={route('profile.edit')} className="hidden items-center gap-3 sm:flex">
                            <div className="text-right">
                                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                                <p className="text-xs text-slate-500">
                                    {user.role === 'admin' ? 'Administrator' : kategoriLabel(user.kategori)} · {user.nrp_nip}
                                </p>
                            </div>
                            <div className="grid size-10 place-items-center rounded-full bg-cyan-50 font-semibold text-cyan-800">
                                {user.name.slice(0, 1).toUpperCase()}
                            </div>
                        </Link>
                    </div>
                </header>

                <main className="mx-auto max-w-7xl p-4 sm:p-8">
                    {flash.success && (
                        <div role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {flash.success}
                        </div>
                    )}
                    {flash.error && (
                        <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                            {flash.error}
                        </div>
                    )}
                    {flash.status && (
                        <div role="status" className="mb-6 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                            {flash.status}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
