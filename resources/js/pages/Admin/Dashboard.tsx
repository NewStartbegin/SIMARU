import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    CalendarCheck,
    Clock,
    DoorOpen,
    Flame,
    Hourglass,
    Users,
    Wrench,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { bookingStatusMeta, formatDate, kategoriLabel, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking } from '@/types';

interface Stats {
    total_rooms: number;
    available_rooms: number;
    maintenance_rooms: number;
    today_bookings: number;
    pending_bookings: number;
    active_users: number;
    total_users: number;
}

interface TopRoom {
    id: number;
    kode: string;
    nama: string;
    tipe: string;
    kapasitas: number;
    status: string;
    total_bookings: number;
}

export default function AdminDashboard({
    stats,
    topRooms,
    pendingBookings,
    todayBookings,
}: {
    stats: Stats;
    topRooms: TopRoom[];
    pendingBookings: Booking[];
    todayBookings: Booking[];
}) {
    const cards = [
        {
            label: 'Total Ruangan',
            value: stats.total_rooms,
            sub: `${stats.available_rooms} tersedia · ${stats.maintenance_rooms} maintenance`,
            icon: DoorOpen,
            color: 'bg-blue-50 text-blue-700',
            href: route('admin.rooms.index'),
        },
        {
            label: 'Peminjaman Hari Ini',
            value: stats.today_bookings,
            sub: 'Disetujui / berlangsung hari ini',
            icon: CalendarCheck,
            color: 'bg-emerald-50 text-emerald-700',
            href: route('calendar.index'),
        },
        {
            label: 'Menunggu Persetujuan',
            value: stats.pending_bookings,
            sub: 'Perlu ditinjau admin',
            icon: Hourglass,
            color: 'bg-amber-50 text-amber-700',
            href: route('admin.bookings.index', { status: 'menunggu' }),
        },
        {
            label: 'Pengguna Aktif',
            value: stats.active_users,
            sub: `dari ${stats.total_users} total akun`,
            icon: Users,
            color: 'bg-violet-50 text-violet-700',
            href: route('admin.users.index'),
        },
    ];

    return (
        <AdminLayout title="Dashboard">
            <Head title="Dashboard Admin" />

            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">RINGKASAN OPERASIONAL PRODI INFORMATIKA</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Dashboard Administrator</h2>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Pantau pemakaian ruangan, proses pengajuan peminjaman, dan kelola data SIMARU.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href={route('admin.bookings.create')}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        + Jadwal Kuliah / Peminjaman
                    </Link>
                    <Link
                        href={route('admin.users.create')}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                    >
                        Tambah Pengguna
                        <ArrowUpRight className="size-4" />
                    </Link>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map(({ label, value, sub, icon: Icon, color, href }) => (
                    <Link
                        key={label}
                        href={href}
                        className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-300"
                    >
                        <div className="flex items-start justify-between">
                            <div className={`grid size-11 place-items-center rounded-xl ${color}`}>
                                <Icon className="size-5" />
                            </div>
                            <ArrowUpRight className="size-4 text-slate-300 transition group-hover:text-cyan-700" />
                        </div>
                        <p className="mt-5 text-3xl font-semibold tracking-tight">{value.toLocaleString('id-ID')}</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">{label}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{sub}</p>
                    </Link>
                ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                        <div>
                            <h3 className="font-semibold">Pengajuan Menunggu Persetujuan</h3>
                            <p className="mt-0.5 text-xs text-slate-500">Segera tinjau agar tidak kedaluwarsa.</p>
                        </div>
                        <Link
                            href={route('admin.bookings.index', { status: 'menunggu' })}
                            className="text-sm font-semibold text-cyan-800 hover:text-cyan-950"
                        >
                            Lihat semua
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {pendingBookings.map((b) => (
                            <div key={b.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                                            {b.room?.kode}
                                        </span>
                                        <p className="truncate font-medium text-slate-900">{b.room?.nama}</p>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-600">
                                        {b.user?.name} ({kategoriLabel(b.user?.kategori)}) · {formatDate(b.tanggal)} ·{' '}
                                        <strong>
                                            {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                        </strong>
                                    </p>
                                    <p className="mt-0.5 truncate text-xs text-slate-500">{b.keperluan}</p>
                                </div>
                                <Link
                                    href={route('admin.bookings.show', b.id)}
                                    className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#10253f] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183858]"
                                >
                                    Tinjau & Proses
                                </Link>
                            </div>
                        ))}
                        {pendingBookings.length === 0 && (
                            <div className="px-6 py-12 text-center text-sm text-slate-500">
                                Tidak ada pengajuan yang menunggu persetujuan.
                            </div>
                        )}
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-5">
                        <Flame className="size-4 text-amber-500" />
                        <div>
                            <h3 className="font-semibold">Ruangan Paling Sering Dipakai</h3>
                            <p className="text-xs text-slate-500">Berdasarkan peminjaman disetujui & selesai</p>
                        </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {topRooms.map((r, index) => (
                            <div key={r.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-900">
                                            {r.kode} — {r.nama}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {roomTypeLabel(r.tipe)} · {r.kapasitas} org
                                            {r.status === 'maintenance' && (
                                                <span className="ml-1.5 inline-flex items-center gap-0.5 text-amber-700">
                                                    <Wrench className="size-3" /> Maintenance
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-800">
                                    {r.total_bookings}×
                                </span>
                            </div>
                        ))}
                        {topRooms.length === 0 && (
                            <div className="px-6 py-10 text-center text-sm text-slate-500">Belum ada data ruangan.</div>
                        )}
                    </div>
                </section>
            </div>

            <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                    <div className="flex items-center gap-2">
                        <Clock className="size-4 text-cyan-700" />
                        <div>
                            <h3 className="font-semibold">Jadwal Pemakaian Hari Ini</h3>
                            <p className="text-xs text-slate-500">Daftar ruangan yang digunakan hari ini</p>
                        </div>
                    </div>
                    <Link href={route('calendar.index')} className="text-sm font-semibold text-cyan-800 hover:text-cyan-950">
                        Buka Kalender
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-slate-50/80 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-6 py-3">WAKTU</th>
                                <th className="px-6 py-3">RUANGAN</th>
                                <th className="px-6 py-3">PEMINJAM</th>
                                <th className="px-6 py-3">KEPERLUAN</th>
                                <th className="px-6 py-3">STATUS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {todayBookings.map((b) => (
                                <tr key={b.id} className="hover:bg-slate-50/60">
                                    <td className="px-6 py-3.5 font-semibold text-slate-800">
                                        {shortTime(b.jam_mulai)} – {shortTime(b.jam_selesai)}
                                    </td>
                                    <td className="px-6 py-3.5">
                                        <span className="font-medium text-slate-900">{b.room?.kode}</span> · {b.room?.nama}
                                    </td>
                                    <td className="px-6 py-3.5 text-slate-600">{b.user?.name}</td>
                                    <td className="px-6 py-3.5 text-slate-600">{b.keperluan}</td>
                                    <td className="px-6 py-3.5">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                bookingStatusMeta(b.status).className
                                            }`}
                                        >
                                            {bookingStatusMeta(b.status).label}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {todayBookings.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                                        Tidak ada jadwal peminjaman ruangan hari ini.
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
