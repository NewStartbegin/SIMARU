import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, Building2, ChevronDown, ChevronLeft, ChevronRight, LogOut, LucideIcon, Menu, Moon, Sun, UserCog, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAppearance } from '@/hooks/use-appearance';
import { SharedData } from '@/types';

export interface DashboardNavItem {
    label: string;
    href: string;
    active: boolean;
    icon?: LucideIcon;
    badge?: number;
    group?: string;
}

interface Props {
    title: string;
    section: string;
    navItems: DashboardNavItem[];
    children: ReactNode;
    navigationStyle?: 'sidebar' | 'topbar';
}

export default function DashboardLayout({ title, navItems, children, navigationStyle = 'sidebar' }: Props) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const isTopBar = navigationStyle === 'topbar';
    const isCollapsed = sidebarCollapsed && !mobileOpen;
    const { auth, flash, notifications } = usePage<SharedData>().props;
    const unreadCount = notifications?.unread_count ?? 0;
    const { appearance, updateAppearance } = useAppearance();
    const isDark = appearance === 'dark' || (
        appearance === 'system'
        && typeof window !== 'undefined'
        && window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    const primaryNavItems = navItems.filter(
        (item) => item.href !== route('notifications.index') && item.href !== route('profile.edit'),
    );

    const logout = () => router.post(route('logout'));

    return (
        <div className={`min-h-screen bg-[#f5f7fb] text-slate-900 transition-[padding] dark:bg-slate-950 dark:text-slate-100 ${isTopBar ? '' : sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
            <Head title={title} />
            <aside className={`${isTopBar ? 'hidden' : `fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col border-r border-slate-200 bg-white shadow-sm transition-[width,transform] duration-200 dark:border-slate-700 dark:bg-slate-900 ${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'} lg:visible lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'}`}`}>
                <div className={`flex h-[68px] shrink-0 items-center border-b border-slate-200 dark:border-slate-700 ${isCollapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
                    <Link href={route('dashboard')} title="SIMARU" className="flex min-w-0 items-center gap-2.5">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#10253f] text-cyan-300">
                            <Building2 className="size-5" />
                        </span>
                        {!isCollapsed && (
                            <span className="min-w-0 leading-tight">
                                <span className="block text-sm font-extrabold tracking-[0.14em] text-[#10253f] dark:text-white">SIMARU</span>
                                <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">Prodi Informatika</span>
                            </span>
                        )}
                    </Link>
                    <button
                        type="button"
                        onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                        aria-label={sidebarCollapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
                        title={sidebarCollapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
                        className={`hidden size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white lg:grid ${sidebarCollapsed ? 'absolute top-[76px] right-[-18px] z-10 rounded-full border border-slate-200 bg-white shadow dark:border-slate-700 dark:bg-slate-900' : ''}`}
                    >
                        {sidebarCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
                    </button>
                </div>

                <nav aria-label="Navigasi utama" className="flex-1 space-y-1 overflow-y-auto p-3">
                    {primaryNavItems.map((item) => {
                        if (item.group && primaryNavItems.find((candidate) => candidate.group === item.group) !== item) {
                            return null;
                        }

                        if (item.group) {
                            const groupedItems = primaryNavItems.filter((candidate) => candidate.group === item.group);
                            const GroupIcon = item.icon;
                            if (!isCollapsed) {
                                return (
                                    <Collapsible key={item.group} defaultOpen={groupedItems.some((candidate) => candidate.active)} className="space-y-1">
                                        <CollapsibleTrigger asChild>
                                            <button
                                                type="button"
                                                className={`group relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition ${
                                                    groupedItems.some((candidate) => candidate.active)
                                                        ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                                }`}
                                            >
                                                {GroupIcon && <GroupIcon className="size-4 shrink-0" />}
                                                <span className="min-w-0 flex-1 truncate">{item.group}</span>
                                                <ChevronDown className="size-3 shrink-0 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
                                            </button>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent className="space-y-1 border-l border-slate-200 pl-3 ml-5 dark:border-slate-700">
                                            {groupedItems.map((groupedItem) => {
                                                const ItemIcon = groupedItem.icon;
                                                return (
                                                    <Link
                                                        key={groupedItem.href}
                                                        href={groupedItem.href}
                                                        prefetch="hover"
                                                        onClick={() => setMobileOpen(false)}
                                                        aria-current={groupedItem.active ? 'page' : undefined}
                                                        className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                                                            groupedItem.active
                                                                ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                                        }`}
                                                    >
                                                        {ItemIcon && <ItemIcon className="size-4 shrink-0" />}
                                                        <span className="min-w-0 truncate">{groupedItem.label}</span>
                                                    </Link>
                                                );
                                            })}
                                        </CollapsibleContent>
                                    </Collapsible>
                                );
                            }

                            return (
                                <DropdownMenu key={item.group}>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            title={isCollapsed ? item.group : undefined}
                                            className={`relative flex min-h-10 w-full items-center gap-3 rounded-lg text-left text-sm font-medium transition ${
                                                isCollapsed ? 'justify-center px-2' : 'px-3'
                                            } ${
                                                groupedItems.some((candidate) => candidate.active)
                                                    ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                            }`}
                                        >
                                            {GroupIcon && <GroupIcon className="size-4 shrink-0" />}
                                            {!isCollapsed && <span className="min-w-0 flex-1 truncate">{item.group}</span>}
                                            <ChevronDown className={`size-3 shrink-0 opacity-60 ${isCollapsed ? 'absolute right-2' : ''}`} />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        side={isCollapsed ? 'right' : 'bottom'}
                                        align="start"
                                        className="w-52 border-slate-200 bg-white p-1 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                    >
                                        {groupedItems.map((groupedItem) => {
                                            const ItemIcon = groupedItem.icon;
                                            return (
                                                <DropdownMenuItem key={groupedItem.href} asChild className="h-10 cursor-pointer rounded-md focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                                    <Link href={groupedItem.href} prefetch="hover" onClick={() => setMobileOpen(false)}>
                                                        {ItemIcon && <ItemIcon />}
                                                        {groupedItem.label}
                                                    </Link>
                                                </DropdownMenuItem>
                                            );
                                        })}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            );
                        }

                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch="hover"
                                onClick={() => setMobileOpen(false)}
                                title={isCollapsed ? item.label : undefined}
                                aria-current={item.active ? 'page' : undefined}
                                className={`relative flex min-h-10 items-center gap-3 rounded-lg text-sm font-medium transition ${
                                    isCollapsed ? 'justify-center px-2' : 'px-3'
                                } ${
                                    item.active
                                        ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                {Icon && <Icon className="size-4 shrink-0" />}
                                {!isCollapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                                {typeof item.badge === 'number' && item.badge > 0 && (
                                    <span className={`grid min-w-5 place-items-center rounded-full bg-[#10253f] px-1 text-[10px] font-semibold text-white ${isCollapsed ? 'absolute top-0 right-0' : ''}`}>
                                        {item.badge > 99 ? '99+' : item.badge}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="shrink-0 space-y-1 border-t border-slate-200 p-3 dark:border-slate-700">
                    <Link
                        href={route('notifications.index')}
                        prefetch="hover"
                        onClick={() => setMobileOpen(false)}
                        title={isCollapsed ? 'Notifikasi' : undefined}
                        className={`relative flex min-h-10 items-center gap-3 rounded-lg text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${
                            isCollapsed ? 'justify-center px-2' : 'px-3'
                        }`}
                    >
                        <Bell className="size-4 shrink-0" />
                        {!isCollapsed && <span className="flex-1">Notifikasi</span>}
                        {unreadCount > 0 && (
                            <span className={`grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ${isCollapsed ? 'absolute top-0 right-0' : ''}`}>
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </Link>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                title={isCollapsed ? 'Profil dan pengaturan' : undefined}
                                className={`flex min-h-10 w-full items-center gap-3 rounded-lg text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${
                                    isCollapsed ? 'justify-center px-2' : 'px-3'
                                }`}
                            >
                                <UserCog className="size-4 shrink-0" />
                                {!isCollapsed && <span className="flex-1 text-left">Profil & pengaturan</span>}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            side={isCollapsed ? 'right' : 'top'}
                            align={isCollapsed ? 'start' : 'end'}
                            sideOffset={8}
                            className="w-64 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <div className="flex items-center gap-3 px-2 py-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#10253f] text-sm font-semibold text-cyan-200">
                                    {auth.user.name.slice(0, 1).toUpperCase()}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{auth.user.name}</span>
                                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{auth.user.email || auth.user.nrp_nip}</span>
                                </span>
                            </div>
                            <DropdownMenuSeparator className="my-1 bg-slate-200 dark:bg-slate-700" />
                            <DropdownMenuItem asChild className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                <Link href={route('profile.edit')}>
                                    <UserCog />
                                    Lihat profil
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => updateAppearance(isDark ? 'light' : 'dark')}
                                className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white"
                            >
                                {isDark ? <Sun /> : <Moon />}
                                {isDark ? 'Tema terang' : 'Tema gelap'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="my-1 bg-slate-200 dark:bg-slate-700" />
                            <DropdownMenuItem onSelect={logout} className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                <LogOut />
                                Keluar
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </aside>

            {mobileOpen && !isTopBar && (
                <button
                    type="button"
                    aria-label="Tutup menu"
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
                />
            )}

            <header className={`sticky top-0 z-20 border-b border-slate-200 bg-white/95 shadow-sm shadow-slate-900/[0.02] backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 ${isTopBar ? '' : 'lg:hidden'}`}>
                <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => setMobileOpen((open) => !open)}
                        aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
                        aria-expanded={mobileOpen}
                        className={`grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 ${isTopBar ? 'lg:hidden' : ''}`}
                    >
                        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                    </button>
                    <div className="flex shrink-0 items-center gap-3">
                        <Link href={route('dashboard')} className="flex shrink-0 items-center gap-2.5">
                            <span className="grid size-10 place-items-center rounded-xl bg-[#10253f] text-cyan-300">
                                <Building2 className="size-5" />
                            </span>
                            <span className="leading-tight">
                                <span className="block text-sm font-extrabold tracking-[0.14em] text-[#10253f]">SIMARU</span>
                                <span className="block text-[10px] text-slate-500">Prodi Informatika</span>
                            </span>
                        </Link>
                    </div>

                    <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex">
                        {primaryNavItems.map((item) => {
                            if (item.group && primaryNavItems.find((candidate) => candidate.group === item.group) !== item) {
                                return null;
                            }

                            if (item.group) {
                                const groupedItems = primaryNavItems.filter((candidate) => candidate.group === item.group);
                                const GroupIcon = item.icon;
                                return (
                                    <DropdownMenu key={item.group}>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition xl:px-3 xl:text-xs ${
                                                    groupedItems.some((candidate) => candidate.active)
                                                        ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                                }`}
                                            >
                                                {GroupIcon && <GroupIcon className="size-3.5 shrink-0" />}
                                                {item.group}
                                                <ChevronDown className="size-3 opacity-60" />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="start" className="w-48 border-slate-200 bg-white p-1 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                            {groupedItems.map((groupedItem) => {
                                                const ItemIcon = groupedItem.icon;
                                                return (
                                                    <DropdownMenuItem key={groupedItem.href} asChild className="h-9 cursor-pointer rounded-md focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                                        <Link href={groupedItem.href} prefetch="hover">
                                                            {ItemIcon && <ItemIcon />}
                                                            {groupedItem.label}
                                                        </Link>
                                                    </DropdownMenuItem>
                                                );
                                            })}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                );
                            }

                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch="hover"
                                    onClick={() => setMobileOpen(false)}
                                    className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition xl:px-3 xl:text-xs ${
                                        item.active
                                            ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                    }`}
                                >
                                    {Icon && <Icon className="size-3.5 shrink-0" />}
                                    {item.label}
                                    {typeof item.badge === 'number' && item.badge > 0 && (
                                        <span className="grid min-w-5 place-items-center rounded-full bg-[#10253f] px-1 text-[10px] font-semibold text-white">
                                            {item.badge > 99 ? '99+' : item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <Link
                            href={route('notifications.index')}
                            aria-label="Notifikasi"
                            className="relative grid size-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                        >
                            <Bell className="size-4" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </Link>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    aria-label="Menu profil"
                                    title="Profil"
                                    className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                                >
                                    <UserCog className="size-4" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                <div className="flex items-center gap-3 px-2 py-3">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#10253f] text-sm font-semibold text-cyan-200">
                                        {auth.user.name.slice(0, 1).toUpperCase()}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{auth.user.name}</span>
                                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{auth.user.email || auth.user.nrp_nip}</span>
                                    </span>
                                </div>
                                <DropdownMenuSeparator className="my-1 bg-slate-200 dark:bg-slate-700" />
                                <DropdownMenuItem asChild className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                    <Link href={route('profile.edit')}>
                                        <UserCog />
                                        Lihat profil
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onSelect={() => updateAppearance(isDark ? 'light' : 'dark')}
                                    className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white"
                                >
                                    {isDark ? <Sun /> : <Moon />}
                                    {isDark ? 'Tema terang' : 'Tema gelap'}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="my-1 bg-slate-200 dark:bg-slate-700" />
                                <DropdownMenuItem onSelect={logout} className="h-10 cursor-pointer rounded-lg px-2.5 text-sm focus:bg-slate-100 focus:text-[#10253f] dark:focus:bg-slate-800 dark:focus:text-white">
                                    <LogOut />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                    </div>
                </div>

                {isTopBar && mobileOpen && (
                    <nav aria-label="Navigasi utama" className="space-y-1 border-t border-slate-200 p-3 dark:border-slate-700 lg:hidden">
                        {primaryNavItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch="hover"
                                    onClick={() => setMobileOpen(false)}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                                        item.active
                                            ? 'bg-slate-100 text-[#10253f] dark:bg-slate-800 dark:text-white'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                                    }`}
                                >
                                    {Icon && <Icon className="size-4 shrink-0" />}
                                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                    {typeof item.badge === 'number' && item.badge > 0 && (
                                        <span className="grid min-w-5 place-items-center rounded-full bg-[#10253f] px-1 text-[10px] font-semibold text-white">
                                            {item.badge > 99 ? '99+' : item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                )}

            </header>

            <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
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
    );
}
