import { Head, router } from '@inertiajs/react';
import { FileDown, FileSpreadsheet, Filter } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { bookingStatusMeta, formatDate, kategoriLabel, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking } from '@/types';

interface Summary {
    total: number;
    disetujui: number;
    selesai: number;
    menunggu: number;
    ditolak: number;
    dibatalkan: number;
    kedaluwarsa: number;
}

interface RoomRecap {
    room_id: number;
    kode: string;
    nama: string;
    tipe: string;
    total: number;
    terlaksana: number;
    ditolak: number;
}

interface KategoriRecap {
    kategori: string;
    total: number;
    terlaksana: number;
}

interface Filters {
    tanggal_dari: string;
    tanggal_sampai: string;
    room_id: string;
    kategori: string;
    status: string;
}

export default function AdminReportsIndex({
    summary,
    byRoom,
    byKategori,
    bookings,
    rooms,
    filters,
}: {
    summary: Summary;
    byRoom: RoomRecap[];
    byKategori: KategoriRecap[];
    bookings: Booking[];
    rooms: { id: number; kode: string; nama: string }[];
    filters: Filters;
}) {
    const [form, setForm] = useState<Filters>(filters);

    const buildQuery = () => {
        const params: Record<string, string> = {};
        if (form.tanggal_dari) params.tanggal_dari = form.tanggal_dari;
        if (form.tanggal_sampai) params.tanggal_sampai = form.tanggal_sampai;
        if (form.room_id) params.room_id = form.room_id;
        if (form.kategori) params.kategori = form.kategori;
        if (form.status) params.status = form.status;
        return params;
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        router.get(route('admin.reports.index'), buildQuery(), { preserveState: true, replace: true });
    };

    const pdfUrl = route('admin.reports.export-pdf', buildQuery());
    const excelUrl = route('admin.reports.export-excel', buildQuery());

    return (
        <AdminLayout title="Laporan & Ekspor">
            <Head title="Laporan Peminjaman" />

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">REKAPITULASI & ANALITIK</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Laporan Peminjaman Ruangan</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Rekap penggunaan ruangan per periode, per ruangan, dan per kategori peminjam dengan ekspor PDF & Excel.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700"
                    >
                        <FileDown className="size-4" />
                        Ekspor PDF
                    </a>
                    <a
                        href={excelUrl}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        <FileSpreadsheet className="size-4" />
                        Ekspor Excel
                    </a>
                </div>
            </div>

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <form onSubmit={submit} className="grid gap-3 md:grid-cols-12">
                    <div className="md:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Dari Tanggal</label>
                        <input
                            type="date"
                            value={form.tanggal_dari}
                            onChange={(e) => setForm({ ...form, tanggal_dari: e.target.value })}
                            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Sampai Tanggal</label>
                        <input
                            type="date"
                            value={form.tanggal_sampai}
                            onChange={(e) => setForm({ ...form, tanggal_sampai: e.target.value })}
                            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                        />
                    </div>
                    <div className="md:col-span-3">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Ruangan</label>
                        <select
                            value={form.room_id}
                            onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                        >
                            <option value="">Semua Ruangan</option>
                            {rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.kode} — {r.nama}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Kategori Peminjam</label>
                        <select
                            value={form.kategori}
                            onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                        >
                            <option value="">Semua Kategori</option>
                            <option value="mahasiswa">Mahasiswa</option>
                            <option value="dosen">Dosen</option>
                            <option value="tendik">Tendik</option>
                            <option value="organisasi">Organisasi</option>
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
                        <select
                            value={form.status}
                            onChange={(e) => setForm({ ...form, status: e.target.value })}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                        >
                            <option value="">Semua Status</option>
                            <option value="menunggu">Menunggu</option>
                            <option value="disetujui">Disetujui</option>
                            <option value="selesai">Selesai</option>
                            <option value="ditolak">Ditolak</option>
                            <option value="dibatalkan">Dibatalkan</option>
                            <option value="kedaluwarsa">Kedaluwarsa</option>
                        </select>
                    </div>
                    <div className="flex items-end md:col-span-1">
                        <button
                            type="submit"
                            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#10253f] px-3 text-sm font-semibold text-white hover:bg-[#183858]"
                        >
                            <Filter className="size-4" />
                        </button>
                    </div>
                </form>
            </section>

            <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                    { label: 'Total Pengajuan', value: summary.total, color: 'text-slate-900' },
                    { label: 'Disetujui', value: summary.disetujui, color: 'text-emerald-700' },
                    { label: 'Selesai', value: summary.selesai, color: 'text-sky-700' },
                    { label: 'Menunggu', value: summary.menunggu, color: 'text-amber-700' },
                    { label: 'Ditolak', value: summary.ditolak, color: 'text-rose-700' },
                    { label: 'Batal / Kedaluwarsa', value: summary.dibatalkan + summary.kedaluwarsa, color: 'text-slate-500' },
                ].map((card) => (
                    <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500">{card.label}</p>
                        <p className={`mt-2 text-2xl font-bold ${card.color}`}>{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-6 py-4">
                        <h3 className="font-semibold">Rekap Per Ruangan</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">RUANGAN</th>
                                    <th className="px-5 py-3">TOTAL</th>
                                    <th className="px-5 py-3">DISETUJUI/SELESAI</th>
                                    <th className="px-5 py-3">DITOLAK</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {byRoom.map((r) => (
                                    <tr key={r.room_id}>
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-slate-900">
                                                {r.kode} — {r.nama}
                                            </p>
                                            <p className="text-xs text-slate-500">{roomTypeLabel(r.tipe)}</p>
                                        </td>
                                        <td className="px-5 py-3 font-semibold">{r.total}</td>
                                        <td className="px-5 py-3 text-emerald-700 font-semibold">{r.terlaksana}</td>
                                        <td className="px-5 py-3 text-rose-700">{r.ditolak}</td>
                                    </tr>
                                ))}
                                {byRoom.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                                            Tidak ada data pada periode ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-6 py-4">
                        <h3 className="font-semibold">Rekap Per Kategori Peminjam</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">KATEGORI</th>
                                    <th className="px-5 py-3">TOTAL PENGAJUAN</th>
                                    <th className="px-5 py-3">DISETUJUI / SELESAI</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {byKategori.map((k) => (
                                    <tr key={k.kategori}>
                                        <td className="px-5 py-3 font-medium">{kategoriLabel(k.kategori)}</td>
                                        <td className="px-5 py-3 font-semibold">{k.total}</td>
                                        <td className="px-5 py-3 font-semibold text-emerald-700">{k.terlaksana}</td>
                                    </tr>
                                ))}
                                {byKategori.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-8 text-center text-slate-500">
                                            Tidak ada data pada periode ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-4">
                    <h3 className="font-semibold">Detail Peminjaman ({bookings.length} baris)</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-5 py-3">TANGGAL & JAM</th>
                                <th className="px-5 py-3">RUANGAN</th>
                                <th className="px-5 py-3">PEMINJAM</th>
                                <th className="px-5 py-3">DOSEN PJ</th>
                                <th className="px-5 py-3">KEPERLUAN</th>
                                <th className="px-5 py-3">STATUS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {bookings.map((b) => (
                                <tr key={b.id}>
                                    <td className="px-5 py-3">
                                        <p className="font-medium">{formatDate(b.tanggal)}</p>
                                        <p className="text-xs text-slate-500">
                                            {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                        </p>
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className="font-semibold">{b.room?.kode}</span> · {b.room?.nama}
                                    </td>
                                    <td className="px-5 py-3">
                                        <p className="font-medium">{b.user?.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {b.user?.nrp_nip} ({kategoriLabel(b.user?.kategori)})
                                        </p>
                                    </td>
                                    <td className="px-5 py-3 text-xs text-slate-600">{b.dosen_pj?.name ?? '-'}</td>
                                    <td className="max-w-xs px-5 py-3 text-slate-700">{b.keperluan}</td>
                                    <td className="px-5 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                bookingStatusMeta(b.status).className
                                            }`}
                                        >
                                            {bookingStatusMeta(b.status).label}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {bookings.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                                        Tidak ada data peminjaman pada periode dan filter yang dipilih.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </AdminLayout>
    );
}
