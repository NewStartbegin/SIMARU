import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronDown, Dices, Eye, EyeOff, Info, KeyRound, MoreHorizontal, Plus, Power, Search, ShieldAlert, SlidersHorizontal, Trash2, UserRoundPen, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import UserForm from '@/components/UserForm';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import AdminLayout from '@/layouts/AdminLayout';
import { formatDate, formatDateTime, kategoriLabel } from '@/lib/simaru';
import { generateRandomPassword } from '@/lib/password';
import { Paginated, SharedData, User } from '@/types';

interface Props {
    users: Paginated<User>;
    filters: {
        search: string;
        role: string;
        kategori: string;
        status: string;
    };
}

export default function UsersIndex({ users, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? '');
    const [kategori, setKategori] = useState(filters.kategori ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [draftRole, setDraftRole] = useState(filters.role ?? '');
    const [draftKategori, setDraftKategori] = useState(filters.kategori ?? '');
    const [draftStatus, setDraftStatus] = useState(filters.status ?? '');
    const filterDropdown = useRef<HTMLDetailsElement>(null);
    const [actionError, setActionError] = useState('');
    const [detailTarget, setDetailTarget] = useState<User | null>(null);
    const [editTarget, setEditTarget] = useState<User | null>(null);
    const [confirmationTarget, setConfirmationTarget] = useState<{ mode: 'status' | 'delete'; user: User } | null>(null);
    const [isProcessingConfirmation, setIsProcessingConfirmation] = useState(false);
    const [resetTarget, setResetTarget] = useState<User | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createdCredential, setCreatedCredential] = useState<{ name: string; nrpNip: string; password: string } | null>(null);
    const [showResetPassword, setShowResetPassword] = useState(false);
    const [resetResult, setResetResult] = useState<{ name: string; nrpNip: string; password: string } | null>(null);

    const { auth } = usePage<SharedData>().props;

    const resetForm = useForm({ new_password: '' });
    const activeFilterCount = Number(Boolean(role)) + Number(Boolean(kategori)) + Number(Boolean(status));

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

    useEffect(() => {
        const normalizedSearch = search.trim();
        if (normalizedSearch === (filters.search ?? '')) return;

        const timeout = window.setTimeout(() => {
            router.get(
                route('admin.users.index'),
                {
                    search: normalizedSearch || undefined,
                    role: role || undefined,
                    kategori: kategori || undefined,
                    status: status || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    only: ['users', 'filters'],
                    showProgress: false,
                },
            );
        }, 200);

        return () => window.clearTimeout(timeout);
    }, [search, filters.search, role, kategori, status]);

    const openFilters = () => {
        setDraftRole(role);
        setDraftKategori(kategori);
        setDraftStatus(status);
    };

    const applyUserFilters = () => {
        setRole(draftRole);
        setKategori(draftKategori);
        setStatus(draftStatus);
        applyFilter({ role: draftRole, kategori: draftKategori, status: draftStatus });
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const clearUserFilters = () => {
        setDraftRole('');
        setDraftKategori('');
        setDraftStatus('');
        setRole('');
        setKategori('');
        setStatus('');
        applyFilter({ role: '', kategori: '', status: '' });
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const openResetPassword = (user: User) => {
        resetForm.reset();
        resetForm.clearErrors();
        setResetResult(null);
        setShowResetPassword(false);
        setResetTarget(user);
    };

    const toggleActive = (user: User) => {
        setActionError('');
        router.patch(
            route('admin.users.toggle-active', user.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setConfirmationTarget(null),
                onError: (errors) => setActionError(errors.user ?? 'Status akun tidak dapat diubah.'),
                onFinish: () => setIsProcessingConfirmation(false),
            }
        );
    };

    const submitResetPassword = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!resetTarget) return;
        resetForm.post(route('admin.users.reset-password', resetTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setResetResult({
                    name: resetTarget.name,
                    nrpNip: resetTarget.nrp_nip,
                    password: resetForm.data.new_password,
                });
            },
        });
    };

    const deleteUser = (user: User) => {
        setActionError('');
        router.delete(route('admin.users.destroy', user.id), {
            preserveScroll: true,
            onSuccess: () => setConfirmationTarget(null),
            onError: (errors) => setActionError(errors.user ?? 'Pengguna tidak dapat dihapus.'),
            onFinish: () => setIsProcessingConfirmation(false),
        });
    };

    const confirmAccountAction = () => {
        if (!confirmationTarget || isProcessingConfirmation) return;
        setIsProcessingConfirmation(true);
        if (confirmationTarget.mode === 'status') {
            toggleActive(confirmationTarget.user);
        } else {
            deleteUser(confirmationTarget.user);
        }
    };

    return (
        <AdminLayout title="Data Pengguna">
            <Head title="Manajemen Pengguna" />

            <div className="mb-5">
                <div>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen Pengguna</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Kelola akun dan akses pengguna SIMARU.
                    </p>
                </div>
            </div>

            {actionError && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    {actionError}
                </div>
            )}

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                        <span>Semua Pengguna</span>
                        <span className="font-semibold text-slate-900">{users.total.toLocaleString('id-ID')}</span>
                        <span>akun</span>
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-y border-slate-200 bg-slate-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        type="button"
                        onClick={() => {
                            setCreatedCredential(null);
                            setCreateOpen(true);
                        }}
                        className="inline-flex h-9 w-fit shrink-0 items-center justify-center gap-2 rounded-md bg-[#10253f] px-3 text-xs font-semibold text-white transition hover:bg-[#183858]"
                    >
                        <Plus className="size-4" />
                        Tambah pengguna
                    </button>
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:justify-end">
                        <div className="relative min-w-0 flex-1 sm:w-48 sm:flex-none">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, NRP/NIP, atau email..."
                                className="h-9 w-full rounded-md border border-slate-200 bg-white pr-3 pl-9 text-xs outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                            />
                        </div>
                    <details
                        ref={filterDropdown}
                        onToggle={(event) => {
                            if (event.currentTarget.open) openFilters();
                        }}
                        className="relative shrink-0"
                    >
                    <summary className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                        <SlidersHorizontal className="size-3.5" />
                        Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                        <ChevronDown className="size-3.5" />
                    </summary>
                    <div className="absolute top-full right-0 z-40 mt-2 w-[min(90vw,20rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                        <div>
                            <label htmlFor="user-filter-role" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Role
                            </label>
                            <select
                                id="user-filter-role"
                                value={draftRole}
                                onChange={(event) => setDraftRole(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                            >
                                <option value="">Semua Role</option>
                                <option value="admin">Admin</option>
                                <option value="user">User</option>
                            </select>
                        </div>
                        <div className="mt-3">
                            <label htmlFor="user-filter-category" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Kategori
                            </label>
                            <select
                                id="user-filter-category"
                                value={draftKategori}
                                onChange={(event) => setDraftKategori(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                            >
                                <option value="">Semua Kategori</option>
                                <option value="mahasiswa">Mahasiswa</option>
                                <option value="dosen">Dosen</option>
                                <option value="tendik">Tendik</option>
                                <option value="organisasi">Organisasi</option>
                            </select>
                        </div>
                        <div className="mt-3">
                            <label htmlFor="user-filter-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Status
                            </label>
                            <select
                                id="user-filter-status"
                                value={draftStatus}
                                onChange={(event) => setDraftStatus(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                            >
                                <option value="">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                            </select>
                        </div>
                        <div className="mt-4 flex justify-between border-t border-slate-100 pt-3">
                            <button
                                type="button"
                                onClick={clearUserFilters}
                                className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                            >
                                Hapus
                            </button>
                            <button
                                type="button"
                                onClick={applyUserFilters}
                                className="h-9 rounded-lg bg-[#10253f] px-3 text-sm font-semibold text-white hover:bg-[#183858]"
                            >
                                Terapkan
                            </button>
                        </div>
                    </div>
                </details>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold tracking-[0.08em] text-slate-500">
                            <tr>
                                <th className="px-4 py-3">PENGGUNA</th>
                                <th className="px-4 py-3">ROLE / KATEGORI</th>
                                <th className="px-4 py-3">KONTAK</th>
                                <th className="px-4 py-3">STATUS</th>
                                <th className="px-4 py-3">LOGIN TERAKHIR</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.data.map((user) => (
                                <tr key={user.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                                                {user.name.slice(0, 1).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="text-[13px] font-medium text-slate-900">
                                                    {user.name}
                                                    {user.id === auth.user.id && (
                                                        <span className="ml-2 text-xs font-normal text-slate-400">(Anda)</span>
                                                    )}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-slate-500">{user.nrp_nip}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span
                                                className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700"
                                            >
                                                {user.role === 'admin' ? 'Admin' : 'User'}
                                            </span>
                                            {user.kategori && (
                                                <span className="inline-flex rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600">
                                                    {kategoriLabel(user.kategori)}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-600">
                                        <p>{user.email || '-'}</p>
                                        <p className="mt-0.5 text-slate-400">{user.no_hp || '-'}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="space-y-1">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                                                <span
                                                    className={`size-1.5 rounded-full ${
                                                        user.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                                                    }`}
                                                />
                                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500">
                                        {user.last_login_at ? formatDateTime(user.last_login_at) : 'Belum pernah login'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <button
                                                        type="button"
                                                        aria-label={`Aksi untuk ${user.name}`}
                                                        className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                                                    >
                                                        <MoreHorizontal className="size-5" />
                                                    </button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-48 border-slate-200 bg-white text-slate-700">
                                                    <DropdownMenuItem
                                                                onSelect={() => setDetailTarget(user)}
                                                        className="cursor-pointer focus:bg-slate-100 focus:text-slate-900"
                                                    >
                                                        <Info />
                                                        Detail akun
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onSelect={() => setEditTarget(user)}
                                                        className="cursor-pointer focus:bg-slate-100 focus:text-slate-900"
                                                    >
                                                        <UserRoundPen />
                                                        Edit akun
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onSelect={() => openResetPassword(user)}
                                                        className="cursor-pointer focus:bg-slate-100 focus:text-slate-900"
                                                    >
                                                        <KeyRound />
                                                        Reset password
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator className="bg-slate-200" />
                                                    <DropdownMenuItem
                                                        disabled={user.id === auth.user.id}
                                                        onSelect={() => {
                                                            setActionError('');
                                                            setConfirmationTarget({ mode: 'status', user });
                                                        }}
                                                        className="cursor-pointer focus:bg-slate-100 focus:text-slate-900"
                                                    >
                                                        <Power />
                                                        {user.is_active ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        disabled={user.id === auth.user.id}
                                                        onSelect={() => {
                                                            setActionError('');
                                                            setConfirmationTarget({ mode: 'delete', user });
                                                        }}
                                                        className="cursor-pointer focus:bg-slate-100 focus:text-slate-900"
                                                    >
                                                        <Trash2 />
                                                        Hapus akun
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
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

                <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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

            {detailTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
                    <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">DETAIL AKUN</p>
                                <h3 className="mt-1 text-xl font-semibold">{detailTarget.name}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailTarget(null)}
                                aria-label="Tutup detail akun"
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <dl className="mt-5 grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                            <div>
                                <dt className="text-xs text-slate-500">NRP / NIM / NIP</dt>
                                <dd className="mt-1 font-medium text-slate-900">{detailTarget.nrp_nip}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-500">Status</dt>
                                <dd className="mt-1 font-medium text-slate-900">{detailTarget.is_active ? 'Aktif' : 'Nonaktif'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-500">Role</dt>
                                <dd className="mt-1 font-medium text-slate-900">{detailTarget.role === 'admin' ? 'Admin' : 'User'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-500">Kategori</dt>
                                <dd className="mt-1 font-medium text-slate-900">{detailTarget.kategori ? kategoriLabel(detailTarget.kategori) : '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-500">Email</dt>
                                <dd className="mt-1 break-all font-medium text-slate-900">{detailTarget.email || '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-500">No. HP / WhatsApp</dt>
                                <dd className="mt-1 font-medium text-slate-900">{detailTarget.no_hp || '-'}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-xs text-slate-500">Tanggal dibuat</dt>
                                <dd className="mt-1 font-medium text-slate-900">{formatDate(detailTarget.created_at)}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-xs text-slate-500">Login terakhir</dt>
                                <dd className="mt-1 font-medium text-slate-900">
                                    {detailTarget.last_login_at ? formatDateTime(detailTarget.last_login_at) : 'Belum pernah login'}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-5 flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    openResetPassword(detailTarget);
                                    setDetailTarget(null);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100"
                            >
                                <KeyRound className="size-4" />
                                Reset Password
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditTarget(detailTarget);
                                    setDetailTarget(null);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10253f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183858]"
                            >
                                <UserRoundPen className="size-4" />
                                Edit Akun
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <DialogPrimitive.Root
                open={editTarget !== null}
                onOpenChange={(open) => {
                    if (!open) setEditTarget(null);
                }}
            >
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                    <DialogPrimitive.Content className="fixed inset-0 z-50 flex max-h-[100dvh] w-full flex-col overflow-y-auto bg-white p-5 shadow-xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
                        <DialogPrimitive.Close
                            aria-label="Tutup popup"
                            className="absolute top-4 right-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                            <X className="size-4" />
                        </DialogPrimitive.Close>
                        {editTarget && (
                            <>
                                <div className="mb-5 pr-10">
                                    <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">PERBARUI AKUN</p>
                                    <DialogPrimitive.Title className="mt-1 text-xl font-semibold text-slate-900">
                                        Edit {editTarget.name}
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="mt-1 text-sm text-slate-500">
                                        Perbarui identitas, kategori, status aktif, atau password pengguna.
                                    </DialogPrimitive.Description>
                                </div>
                                <UserForm
                                    key={editTarget.id}
                                    mode="edit"
                                    user={editTarget}
                                    onCancel={() => setEditTarget(null)}
                                    onSaved={() => setEditTarget(null)}
                                />
                            </>
                        )}
                    </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>

            <DialogPrimitive.Root
                open={confirmationTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !isProcessingConfirmation) {
                        setConfirmationTarget(null);
                        setActionError('');
                    }
                }}
            >
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                    <DialogPrimitive.Content className="fixed inset-0 z-50 flex max-h-[100dvh] w-full flex-col justify-center overflow-y-auto bg-white p-6 shadow-xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
                        {confirmationTarget && (
                            <>
                                <div className={`mx-auto grid size-12 place-items-center rounded-full ${confirmationTarget.mode === 'delete' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {confirmationTarget.mode === 'delete' ? <Trash2 className="size-5" /> : <Power className="size-5" />}
                                </div>
                                <DialogPrimitive.Title className="mt-4 text-center text-lg font-semibold text-slate-900">
                                    {confirmationTarget.mode === 'delete' ? 'Hapus akun pengguna?' : `${confirmationTarget.user.is_active ? 'Nonaktifkan' : 'Aktifkan kembali'} akun?`}
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="mt-2 text-center text-sm leading-6 text-slate-600">
                                    {confirmationTarget.mode === 'delete'
                                        ? confirmationTarget.user.has_booking_history
                                            ? `Akun ${confirmationTarget.user.name} (${confirmationTarget.user.nrp_nip}) memiliki riwayat peminjaman. Jika dihapus, peminjaman yang diajukan dan notifikasi terkait ikut terhapus. Keterkaitan sebagai dosen PJ atau penyetuju pada peminjaman lain juga akan dihapus.`
                                            : `Akun ${confirmationTarget.user.name} (${confirmationTarget.user.nrp_nip}) akan dihapus permanen. Notifikasi terkait akun juga akan dihapus.`
                                        : `Status akun ${confirmationTarget.user.name} (${confirmationTarget.user.nrp_nip}) akan diubah menjadi ${confirmationTarget.user.is_active ? 'nonaktif' : 'aktif'}.`}
                                </DialogPrimitive.Description>
                                {actionError && (
                                    <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                                        {actionError}
                                    </div>
                                )}
                                <div className="mt-6 flex justify-end gap-2">
                                    <DialogPrimitive.Close
                                        disabled={isProcessingConfirmation}
                                        onClick={() => setActionError('')}
                                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                                    >
                                        Batal
                                    </DialogPrimitive.Close>
                                    <button
                                        type="button"
                                        disabled={isProcessingConfirmation}
                                        onClick={confirmAccountAction}
                                        className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${confirmationTarget.mode === 'delete' ? 'bg-rose-700 hover:bg-rose-800' : 'bg-[#10253f] hover:bg-[#183858]'}`}
                                    >
                                        {isProcessingConfirmation
                                            ? 'Memproses...'
                                            : confirmationTarget.mode === 'delete'
                                              ? 'Hapus akun'
                                              : confirmationTarget.user.is_active
                                                ? 'Nonaktifkan akun'
                                                : 'Aktifkan kembali'}
                                    </button>
                                </div>
                            </>
                        )}
                    </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>

            {createOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
                    <div className="my-auto w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
                        <div className="mb-5 flex items-start justify-between">
                            <div>
                                <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">AKUN BARU</p>
                                <h3 className="mt-1 text-xl font-semibold">Tambah Pengguna</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setCreatedCredential(null);
                                    setCreateOpen(false);
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="size-5" />
                            </button>
                        </div>
                        {createdCredential ? (
                            <div className="space-y-4">
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                                    Akun <strong>{createdCredential.name}</strong> berhasil dibuat.
                                </div>
                                <div className="rounded-xl border border-slate-200 p-4">
                                    <p className="text-xs text-slate-500">NRP / NIM / NIP</p>
                                    <p className="mt-1 font-mono font-semibold">{createdCredential.nrpNip}</p>
                                    <p className="mt-3 text-xs text-slate-500">Password</p>
                                    <p className="mt-1 break-all font-mono font-semibold">{createdCredential.password}</p>
                                </div>
                                <p className="text-xs text-slate-500">Catat password ini sekarang. Password tidak dapat ditampilkan kembali setelah popup ditutup.</p>
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCreatedCredential(null);
                                            setCreateOpen(false);
                                        }}
                                        className="rounded-xl bg-[#10253f] px-4 py-2 text-sm font-semibold text-white"
                                    >
                                        Selesai
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <UserForm
                                mode="create"
                                onCancel={() => setCreateOpen(false)}
                                onSuccess={(password, name, nrpNip) => setCreatedCredential({ password, name, nrpNip })}
                            />
                        )}
                    </div>
                </div>
            )}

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
                                onClick={() => {
                                    setResetResult(null);
                                    setResetTarget(null);
                                    resetForm.reset();
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        {resetResult ? (
                            <div className="mt-5 space-y-4">
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                                    <p className="text-sm font-medium text-emerald-900">Password berhasil direset.</p>
                                    <p className="mt-2 text-xs text-slate-600">{resetResult.name} ({resetResult.nrpNip})</p>
                                    <p className="mt-2 break-all font-mono text-sm font-semibold text-slate-900">{resetResult.password}</p>
                                </div>
                                <p className="text-xs text-slate-500">Catat password ini sekarang. Password lama tidak dapat dipulihkan.</p>
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setResetResult(null);
                                            setResetTarget(null);
                                            resetForm.reset();
                                        }}
                                        className="rounded-xl bg-[#10253f] px-4 py-2 text-sm font-semibold text-white"
                                    >
                                        Selesai
                                    </button>
                                </div>
                            </div>
                        ) : (
                        <form onSubmit={submitResetPassword} className="mt-5 space-y-4">
                            <div>
                                <label htmlFor="new_password" className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Password baru
                                </label>
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <input
                                            id="new_password"
                                            type={showResetPassword ? 'text' : 'password'}
                                            value={resetForm.data.new_password}
                                            onChange={(e) => resetForm.setData('new_password', e.target.value)}
                                            placeholder="Ketik password atau pilih Acak"
                                            className="h-11 w-full rounded-xl border border-slate-200 pr-11 pl-3.5 text-sm outline-none focus:border-cyan-600"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowResetPassword((visible) => !visible)}
                                            aria-label={showResetPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                                        >
                                            {showResetPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        title="Buat password acak"
                                        onClick={() => {
                                            resetForm.setData('new_password', generateRandomPassword());
                                            setShowResetPassword(true);
                                        }}
                                        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                    >
                                        <Dices className="size-4" />
                                        Acak
                                    </button>
                                </div>
                                <InputError message={resetForm.errors.new_password} />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Isi password secara manual atau tekan Acak. Setelah reset, salin dan sampaikan password baru kepada pengguna.
                                </p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setResetResult(null);
                                        setResetTarget(null);
                                        resetForm.reset();
                                    }}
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
                        )}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
