import { Head, Link, router } from '@inertiajs/react';
import { Activity, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { formatDateTime } from '@/lib/simaru';
import { ActivityLogItem, Paginated } from '@/types';

interface Props {
    logs: Paginated<ActivityLogItem>;
    actions: string[];
    users: { id: number; name: string; nrp_nip: string }[];
    filters: { search: string; aksi: string; user_id: string };
}

export default function AdminActivityLogsIndex({ logs, actions, users, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [aksi, setAksi] = useState(filters.aksi ?? '');
    const [userId, setUserId] = useState(filters.user_id ?? '');

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = {
            search: overrides?.search ?? search,
            aksi: overrides?.aksi ?? aksi,
            user_id: overrides?.user_id ?? userId,
        };
        router.get(
            route('admin.activity-logs.index'),
            {
                search: next.search || undefined,
                aksi: next.aksi || undefined,
                user_id: next.user_id || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    return (
        <AdminLayout title="Log Aktivitas">
            <Head title="Log Aktivitas Sistem" />

            <div className="mb-6">
                <p className="text-sm font-medium text-cyan-700">AUDIT TRAIL</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">Log Aktivitas Sistem</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Catatan aktivitas login, pengelolaan pengguna, ruangan, persetujuan peminjaman, dan ekspor laporan.
                </p>
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <form onSubmit={submit} className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-12">
                    <div className="relative md:col-span-5">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari keterangan aktivitas atau nama pengguna..."
                            className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                        />
                    </div>
                    <select
                        value={aksi}
                        onChange={(e) => {
                            setAksi(e.target.value);
                            applyFilter({ aksi: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-3"
                    >
                        <option value="">Semua Aksi</option>
                        {actions.map((a) => (
                            <option key={a} value={a}>
                                {a}
                            </option>
                        ))}
                    </select>
                    <select
                        value={userId}
                        onChange={(e) => {
                            setUserId(e.target.value);
                            applyFilter({ user_id: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-3"
                    >
                        <option value="">Semua Pengguna</option>
                        {users.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.name} ({u.nrp_nip})
                            </option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 md:col-span-1"
                    >
                        Cari
                    </button>
                </form>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="bg-slate-50/80 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-6 py-3">WAKTU</th>
                                <th className="px-6 py-3">PENGGUNA</th>
                                <th className="px-6 py-3">AKSI</th>
                                <th className="px-6 py-3">KETERANGAN</th>
                                <th className="px-6 py-3">IP</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.data.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50/50">
                                    <td className="px-6 py-3.5 whitespace-nowrap text-xs text-slate-500">
                                        {formatDateTime(log.created_at)}
                                    </td>
                                    <td className="px-6 py-3.5">
                                        {log.user ? (
                                            <>
                                                <p className="font-medium text-slate-900">{log.user.name}</p>
                                                <p className="text-xs text-slate-500">{log.user.nrp_nip}</p>
                                            </>
                                        ) : (
                                            <span className="text-xs text-slate-400">Sistem</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-3.5">
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                                            <Activity className="size-3 text-cyan-700" />
                                            {log.aksi}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3.5 text-slate-700">{log.keterangan}</td>
                                    <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{log.ip_address || '-'}</td>
                                </tr>
                            ))}
                            {logs.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                        Belum ada log aktivitas tercatat.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-slate-500">
                        Menampilkan {logs.from ?? 0}–{logs.to ?? 0} dari {logs.total} entri
                    </p>
                    <div className="flex flex-wrap gap-1">
                        {logs.links.map((link, idx) => (
                            <Link
                                key={idx}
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
        </AdminLayout>
    );
}
