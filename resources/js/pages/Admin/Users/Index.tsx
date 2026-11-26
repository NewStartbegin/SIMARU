import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Search, ShieldAlert, UserRoundPen } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { SharedData, User } from '@/types';

interface PageLink { url: string | null; label: string; active: boolean; }
interface UserPage { data: User[]; links: PageLink[]; current_page: number; last_page: number; from: number | null; to: number | null; total: number; }
interface Props { users: UserPage; filters: { search: string }; }
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value));

export default function UsersIndex({ users, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [actionError, setActionError] = useState('');
    const { auth } = usePage<SharedData>().props;
    const submitSearch = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); router.get(route('admin.users.index'), { search: search || undefined }, { preserveState: true, replace: true }); };
    const deleteUser = (user: User) => {
        if (!window.confirm('Hapus akun ' + user.name + '? Tindakan ini tidak dapat dibatalkan.')) return;
        setActionError('');
        router.delete(route('admin.users.destroy', user.id), { onError: (errors) => setActionError(errors.user ?? 'Akun tidak dapat dihapus.') });
    };

    return (
        <AdminLayout title="Manajemen Pengguna">
            <Head title="Manajemen Pengguna" />
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-cyan-700">ADMINISTRASI AKUN</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen pengguna</h2><p className="mt-2 text-sm text-slate-500">Kelola akun Admin dan User SIMARU.</p></div><Link href={route('admin.users.create')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"><Plus className="size-4" />Tambah pengguna</Link></div>
            {actionError && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><ShieldAlert className="mt-0.5 size-4 shrink-0" />{actionError}</div>}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
                <form onSubmit={submitSearch} className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div><h3 className="font-semibold">Daftar akun</h3><p className="mt-1 text-sm text-slate-500">{users.total} pengguna terdaftar</p></div>
                    <div className="flex gap-2"><div className="relative min-w-0 flex-1 sm:w-72"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau email" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15" /></div><button type="submit" className="rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cari</button></div>
                </form>
                <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm">
                    <thead className="bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500"><tr><th className="px-6 py-3">PENGGUNA</th><th className="px-6 py-3">ROLE</th><th className="px-6 py-3">STATUS</th><th className="px-6 py-3">TANGGAL DIBUAT</th><th className="px-6 py-3 text-right">AKSI</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{users.data.map((user) => <tr key={user.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4"><div className="flex items-center gap-3"><div className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">{user.name.slice(0, 1).toUpperCase()}</div><div><p className="font-medium text-slate-900">{user.name}{user.id === auth.user.id && <span className="ml-2 text-xs font-normal text-slate-400">(Anda)</span>}</p><p className="mt-0.5 text-xs text-slate-500">{user.email}</p></div></div></td>
                        <td className="px-6 py-4"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-medium ' + (user.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-700')}>{user.role === 'admin' ? 'Admin' : 'User'}</span></td>
                        <td className="px-6 py-4"><span className={'inline-flex items-center gap-1.5 text-xs font-medium ' + (user.is_active ? 'text-emerald-700' : 'text-slate-500')}><span className={'size-1.5 rounded-full ' + (user.is_active ? 'bg-emerald-500' : 'bg-slate-400')} />{user.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                        <td className="px-6 py-4 text-slate-500">{date(user.created_at)}</td>
                        <td className="px-6 py-4"><div className="flex justify-end gap-2"><Link href={route('admin.users.edit', user.id)} aria-label={'Edit ' + user.name} className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-800"><UserRoundPen className="size-4" /></Link><button onClick={() => deleteUser(user)} disabled={user.id === auth.user.id} aria-label={'Hapus ' + user.name} title={user.id === auth.user.id ? 'Anda tidak dapat menghapus akun sendiri' : 'Hapus pengguna'} className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40">Hapus</button></div></td>
                    </tr>)}
                        {users.data.length === 0 && <tr><td className="px-6 py-14 text-center text-slate-500" colSpan={5}>Pengguna tidak ditemukan.</td></tr>}
                    </tbody>
                </table></div>
                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><p className="text-xs text-slate-500">Menampilkan {users.from ?? 0}–{users.to ?? 0} dari {users.total} pengguna</p><div className="flex flex-wrap gap-1">{users.links.map((link, index) => <Link key={index} href={link.url ?? '#'} preserveScroll className={'min-w-9 rounded-lg px-3 py-2 text-center text-xs font-medium ' + (link.active ? 'bg-[#10253f] text-white' : link.url ? 'text-slate-600 hover:bg-slate-100' : 'pointer-events-none text-slate-300')}>{link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}</Link>)}</div></div>
            </section>
        </AdminLayout>
    );
}
