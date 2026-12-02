import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { KeyRound, Plus, Power, Search, ShieldAlert, UserRoundPen, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import InputError from '@/components/input-error';
import AdminLayout from '@/layouts/AdminLayout';
import { formatDate, kategoriLabel } from '@/lib/simaru';
import { Paginated, SharedData, User } from '@/types';

interface Props {
    users: Paginated<User>;
    filters: {
        search: string;
        role: string;
        kategori: string;
        status: string;
    };
    defaultResetPassword: string;
}

export default function UsersIndex({ users, filters, defaultResetPassword }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? '');
    const [kategori, setKategori] = useState(filters.kategori ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [actionError, setActionError] = useState('');
    const [resetTarget, setResetTarget] = useState<User | null>(null);

    const { auth } = usePage<SharedData>().props;

    const resetForm = useForm({ new_password: '' });

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = {
            search: overrides?.search ?? search,
            role: overrides?.role ?? role,
            kategori: overrides?.kategori ?? kategori,
            status: overrides?.status ?? status,
        };
        router.get(
            route('admin.users.index'),
            {
                search: next.search || undefined,
                role: next.role || undefined,
                kategori: next.kategori || undefined,
                status: next.status || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const submitSearch = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    const toggleActive = (user: User) => {
        const verb = user.is_active ? 'Nonaktifkan' : 'Aktifkan kembali';
        if (!window.confirm(`${verb} akun ${user.name} (${user.nrp_nip})?`)) return;
        setActionError('');
        router.patch(
            route('admin.users.toggle-active', user.id),
            {},
            {
                preserveScroll: true,
                onError: (errors) => setActionError(errors.user ?? 'Status akun tidak dapat diubah.'),
            }
        );
    };

    const submitResetPassword = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!resetTarget) return;
        resetForm.post(route('admin.users.reset-password', resetTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setResetTarget(null);
                resetForm.reset();
            },
        });
    };

    return (
        <AdminLayout title="Data Pengguna">
            <Head title="Manajemen Pengguna" />

            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">ADMINISTRASI AKUN</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen Pengguna</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tambah akun dengan NRP/NIM/NIP, kelola kategori, reset password, atau nonaktifkan akun.
                    </p>
                </div>
                <Link
                    href={route('admin.users.create')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                >
                    <Plus className="size-4" />
                    Tambah Pengguna
                </Link>
            </div>

            {actionError && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    {actionError}
                </div>
            )}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <form onSubmit={submitSearch} className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, NRP/NIP, atau email..."
                            className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                        />
                    </div>
                    <select
                        value={role}
                        onChange={(e) => {
                            setRole(e.target.value);
                            applyFilter({ role: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Role</option>
                        <option value="admin">Admin</option>
                        <option value="user">User</option>
                    </select>
                    <select
                        value={kategori}
                        onChange={(e) => {
                            setKategori(e.target.value);
                            applyFilter({ kategori: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Kategori</option>
                        <option value="mahasiswa">Mahasiswa</option>
                        <option value="dosen">Dosen</option>
                        <option value="tendik">Tendik</option>
                        <option value="organisasi">Organisasi</option>
                    </select>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilter({ status: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </select>
                    <button
                        type="submit"
                        className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 md:col-span-2"
                    >
                        Cari
                    </button>
                </form>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500">
                            <tr>
                                <th className="px-6 py-3">PENGGUNA & NRP/NIP</th>
                                <th className="px-6 py-3">ROLE / KATEGORI</th>
                                <th className="px-6 py-3">KONTAK</th>
                                <th className="px-6 py-3">STATUS</th>
                                <th className="px-6 py-3">DIBUAT</th>
                                <th className="px-6 py-3 text-right">AKSI</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.data.map((user) => (
                                <tr key={user.id} className="hover:bg-slate-50/60">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                                                {user.name.slice(0, 1).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900">
                                                    {user.name}
                                                    {user.id === auth.user.id && (
                                                        <span className="ml-2 text-xs font-normal text-slate-400">(Anda)</span>
                                                    )}
                                                </p>
                                                <p className="mt-0.5 text-xs font-semibold text-cyan-800">{user.nrp_nip}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    user.role === 'admin'
                                                        ? 'bg-violet-50 text-violet-700'
                                                        : 'bg-blue-50 text-blue-700'
                                                }`}
                                            >
                                                {user.role === 'admin' ? 'Admin' : 'User'}
                                            </span>
                                            {user.kategori && (
                                                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                                    {kategoriLabel(user.kategori)}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-xs text-slate-600">
                                        <p>{user.email || '-'}</p>
                                        <p className="mt-0.5 text-slate-400">{user.no_hp || '-'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="space-y-1">
                                            <span
                                                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                                    user.is_active ? 'text-emerald-700' : 'text-slate-500'
                                                }`}
                                            >
                                                <span
                                                    className={`size-1.5 rounded-full ${
                                                        user.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                                                    }`}
                                                />
                                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                            {user.must_change_password && (
                                                <span className="block text-[11px] font-medium text-amber-700">
                                                    Wajib ganti password
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-xs text-slate-500">{formatDate(user.created_at)}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-end gap-1.5">
                                            <Link
                                                href={route('admin.users.edit', user.id)}
                                                title="Edit pengguna"
                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                            >
                                                <UserRoundPen className="size-3.5" />
                                                Edit
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    resetForm.reset();
                                                    setResetTarget(user);
                                                }}
                                                title="Reset password"
                                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                            >
                                                <KeyRound className="size-3.5" />
                                                Reset
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => toggleActive(user)}
                                                disabled={user.id === auth.user.id}
                                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                                                    user.is_active
                                                        ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                }`}
                                            >
                                                <Power className="size-3.5" />
                                                {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {users.data.length === 0 && (
                                <tr>
                                    <td className="px-6 py-14 text-center text-slate-500" colSpan={6}>
                                        Pengguna tidak ditemukan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-slate-500">
                        Menampilkan {users.from ?? 0}–{users.to ?? 0} dari {users.total} pengguna
                    </p>
                    <div className="flex flex-wrap gap-1">
                        {users.links.map((link, index) => (
                            <Link
                                key={index}
                                href={link.url ?? '#'}
                                preserveScroll
                                className={`min-w-9 rounded-lg px-3 py-2 text-center text-xs font-medium ${
                                    link.active
                                        ? 'bg-[#10253f] text-white'
                                        : link.url
                                          ? 'text-slate-600 hover:bg-slate-100'
                                          : 'pointer-events-none text-slate-300'
                                }`}
                            >
                                {link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {resetTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="text-lg font-semibold">Reset Password Pengguna</h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    {resetTarget.name} ({resetTarget.nrp_nip})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setResetTarget(null)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <form onSubmit={submitResetPassword} className="mt-5 space-y-4">
                            <div>
                                <label htmlFor="new_password" className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Password Sementara Baru (Opsional)
                                </label>
                                <input
                                    id="new_password"
                                    type="text"
                                    value={resetForm.data.new_password}
                                    onChange={(e) => resetForm.setData('new_password', e.target.value)}
                                    placeholder={`Kosongkan untuk default: ${defaultResetPassword}`}
                                    className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-cyan-600"
                                />
                                <InputError message={resetForm.errors.new_password} />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Setelah direset, pengguna akan otomatis diminta mengganti password saat login berikutnya.
                                </p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setResetTarget(null)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={resetForm.processing}
                                    className="rounded-xl bg-[#10253f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                                >
                                    {resetForm.processing ? 'Mereset...' : 'Reset Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
