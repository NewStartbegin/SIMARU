import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, CheckCircle2, CircleUserRound, Shield, ShieldCheck, Users, UserX } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';

interface Summary { total: number; admins: number; users: number; active: number; inactive: number; }
interface RecentUser { id: number; name: string; email: string; role: 'admin' | 'user'; is_active: boolean; created_at: string; }
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value));

export default function AdminDashboard({ stats, recentUsers }: { stats: Summary; recentUsers: RecentUser[] }) {
    const cards = [
        { label: 'Total Pengguna', value: stats.total, icon: Users, color: 'bg-blue-50 text-blue-700' },
        { label: 'Administrator', value: stats.admins, icon: Shield, color: 'bg-violet-50 text-violet-700' },
        { label: 'Pengguna', value: stats.users, icon: CircleUserRound, color: 'bg-cyan-50 text-cyan-700' },
        { label: 'Akun Aktif', value: stats.active, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
        { label: 'Akun Nonaktif', value: stats.inactive, icon: UserX, color: 'bg-amber-50 text-amber-700' },
    ];

    return (
        <AdminLayout title="Dashboard">
            <Head title="Dashboard Admin" />
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div><p className="text-sm font-medium text-cyan-700">RINGKASAN SISTEM</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Selamat datang kembali</h2><p className="mt-2 text-sm text-slate-500">Pantau akun dan aktivitas pengguna SIMARU dari satu tempat.</p></div>
                <Link href={route('admin.users.create')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]">Tambah pengguna<ArrowUpRight className="size-4" /></Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {cards.map(({ label, value, icon: Icon, color }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02]">
                    <div className="flex items-start justify-between"><div className={`grid size-10 place-items-center rounded-xl ${color}`}><Icon className="size-5" /></div><span className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-500">DATABASE</span></div>
                    <p className="mt-5 text-3xl font-semibold tracking-tight">{value.toLocaleString('id-ID')}</p><p className="mt-1 text-sm text-slate-500">{label}</p>
                </article>)}
            </div>
            <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><h3 className="font-semibold">Pengguna terbaru</h3><p className="mt-1 text-sm text-slate-500">Akun yang baru ditambahkan ke SIMARU.</p></div><Link href={route('admin.users.index')} className="text-sm font-semibold text-cyan-800 hover:text-cyan-950">Lihat semua pengguna</Link></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500"><tr><th className="px-6 py-3">NAMA PENGGUNA</th><th className="px-6 py-3">ROLE</th><th className="px-6 py-3">STATUS</th><th className="px-6 py-3">DIBUAT</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{recentUsers.map((user) => <tr key={user.id} className="hover:bg-slate-50/70"><td className="px-6 py-4"><p className="font-medium text-slate-900">{user.name}</p><p className="mt-0.5 text-xs text-slate-500">{user.email}</p></td><td className="px-6 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${user.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-700'}`}>{user.role === 'admin' ? 'Admin' : 'User'}</span></td><td className="px-6 py-4"><span className={`inline-flex items-center gap-1.5 text-xs font-medium ${user.is_active ? 'text-emerald-700' : 'text-slate-500'}`}><span className={`size-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />{user.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td className="px-6 py-4 text-slate-500">{date(user.created_at)}</td></tr>)}
                        {recentUsers.length === 0 && <tr><td className="px-6 py-12 text-center text-slate-500" colSpan={4}>Belum ada akun pengguna.</td></tr>}
                    </tbody>
                </table></div>
                <div className="flex items-center gap-2 border-t border-slate-100 px-6 py-4 text-xs text-slate-500"><ShieldCheck className="size-4 text-emerald-600" />Seluruh statistik diperbarui langsung dari basis data.</div>
            </section>
        </AdminLayout>
    );
}
