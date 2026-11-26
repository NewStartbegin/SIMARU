import { Head, router, usePage } from '@inertiajs/react';
import { ArrowRight, BadgeCheck, Mail, ShieldCheck, UserRound } from 'lucide-react';
import UserLayout from '@/layouts/UserLayout';
import { SharedData } from '@/types';

export default function UserDashboard() {
    const user = usePage<SharedData>().props.auth.user;

    return (
        <UserLayout title="Dashboard">
            <Head title="Dashboard Pengguna" />
            <div className="mx-auto max-w-4xl">
                <section className="overflow-hidden rounded-3xl bg-[#10253f] p-7 text-white sm:p-10">
                    <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center"><div><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-cyan-200"><BadgeCheck className="size-4" />Akun aktif</span><h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">Halo, {user.name.split(' ')[0]}.</h2><p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">Selamat datang di SIMARU. Informasi akun Anda dapat dilihat di bawah ini.</p></div><div className="grid size-20 shrink-0 place-items-center self-start rounded-3xl bg-cyan-300 text-3xl font-semibold text-[#10253f] sm:self-center">{user.name.slice(0, 1).toUpperCase()}</div></div>
                </section>
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/[0.02] sm:p-8">
                    <div className="mb-6"><p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">PROFIL SAYA</p><h3 className="mt-2 text-lg font-semibold">Informasi akun</h3></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500"><UserRound className="size-4" />Nama lengkap</div><p className="font-medium">{user.name}</p></div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500"><Mail className="size-4" />Email</div><p className="break-all font-medium">{user.email}</p></div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:col-span-2"><div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500"><ShieldCheck className="size-4" />Role</div><p className="font-medium capitalize">{user.role}</p></div>
                    </div>
                    <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900"><ArrowRight className="mt-0.5 size-4 shrink-0" /><p>Jika informasi akun perlu diperbarui, silakan hubungi administrator SIMARU.</p></div>
                    <button onClick={() => router.post(route('logout'))} className="mt-6 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Keluar dari akun</button>
                </section>
            </div>
        </UserLayout>
    );
}
