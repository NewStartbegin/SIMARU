import { Head, Link, router } from '@inertiajs/react';
import { Eye, Plus, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { bookingStatusMeta, formatDate, kategoriLabel, shortTime } from '@/lib/simaru';
import { Booking, Paginated } from '@/types';

interface Props {
    bookings: Paginated<Booking>;
    rooms: { id: number; kode: string; nama: string }[];
    counts: { all: number; menunggu: number; disetujui: number; ditolak: number; selesai: number };
    filters: {
        search: string;
        status: string;
        room_id: string;
        kategori: string;
        tanggal_dari: string;
        tanggal_sampai: string;
    };
}

export default function AdminBookingsIndex({ bookings, rooms, counts, filters }: Props) {
    const [form, setForm] = useState(filters);

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = { ...form, ...overrides };
        setForm(next);
        router.get(
            route('admin.bookings.index'),
            {
                search: next.search || undefined,
                status: next.status || undefined,
                room_id: next.room_id || undefined,
                kategori: next.kategori || undefined,
                tanggal_dari: next.tanggal_dari || undefined,
                tanggal_sampai: next.tanggal_sampai || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    const tabs = [
        { key: '', label: 'Semua', count: counts.all },
        { key: 'menunggu', label: 'Menunggu', count: counts.menunggu },
        { key: 'disetujui', label: 'Disetujui', count: counts.disetujui },
        { key: 'ditolak', label: 'Ditolak', count: counts.ditolak },
        { key: 'selesai', label: 'Selesai', count: counts.selesai },
    ];

    return (
        <AdminLayout title="Data Peminjaman">
            <Head title="Manajemen Peminjaman" />

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">VERIFIKASI & PENJADWALAN</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen Peminjaman</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tinjau pengajuan, setujui atau tolak dengan catatan, batalkan peminjaman, atau tambahkan jadwal kuliah.
                    </p>
                </div>
                <Link
                    href={route('admin.bookings.create')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                >
                    <Plus className="size-4" />
                    Buat Jadwal / Peminjaman
                </Link>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => applyFilter({ status: t.key })}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                            form.status === t.key
                                ? 'bg-[#10253f] text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {t.label}
                        <span
                            className={`rounded-full px-2 py-0.5 text-[11px] ${
                                form.status === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                            }`}
                        >
                            {t.count}
                        </span>
                    </button>
                ))}
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <form onSubmit={submit} className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-12">
                    <div className="relative md:col-span-3">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={form.search}
                            onChange={(e) => setForm({ ...form, search: e.target.value })}
                            placeholder="Cari peminjam, NRP/NIP, keperluan..."
                            className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                        />
                    </div>
                    <select
                        value={form.room_id}
                        onChange={(e) => applyFilter({ room_id: e.target.value })}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Ruangan</option>
                        {rooms.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.kode} — {r.nama}
                            </option>
                        ))}
                    </select>
                    <select
                        value={form.kategori}
                        onChange={(e) => applyFilter({ kategori: e.target.value })}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Kategori</option>
                        <option value="mahasiswa">Mahasiswa</option>
                        <option value="dosen">Dosen</option>
                        <option value="tendik">Tendik</option>
                        <option value="organisasi">Organisasi</option>
                    </select>
                    <input
                        type="date"
                        value={form.tanggal_dari}
                        onChange={(e) => applyFilter({ tanggal_dari: e.target.value })}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm md:col-span-2"
                        title="Dari tanggal"
                    />
                    <input
                        type="date"
                        value={form.tanggal_sampai}
                        onChange={(e) => applyFilter({ tanggal_sampai: e.target.value })}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm md:col-span-2"
                        title="Sampai tanggal"
                    />
                    <button
                        type="submit"
                        className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 md:col-span-1"
                    >
                        Cari
                    </button>
                </form>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[940px] text-left text-sm">
                        <thead className="bg-slate-50/80 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-6 py-3">TANGGAL & WAKTU</th>
                                <th className="px-6 py-3">RUANGAN</th>
                                <th className="px-6 py-3">PEMINJAM</th>
                                <th className="px-6 py-3">KEPERLUAN</th>
                                <th className="px-6 py-3">STATUS</th>
                                <th className="px-6 py-3 text-right">AKSI</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {bookings.data.map((b) => {
                                const badge = bookingStatusMeta(b.status);
                                return (
                                    <tr key={b.id} className="hover:bg-slate-50/60">
                                        <td className="px-6 py-4">
                                            <p className="font-semibold text-slate-900">{formatDate(b.tanggal)}</p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {shortTime(b.jam_mulai)} – {shortTime(b.jam_selesai)}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-medium text-slate-900">{b.room?.kode}</p>
                                            <p className="text-xs text-slate-500">{b.room?.nama}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-medium text-slate-900">{b.user?.name}</p>
                                            <p className="text-xs text-slate-500">
                                                {b.user?.nrp_nip} · {kategoriLabel(b.user?.kategori)}
                                            </p>
                                            {b.dosen_pj && (
                                                <p className="mt-0.5 text-[11px] text-cyan-800">PJ: {b.dosen_pj.name}</p>
                                            )}
                                        </td>
                                        <td className="max-w-xs px-6 py-4">
                                            <p className="line-clamp-2 text-slate-700">{b.keperluan}</p>
                                            <p className="mt-0.5 text-xs text-slate-400">{b.jumlah_peserta} peserta</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
                                                {badge.label}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Link
                                                href={route('admin.bookings.show', b.id)}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10253f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#183858]"
                                            >
                                                <Eye className="size-3.5" />
                                                {b.status === 'menunggu' ? 'Proses' : 'Detail'}
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            {bookings.data.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-14 text-center text-slate-500">
                                        Tidak ada data peminjaman yang sesuai.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-slate-500">
                        Menampilkan {bookings.from ?? 0}–{bookings.to ?? 0} dari {bookings.total} peminjaman
                    </p>
                    <div className="flex flex-wrap gap-1">
                        {bookings.links.map((link, idx) => (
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
