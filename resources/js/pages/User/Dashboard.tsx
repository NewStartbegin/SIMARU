import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BadgeCheck,
    Bell,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    Clock,
    DoorOpen,
    Hourglass,
    PlusCircle,
} from 'lucide-react';
import UserLayout from '@/layouts/UserLayout';
import { bookingStatusMeta, formatDate, formatDateTime, kategoriLabel, shortTime } from '@/lib/simaru';
import { AppNotification, Booking, SharedData } from '@/types';

interface Stats {
    active_approved: number;
    pending: number;
    completed: number;
    available_rooms: number;
}

export default function UserDashboard({
    stats,
    activeBookings,
    recentBookings,
    recentNotifications,
}: {
    stats: Stats;
    activeBookings: Booking[];
    recentBookings: Booking[];
    recentNotifications: AppNotification[];
}) {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user;

    const cards = [
        { label: 'Peminjaman Aktif', value: stats.active_approved, icon: CalendarCheck, color: 'bg-emerald-50 text-emerald-700' },
        { label: 'Menunggu Persetujuan', value: stats.pending, icon: Hourglass, color: 'bg-amber-50 text-amber-700' },
        { label: 'Peminjaman Selesai', value: stats.completed, icon: CheckCircle2, color: 'bg-sky-50 text-sky-700' },
        { label: 'Ruangan Tersedia', value: stats.available_rooms, icon: DoorOpen, color: 'bg-cyan-50 text-cyan-800' },
    ];

    return (
        <UserLayout title="Dashboard">
            <Head title="Dashboard Peminjam" />

            <section className="overflow-hidden rounded-3xl bg-[#10253f] p-6 text-white sm:p-9">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-cyan-200">
                                <BadgeCheck className="size-3.5" />
                                {kategoriLabel(user.kategori)}
                            </span>
                            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300">
                                {user.nrp_nip}
                            </span>
                        </div>
                        <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                            Halo, {user.name.split(' ')[0]}!
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                            Cari ketersediaan ruang kelas, laboratorium, atau ruang rapat Prodi Informatika, lalu ajukan peminjaman dengan mudah.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                        <Link
                            href={route('user.rooms.index')}
                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"
                        >
                            <DoorOpen className="size-4" />
                            Cari Ruangan
                        </Link>
                        <Link
                            href={route('user.bookings.create')}
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-[#10253f] hover:bg-cyan-200"
                        >
                            <PlusCircle className="size-4" />
                            Ajukan Peminjaman
                        </Link>
                    </div>
                </div>
            </section>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map(({ label, value, icon: Icon, color }) => (
                    <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className={`grid size-10 place-items-center rounded-xl ${color}`}>
                            <Icon className="size-5" />
                        </div>
                        <p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p>
                        <p className="mt-1 text-sm text-slate-500">{label}</p>
                    </article>
                ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                        <div>
                            <h3 className="font-semibold">Peminjaman Aktif (Disetujui)</h3>
                            <p className="text-xs text-slate-500">Jadwal ruangan Anda yang akan datang</p>
                        </div>
                        <Link href={route('calendar.index')} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-800 hover:text-cyan-950">
                            <CalendarDays className="size-3.5" />
                            Lihat Kalender
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {activeBookings.map((b) => (
                            <div key={b.id} className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
                                            {b.room?.kode}
                                        </span>
                                        <p className="font-medium text-slate-900">{b.room?.nama}</p>
                                    </div>
                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                                        <Clock className="size-3.5 text-slate-400" />
                                        {formatDate(b.tanggal)} · {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)} · {b.room?.lokasi}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">{b.keperluan}</p>
                                </div>
                                <span className="inline-flex self-start rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 sm:self-center">
                                    Disetujui
                                </span>
                            </div>
                        ))}
                        {activeBookings.length === 0 && (
                            <div className="px-6 py-10 text-center text-sm text-slate-500">
                                Belum ada peminjaman aktif yang disetujui.
                            </div>
                        )}
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                        <div className="flex items-center gap-2">
                            <Bell className="size-4 text-cyan-700" />
                            <h3 className="font-semibold">Notifikasi Terbaru</h3>
                        </div>
                        <Link href={route('notifications.index')} className="text-xs font-semibold text-cyan-800 hover:text-cyan-950">
                            Semua
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {recentNotifications.map((n) => (
                            <div key={n.id} className={`px-5 py-3.5 ${n.is_read ? '' : 'bg-cyan-50/40'}`}>
                                <p className="text-xs font-semibold text-slate-900">{n.judul}</p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.pesan}</p>
                                <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.created_at)}</p>
                            </div>
                        ))}
                        {recentNotifications.length === 0 && (
                            <div className="px-5 py-10 text-center text-xs text-slate-500">Belum ada notifikasi.</div>
                        )}
                    </div>
                </section>
            </div>

            <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h3 className="font-semibold">Status Pengajuan Terakhir</h3>
                        <p className="text-xs text-slate-500">Riwayat pengajuan terbaru milik Anda</p>
                    </div>
                    <Link
                        href={route('user.bookings.index')}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-800 hover:text-cyan-950"
                    >
                        Riwayat lengkap
                        <ArrowUpRight className="size-4" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-6 py-3">TANGGAL & JAM</th>
                                <th className="px-6 py-3">RUANGAN</th>
                                <th className="px-6 py-3">KEPERLUAN</th>
                                <th className="px-6 py-3">STATUS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {recentBookings.map((b) => {
                                const badge = bookingStatusMeta(b.status);
                                return (
                                    <tr key={b.id}>
                                        <td className="px-6 py-3.5">
                                            <p className="font-medium">{formatDate(b.tanggal)}</p>
                                            <p className="text-xs text-slate-500">
                                                {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                            </p>
                                        </td>
                                        <td className="px-6 py-3.5">
                                            <span className="font-semibold">{b.room?.kode}</span> · {b.room?.nama}
                                        </td>
                                        <td className="px-6 py-3.5 text-slate-600">{b.keperluan}</td>
                                        <td className="px-6 py-3.5">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
                                                {badge.label}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                            {recentBookings.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                                        Anda belum pernah mengajukan peminjaman ruangan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </UserLayout>
    );
}
