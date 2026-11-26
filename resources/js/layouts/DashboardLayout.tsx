import { Head, Link, router, usePage } from '@inertiajs/react';
import { Building2, LogOut, Menu, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { SharedData } from '@/types';

export interface DashboardNavItem { label: string; href: string; active: boolean; }
interface Props { title: string; section: string; navItems: DashboardNavItem[]; children: ReactNode; }

export default function DashboardLayout({ title, section, navItems, children }: Props) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { auth, flash } = usePage<SharedData>().props;
    const user = auth.user;
    const logout = () => router.post(route('logout'));

    return (
        <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
            <Head title={title} />
            {mobileOpen && <button aria-label="Tutup navigasi" className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)} />}
            <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#10253f] text-white transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
                    <Link href={route('dashboard')} className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-cyan-300 text-[#10253f]"><Building2 className="size-5" /></div><div><p className="font-bold tracking-[0.16em]">SIMARU</p><p className="text-[11px] text-slate-300">Manajemen Ruangan</p></div></Link>
                    <button className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Tutup menu"><X className="size-5" /></button>
                </div>
                <div className="px-6 pt-8 pb-3 text-[10px] font-bold tracking-[0.18em] text-slate-400">MENU {section.toUpperCase()}</div>
                <nav className="space-y-1 px-3">{navItems.map((item) => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`block rounded-xl px-4 py-3 text-sm font-medium transition ${item.active ? 'bg-white/10 text-cyan-200' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>{item.label}</Link>)}</nav>
                <div className="mt-auto border-t border-white/10 p-4">
                    <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3"><div className="grid size-9 shrink-0 place-items-center rounded-full bg-cyan-300 font-semibold text-[#10253f]">{user.name.slice(0, 1).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-medium">{user.name}</p><p className="truncate text-xs text-slate-400">{user.email}</p></div></div>
                    <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5 hover:text-white"><LogOut className="size-4" />Keluar</button>
                </div>
            </aside>
            <div className="min-h-screen lg:pl-72">
                <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur sm:px-8">
                    <div className="flex items-center gap-3"><button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Buka menu"><Menu className="size-5" /></button><div><p className="text-xs font-medium text-slate-400">SIMARU / {section}</p><h1 className="text-lg font-semibold">{title}</h1></div></div>
                    <div className="hidden items-center gap-3 sm:flex"><div className="text-right"><p className="text-sm font-medium">{user.name}</p><p className="text-xs capitalize text-slate-500">{user.role}</p></div><div className="grid size-10 place-items-center rounded-full bg-cyan-50 font-semibold text-cyan-800">{user.name.slice(0, 1).toUpperCase()}</div></div>
                </header>
                <main className="mx-auto max-w-7xl p-5 sm:p-8">
                    {flash.success && <div role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{flash.success}</div>}
                    {flash.status && <div role="status" className="mb-6 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">{flash.status}</div>}
                    {children}
                </main>
            </div>
        </div>
    );
}
