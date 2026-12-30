import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BadgeCheck,
    Ban,
    Bell,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    Clock,
    DoorOpen,
    Hourglass,
    KeyRound,
    Plus,
    PlusCircle,
    XCircle,
} from 'lucide-react';
import UserLayout from '@/layouts/UserLayout';
import { formatDate, kategoriLabel, shortTime } from '@/lib/simaru';
import { AppNotification, Booking, BookingStatus, SharedData } from '@/types';

interface Stats {
    active_approved: number;
    pending: number;
    completed: number;
    available_rooms: number;
}

function softStatusBadge(status: BookingStatus | string): { label: string; pill: string; dot: string } {
    switch (status) {
        case 'menunggu':
            return { label: 'Menunggu', pill: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' };
        case 'disetujui':
            return { label: 'Disetujui', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' };
        case 'ditolak':
            return { label: 'Ditolak', pill: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500' };
        case 'selesai':
            return { label: 'Selesai', pill: 'bg-blue-50 text-blue-700 border-blue-200/80', dot: 'bg-blue-500' };
        case 'kedaluwarsa':
            return { label: 'Kedaluwarsa', pill: 'bg-slate-100 text-slate-600 border-slate-200/80', dot: 'bg-slate-400' };
        case 'dibatalkan':
            return { label: 'Dibatalkan', pill: 'bg-zinc-100 text-zinc-600 border-zinc-200/80', dot: 'bg-zinc-400' };
        default:
            return { label: status, pill: 'bg-slate-100 text-slate-600 border-slate-200/80', dot: 'bg-slate-400' };
    }
}

function getNotificationMeta(judul: string) {
    const lower = judul.toLowerCase();
    if (lower.includes('disetujui') || lower.includes('terjadwal')) {
        return { icon: CheckCircle2, iconClass: 'bg-emerald-50 text-emerald-600' };
    }
    if (lower.includes('ditolak')) {
        return { icon: XCircle, iconClass: 'bg-rose-50 text-rose-600' };
    }
    if (lower.includes('dibatalkan')) {
        return { icon: Ban, iconClass: 'bg-slate-100 text-slate-600' };
    }
    if (lower.includes('kedaluwarsa')) {
        return { icon: Clock, iconClass: 'bg-amber-50 text-amber-600' };
    }
    if (lower.includes('password')) {
        return { icon: KeyRound, iconClass: 'bg-violet-50 text-violet-600' };
    }
    return { icon: Bell, iconClass: 'bg-cyan-50 text-cyan-700' };
}

function formatCompactDateTime(value: string): string {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d);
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
    const firstName = user.name.trim().split(/\s+/)[0] || user.name;

    const summaryCards = [
        {
            label: 'Peminjaman Aktif',
            value: stats.active_approved,
            icon: CalendarCheck,
            iconClass: 'bg-emerald-50 text-emerald-600',
            href: route('user.bookings.index', { status: 'disetujui' }),
        },
        {
            label: 'Menunggu Persetujuan',
            value: stats.pending,
            icon: Hourglass,
            iconClass: 'bg-amber-50 text-amber-600',
            href: route('user.bookings.index', { status: 'menunggu' }),
        },
        {
            label: 'Peminjaman Selesai',
            value: stats.completed,
            icon: CheckCircle2,
            iconClass: 'bg-blue-50 text-blue-600',
            href: route('user.bookings.index', { status: 'selesai' }),
        },
        {
            label: 'Ruangan Tersedia',
            value: stats.available_rooms,
            icon: DoorOpen,
            iconClass: 'bg-cyan-50 text-cyan-700',
            href: route('user.rooms.index', { hanya_tersedia: 1 }),
        },
    ];

    // Peta booking_id -> kode ruangan dari data aktual yang sudah tersedia
    const roomCodeByBookingId = new Map<number, string>();
    for (const b of [...activeBookings, ...recentBookings]) {
        if (b.room?.kode) {
            roomCodeByBookingId.set(b.id, b.room.kode);
        }
    }

    const latestFiveBookings = recentBookings.slice(0, 5);
    const latestFourNotifications = recentNotifications.slice(0, 4);

    return (
        <UserLayout title="Dashboard">
            <Head title="Dashboard" />

            <div className="space-y-4">
                {/* Baris 1: Welcome Banner */}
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
                                Halo, {firstName}!
                            </h2>
                            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                                Cari ketersediaan ruang kelas, laboratorium, atau ruang rapat Prodi Informatika, lalu ajukan peminjaman dengan mudah.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                            <Link
                                href={route('user.rooms.index')}
                                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/15"
                            >
                                <DoorOpen className="size-4" />
                                Cari Ruangan
                            </Link>
                            <Link
                                href={route('user.bookings.create')}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-[#10253f] transition hover:bg-cyan-200"
                            >
                                <PlusCircle className="size-4" />
                                Ajukan Peminjaman
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Baris 2: Empat Summary Cards Compact (Konsisten dengan Admin Dashboard) */}
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                    {summaryCards.map(({ label, value, icon: Icon, iconClass, href }) => (
                        <Link
                            key={label}
                            href={href}
                            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-cyan-300"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className={`grid size-10 shrink-0 place-items-center rounded-lg ${iconClass}`}>
                                    <Icon className="size-5" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-slate-900">
                                        {value.toLocaleString('id-ID')}
                                    </p>
                                    <p className="mt-1 truncate text-xs font-medium text-slate-500">{label}</p>
                                </div>
                            </div>
                            <ArrowUpRight className="size-4 shrink-0 text-slate-300 transition group-hover:text-cyan-700" />
                        </Link>
                    ))}
                </div>

                {/* Baris 3: Grid 65% / 35% (Kiri: Peminjaman Aktif & Pengajuan Terakhir | Kanan: Notifikasi Terbaru) */}
                <div className="grid items-start gap-4 lg:grid-cols-12">
                    {/* Kolom Kiri (~65% = 8 kolom) */}
                    <div className="space-y-4 lg:col-span-8">
                        {/* Peminjaman Aktif */}
                        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-slate-900">Peminjaman Aktif</h3>
                                    {activeBookings.length > 0 && (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700">
                                            {activeBookings.length}
                                        </span>
                                    )}
                                </div>
                                <Link
                                    href={route('calendar.index')}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 hover:text-cyan-950"
                                >
                                    <CalendarDays className="size-3.5" />
                                    Lihat Kalender
                                </Link>
                            </div>

                            {activeBookings.length > 0 ? (
                                <div className="divide-y divide-slate-100">
                                    {activeBookings.map((b) => {
                                        const badge = softStatusBadge(b.status);
                                        return (
                                            <Link
                                                key={b.id}
                                                href={route('user.bookings.index', { status: 'disetujui' })}
                                                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition hover:bg-slate-50/70 sm:px-5"
                                            >
                                                <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                                                    <span
                                                        title={b.room?.nama}
                                                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#10253f]"
                                                    >
                                                        {b.room?.kode ?? '-'}
                                                    </span>
                                                    <span className="text-xs font-medium tabular-nums text-slate-800">
                                                        {formatDate(b.tanggal)}
                                                    </span>
                                                    <span className="text-xs tabular-nums text-slate-500">
                                                        {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                                    </span>
                                                    {b.keperluan && (
                                                        <span className="hidden max-w-[200px] truncate text-xs text-slate-400 md:inline">
                                                            · {b.keperluan}
                                                        </span>
                                                    )}
                                                </div>
                                                <span
                                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.pill}`}
                                                >
                                                    <span className={`size-1.5 rounded-full ${badge.dot}`} />
                                                    {badge.label}
                                                </span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center">
                                    <CalendarDays className="size-5 text-slate-300" />
                                    <p className="text-xs font-medium text-slate-500">Belum ada peminjaman aktif</p>
                                    <Link
                                        href={route('user.bookings.create')}
                                        className="mt-0.5 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#10253f] px-3 text-xs font-semibold text-white transition hover:bg-[#183858]"
                                    >
                                        <Plus className="size-3.5 text-cyan-300" />
                                        Ajukan Peminjaman
                                    </Link>
                                </div>
                            )}
                        </section>

                        {/* Pengajuan Terakhir (Maks. 5) */}
                        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
                                <h3 className="text-sm font-semibold text-slate-900">Pengajuan Terakhir</h3>
                                <Link
                                    href={route('user.bookings.index')}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-800 hover:text-cyan-950"
                                >
                                    Riwayat Lengkap
                                    <ArrowUpRight className="size-3.5" />
                                </Link>
                            </div>

                            {latestFiveBookings.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className="border-b border-slate-200/70 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-4 py-2.5 sm:px-5">Ruangan</th>
                                                <th className="px-4 py-2.5 sm:px-5">Tanggal &amp; Waktu</th>
                                                <th className="hidden px-4 py-2.5 md:table-cell sm:px-5">Keperluan</th>
                                                <th className="px-4 py-2.5 sm:px-5">Status</th>
                                                <th className="w-10 px-3 py-2.5 text-right sm:px-4">
                                                    <span className="sr-only">Detail</span>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {latestFiveBookings.map((b) => {
                                                const badge = softStatusBadge(b.status);
                                                return (
                                                    <tr key={b.id} className="transition-colors hover:bg-slate-50/70">
                                                        <td className="px-4 py-2.5 whitespace-nowrap sm:px-5">
                                                            <span
                                                                title={b.room?.nama}
                                                                className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#10253f]"
                                                            >
                                                                {b.room?.kode ?? '-'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-2.5 whitespace-nowrap sm:px-5">
                                                            <p className="font-medium tabular-nums text-slate-800">
                                                                {formatDate(b.tanggal)}
                                                            </p>
                                                            <p className="text-[11px] tabular-nums text-slate-500">
                                                                {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                                            </p>
                                                        </td>
                                                        <td className="hidden max-w-[200px] px-4 py-2.5 md:table-cell sm:px-5">
                                                            <p className="truncate text-slate-600" title={b.keperluan}>
                                                                {b.keperluan}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-2.5 whitespace-nowrap sm:px-5">
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.pill}`}
                                                            >
                                                                <span className={`size-1.5 rounded-full ${badge.dot}`} />
                                                                {badge.label}
                                                            </span>
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right sm:px-4">
                                                            <Link
                                                                href={route('user.bookings.index', { status: b.status })}
                                                                aria-label={`Lihat detail peminjaman ${b.room?.kode ?? ''}`}
                                                                title="Lihat di Riwayat"
                                                                className="inline-grid size-7 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-[#10253f]"
                                                            >
                                                                <ChevronRight className="size-4" />
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-6 text-center">
                                    <Clock className="size-5 text-slate-300" />
                                    <p className="text-xs font-medium text-slate-500">Belum ada pengajuan</p>
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Kolom Kanan (~35% = 4 kolom) — Notifikasi Terbaru (Maks. 4) */}
                    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-4">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
                            <div className="flex items-center gap-2">
                                <Bell className="size-4 text-cyan-700" />
                                <h3 className="text-sm font-semibold text-slate-900">Notifikasi Terbaru</h3>
                            </div>
                            <Link
                                href={route('notifications.index')}
                                className="text-xs font-semibold text-cyan-800 hover:text-cyan-950"
                            >
                                Semua
                            </Link>
                        </div>

                        {latestFourNotifications.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {latestFourNotifications.map((n) => {
                                    const { icon: NotifIcon, iconClass } = getNotificationMeta(n.judul);
                                    const roomCode =
                                        n.booking?.room?.kode ??
                                        (n.booking_id ? roomCodeByBookingId.get(n.booking_id) : undefined);

                                    return (
                                        <Link
                                            key={n.id}
                                            href={route('notifications.index')}
                                            className={`flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50/80 ${n.is_read ? '' : 'bg-cyan-50/35'
                                                }`}
                                        >
                                            <div className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${iconClass}`}>
                                                <NotifIcon className="size-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate text-xs font-semibold text-slate-900">
                                                        {n.judul}
                                                    </p>
                                                    {!n.is_read && (
                                                        <span
                                                            aria-label="Belum dibaca"
                                                            className="size-2 shrink-0 rounded-full bg-cyan-600"
                                                        />
                                                    )}
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                                    {roomCode && (
                                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-[#10253f]">
                                                            {roomCode}
                                                        </span>
                                                    )}
                                                    <span className="tabular-nums text-slate-400">
                                                        {formatCompactDateTime(n.created_at)}
                                                    </span>
                                                </div>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-6 text-center">
                                <Bell className="size-5 text-slate-300" />
                                <p className="text-xs font-medium text-slate-500">Belum ada notifikasi</p>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </UserLayout>
    );
}
