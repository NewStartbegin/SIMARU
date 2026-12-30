import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    BarChart3,
    CalendarDays,
    ClipboardCheck,
    Clock,
    DoorOpen,
    Plus,
    UserPlus,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { bookingStatusMeta, formatDate, roomTypeLabel, shortTime } from '@/lib/simaru';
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

interface RoomStatusSummary {
    total: number;
    available: number;
    in_use: number;
    maintenance: number;
}

interface TrendPoint {
    date: string;
    label: string;
    short_label: string;
    full_date: string;
    total: number;
    approved: number;
    pending: number;
}

type TrendRange = '7d' | '30d' | 'month';

interface TopRoom {
    id: number;
    kode: string;
    nama: string;
    tipe: string;
    kapasitas: number;
    status: string;
    total_bookings: number;
}

interface Props {
    stats: Stats;
    roomStatus: RoomStatusSummary;
    bookingTrends: Record<TrendRange, TrendPoint[]>;
    topRoomsPeriod: string;
    topRooms: TopRoom[];
    pendingBookings: Booking[];
    todayBookings: Booking[];
}

const TREND_OPTIONS: { key: TrendRange; label: string }[] = [
    { key: '7d', label: '7 hari terakhir' },
    { key: '30d', label: '30 hari terakhir' },
    { key: 'month', label: 'Bulan ini' },
];

export default function AdminDashboard({
    stats,
    roomStatus,
    bookingTrends,
    topRoomsPeriod,
    topRooms,
    pendingBookings,
    todayBookings,
}: Props) {
    const [trendRange, setTrendRange] = useState<TrendRange>('7d');
    const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
    const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
    const [hoveredRoomId, setHoveredRoomId] = useState<number | null>(null);

    // Decorative strokes from the mockup, independent of the live booking chart.
    const cards = [
        {
            label: 'Total ruangan',
            value: stats.total_rooms,
            hint: 'Prodi Informatika',
            icon: DoorOpen,
            href: route('admin.rooms.index'),
            style: 'bg-white/15 text-white',
            color: '#fff',
            path: 'M2 41 C24 41 22 2 44 18 S69 36 80 19 S99 2 110 6',
        },
        {
            label: 'Tersedia',
            value: stats.available_rooms,
            hint: `Dari ${stats.total_rooms} ruangan`,
            icon: ClipboardCheck,
            href: route('admin.rooms.index'),
            style: 'bg-teal-50 text-teal-600',
            color: '#0aa487',
            path: 'M2 41 L23 21 42 32 66 10 88 21 110 3',
        },
        {
            label: 'Perlu disetujui',
            value: stats.pending_bookings,
            hint: 'Pengajuan masuk',
            icon: Clock,
            href: route('admin.bookings.index', { status: 'menunggu' }),
            style: 'bg-amber-50 text-amber-600',
            color: '#e69318',
            path: 'M2 40 Q17 13 37 31 T63 23 T91 23 L110 10',
        },
        {
            label: 'Jadwal hari ini',
            value: stats.today_bookings,
            hint: 'Peminjaman',
            icon: CalendarDays,
            href: route('calendar.index'),
            style: 'bg-violet-50 text-violet-600',
            color: '#8153e6',
            path: 'M2 40 L21 32 34 38 57 13 74 24 95 6 110 9',
        },
    ];
    const accents = ['border-[#375af1]', 'border-teal-500', 'border-amber-500'];
    const avatar = ['bg-indigo-50 text-indigo-700', 'bg-teal-50 text-teal-700', 'bg-amber-50 text-amber-700'];
    const panel = 'min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5';
    const heading = 'flex flex-wrap items-center justify-between gap-2';
    const action = 'text-xs font-semibold text-[#3056dd] hover:underline';
    const activeSeries = bookingTrends[trendRange] ?? [];
    const totalInRange = activeSeries.reduce((acc, item) => acc + item.total, 0);
    const maxTrendValue = Math.max(1, ...activeSeries.map((d) => d.total));
    const hoveredPoint = hoveredTrendIdx !== null ? activeSeries[hoveredTrendIdx] : null;

    const shouldShowXLabel = (index: number, length: number): boolean => {
        if (length <= 7) return true;
        const step = Math.ceil((length - 1) / 5);
        return index === 0 || index === length - 1 || (index % step === 0 && length - 1 - index >= step / 2);
    };

    // --- Status Ruangan (Donut Chart) ---
    const donutSegments = [
        {
            key: 'available',
            label: 'Tersedia',
            value: roomStatus.available,
            color: '#14b89a', // Hijau (emerald-500)
            dotClass: 'bg-emerald-500',
        },
        {
            key: 'in_use',
            label: 'Digunakan',
            value: roomStatus.in_use,
            color: '#3862ef', // Biru (blue-600)
            dotClass: 'bg-blue-600',
        },
        {
            key: 'maintenance',
            label: 'Pemeliharaan',
            value: roomStatus.maintenance,
            color: '#ffb344', // Oranye (orange-500)
            dotClass: 'bg-orange-500',
        },
    ];

    const donutRadius = 50;
    const donutCircumference = 2 * Math.PI * donutRadius;
    let accumulatedRatio = 0;
    const donutArcs = donutSegments.map((seg) => {
        const ratio = roomStatus.total > 0 ? seg.value / roomStatus.total : 0;
        const length = ratio * donutCircumference;
        const offset = -accumulatedRatio * donutCircumference;
        accumulatedRatio += ratio;
        return { ...seg, ratio, length, offset };
    });

    const activeDonutCount = donutArcs.filter((s) => s.value > 0).length;
    const donutGap = activeDonutCount > 1 ? 2 : 0;
    const activeDonutInfo = hoveredSegment ? (donutArcs.find((s) => s.key === hoveredSegment) ?? null) : null;

    // --- Ruangan Paling Sering Digunakan (Horizontal Bar Chart) ---
    const usedTopRooms = topRooms.filter((r) => r.total_bookings > 0).slice(0, 5);
    const maxRoomUsage = Math.max(1, ...usedTopRooms.map((r) => r.total_bookings));

    return (
        <AdminLayout title="Dashboard">
            <Head title="Dashboard" />

            <div className="space-y-4 text-slate-900">
                <div className={heading}>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight sm:text-[28px]">Ringkasan hari ini</h2>
                        <p className="mt-1.5 text-sm text-slate-600">
                            {new Date().toLocaleDateString('id-ID', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                            })}
                        </p>
                    </div>
                    <Link
                        href={route('admin.bookings.create')}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#3056ed] px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        <Plus className="size-4" />
                        Buat Peminjaman
                    </Link>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                    {cards.map(({ icon: Icon, ...card }, i) => (
                        <Link
                            key={card.label}
                            href={card.href}
                            className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border p-3 transition hover:shadow-md sm:p-5 ${i === 0 ? 'border-transparent bg-gradient-to-br from-[#2547de] to-[#507bff] text-white' : 'border-slate-200/80 bg-white'}`}
                        >
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold sm:gap-3 sm:text-sm">
                                <span className={`grid size-9 place-items-center rounded-xl ${card.style}`}>
                                    <Icon className="size-4" />
                                </span>
                                {card.label}
                            </div>
                            <div className="mt-auto pt-5 text-3xl font-bold tracking-tight sm:text-4xl">
                                {card.value}
                            </div>
                            <p className={`mt-2 text-xs ${i ? 'text-slate-500' : 'text-white'}`}>{card.hint}</p>
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 112 46"
                                className="absolute bottom-9 right-3 hidden w-[37%] max-w-24 sm:block"
                            >
                                <path
                                    d={card.path}
                                    stroke={card.color}
                                    fill="none"
                                    strokeWidth="3"
                                    strokeLinejoin="round"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </Link>
                    ))}
                </div>
                <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
                    <section className={panel}>
                        <div className={heading}>
                            <h3 className="font-bold">Jadwal hari ini</h3>
                            <Link className={action} href={route('calendar.index')}>
                                Lihat jadwal <ArrowUpRight className="inline size-3" />
                            </Link>
                        </div>
                        <div className="mt-1 max-h-80 divide-y divide-slate-100 overflow-y-auto">
                            {todayBookings.map((b, i) => (
                                <Link
                                    key={b.id}
                                    href={route('admin.bookings.show', b.id)}
                                    className="flex items-center gap-3 py-4 text-sm last:pb-1 hover:bg-slate-50"
                                >
                                    <div
                                        className={`shrink-0 border-r-2 pr-3 font-semibold tabular-nums ${accents[i % 3]}`}
                                    >
                                        {shortTime(b.jam_mulai)}
                                        <p className="mt-1.5 text-xs font-normal text-slate-500">
                                            {shortTime(b.jam_selesai)}
                                        </p>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold" title={b.keperluan || ''}>
                                            {b.keperluan || b.user?.name}
                                        </p>
                                        <p className="mt-1.5 truncate text-xs text-slate-500">
                                            {b.room?.nama || b.room?.kode}
                                        </p>
                                    </div>
                                    <span
                                        className={`max-w-[35%] rounded-md px-2 py-1 text-center text-[11px] ${bookingStatusMeta(b.status).className}`}
                                    >
                                        {bookingStatusMeta(b.status).label}
                                    </span>
                                </Link>
                            ))}
                            {!todayBookings.length && <p className="pt-5 text-sm text-slate-500">Belum ada jadwal.</p>}
                        </div>
                    </section>
                    <section className={panel}>
                        <div className={heading}>
                            <h3 className="font-bold">Menunggu persetujuan</h3>
                            <Link className={action} href={route('admin.bookings.index', { status: 'menunggu' })}>
                                Lihat semua
                            </Link>
                        </div>
                        <div className="mt-1 max-h-80 divide-y divide-slate-100 overflow-y-auto">
                            {pendingBookings.map((b, i) => (
                                <div key={b.id} className="flex items-center gap-3 py-4 text-sm last:pb-1">
                                    <span
                                        className={`grid size-10 shrink-0 place-items-center rounded-full font-bold ${avatar[i % 3]}`}
                                    >
                                        {b.user?.name
                                            ?.trim()
                                            .split(/\s+/)
                                            .slice(0, 2)
                                            .map((n) => n[0])
                                            .join('')
                                            .toUpperCase() || '?'}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold">{b.user?.name}</p>
                                        <p
                                            title={formatDate(b.tanggal)}
                                            className="mt-1.5 truncate text-xs text-slate-500"
                                        >
                                            {b.room?.nama || b.room?.kode} · {shortTime(b.jam_mulai)}
                                        </p>
                                    </div>
                                    <Link
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                                        href={route('admin.bookings.show', b.id)}
                                    >
                                        Tinjau
                                    </Link>
                                </div>
                            ))}
                            {!pendingBookings.length && (
                                <p className="pt-5 text-sm text-slate-500">Tidak ada pengajuan.</p>
                            )}
                        </div>
                    </section>
                    <section className={panel}>
                        <div className={heading}>
                            <h3 className="font-bold">Tren peminjaman</h3>
                            <select
                                aria-label="Periode tren"
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                                value={trendRange}
                                onChange={(e) => {
                                    setTrendRange(e.target.value as TrendRange);
                                    setHoveredTrendIdx(null);
                                }}
                            >
                                {TREND_OPTIONS.map((o) => (
                                    <option key={o.key} value={o.key}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{totalInRange} peminjaman</p>
                        <div className="relative mt-3 pt-7">
                            {hoveredPoint && (
                                <p className="absolute inset-x-0 top-0 text-center text-xs text-slate-600">
                                    {hoveredPoint.full_date} · {hoveredPoint.total} peminjaman
                                </p>
                            )}
                            <div className="flex h-36 border-b border-slate-100 bg-[linear-gradient(to_top,#edf0f6_1px,transparent_1px)] bg-[size:100%_25%]">
                                {activeSeries.map((d, i) => (
                                    <button
                                        key={d.date}
                                        type="button"
                                        aria-label={`${d.full_date}: ${d.total} peminjaman`}
                                        onFocus={() => setHoveredTrendIdx(i)}
                                        onBlur={() => setHoveredTrendIdx(null)}
                                        onMouseEnter={() => setHoveredTrendIdx(i)}
                                        onMouseLeave={() => setHoveredTrendIdx(null)}
                                        className="relative flex min-w-0 flex-1 items-end justify-center"
                                    >
                                        <span
                                            className={`w-1/2 max-w-10 rounded-t-md ${i === hoveredTrendIdx || d.total === maxTrendValue ? 'bg-[#3862ef]' : 'bg-[#baccff]'}`}
                                            style={{ height: `${(100 * d.total) / maxTrendValue}%` }}
                                        />
                                        {shouldShowXLabel(i, activeSeries.length) && (
                                            <span className="absolute top-full mt-2 text-[11px] text-slate-500">
                                                {trendRange === '7d'
                                                    ? /^\d{4}-\d{2}-\d{2}/.test(d.date)
                                                        ? new Date(
                                                            d.date.slice(0, 10) + 'T12:00:00',
                                                        ).toLocaleDateString('id-ID', { weekday: 'short' })
                                                        : d.label.slice(0, 3)
                                                    : d.date.slice(8, 10) || d.short_label}
                                            </span>
                                        )}
                                    </button>
                                ))}
                                {!totalInRange && (
                                    <p className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-xs text-slate-500">
                                        Belum ada peminjaman
                                    </p>
                                )}
                            </div>
                            <div className="h-7" />
                        </div>
                    </section>
                    <section className={panel}>
                        <h3 className="font-bold">Status ruangan</h3>
                        <div className="mt-5 flex flex-wrap items-center justify-evenly gap-3">
                            <div className="relative grid size-40 shrink-0 place-items-center">
                                <svg viewBox="0 0 128 128" className="size-40 -rotate-90">
                                    <circle
                                        cx="64"
                                        cy="64"
                                        r={donutRadius}
                                        fill="none"
                                        stroke="#f1f5f9"
                                        strokeWidth="14"
                                    />
                                    {donutArcs.map(
                                        (seg) =>
                                            seg.value > 0 && (
                                                <circle
                                                    key={seg.key}
                                                    cx="64"
                                                    cy="64"
                                                    r={donutRadius}
                                                    fill="none"
                                                    stroke={seg.color}
                                                    strokeWidth={hoveredSegment === seg.key ? 17 : 14}
                                                    strokeDasharray={`${Math.max(0, seg.length - donutGap)} ${donutCircumference}`}
                                                    strokeDashoffset={seg.offset}
                                                    className="cursor-pointer transition-all"
                                                    onMouseEnter={() => setHoveredSegment(seg.key)}
                                                    onMouseLeave={() => setHoveredSegment(null)}
                                                />
                                            ),
                                    )}
                                </svg>
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                                    <span className="text-2xl font-bold leading-none tabular-nums text-slate-900">
                                        {activeDonutInfo ? activeDonutInfo.value : roomStatus.total}
                                    </span>
                                    <span className="mt-1 max-w-[110px] truncate text-xs font-medium text-slate-500">
                                        {activeDonutInfo ? activeDonutInfo.label : 'Total ruangan'}
                                    </span>
                                </div>
                            </div>

                            <div className="min-w-[135px] flex-1 divide-y divide-slate-100">
                                {donutArcs.map((seg) => (
                                    <div
                                        key={seg.key}
                                        className="flex items-center gap-2 py-4 text-sm"
                                        onMouseEnter={() => setHoveredSegment(seg.key)}
                                        onMouseLeave={() => setHoveredSegment(null)}
                                    >
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{ backgroundColor: seg.color }}
                                        />
                                        {seg.label}
                                        <strong className="ml-auto">{seg.value}</strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                </div>
                <details className={panel}>
                    <summary className="cursor-pointer text-sm font-semibold">Statistik lainnya</summary>
                    <div className="my-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <Link href={route('admin.users.index')}>
                            <Users className="inline size-4" /> {stats.active_users} pengguna aktif
                        </Link>
                        <Link className={action} href={route('admin.users.create')}>
                            <UserPlus className="inline size-4" /> Tambah Pengguna
                        </Link>
                    </div>
                    <section className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5 ">
                        <div className="mb-3.5 flex items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-slate-900">Frekuensi Penggunaan Ruangan</h3>
                            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                                {topRoomsPeriod}
                            </span>
                        </div>

                        {usedTopRooms.length > 0 ? (
                            <div className="space-y-2.5">
                                {usedTopRooms.map((room, index) => {
                                    const widthPct = Math.max(10, (room.total_bookings / maxRoomUsage) * 100);
                                    const isHovered = hoveredRoomId === room.id;

                                    return (
                                        <div
                                            key={room.id}
                                            title={`${room.nama} (${room.total_bookings}×)`}
                                            className="relative cursor-pointer"
                                            onMouseEnter={() => setHoveredRoomId(room.id)}
                                            onMouseLeave={() => setHoveredRoomId(null)}
                                        >
                                            {isHovered && (
                                                <div className="pointer-events-none absolute -top-8 right-0 z-10 max-w-full truncate rounded-lg bg-[#10253f] px-2.5 py-1 text-[11px] text-white shadow-md">
                                                    <span className="font-semibold text-cyan-200">{room.nama}</span>
                                                    <span className="text-slate-300">
                                                        {' '}
                                                        · {roomTypeLabel(room.tipe)} · {room.total_bookings}×
                                                    </span>
                                                </div>
                                            )}

                                            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                                                <span className="font-semibold text-slate-800">{room.kode}</span>
                                                <span className="shrink-0 font-bold tabular-nums text-[#10253f]">
                                                    {room.total_bookings}
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                <div
                                                    className={`h-full rounded-full transition-colors ${index === 0
                                                        ? 'bg-blue-600'
                                                        : isHovered
                                                            ? 'bg-blue-600'
                                                            : 'bg-blue-600/80'
                                                        }`}
                                                    style={{ width: `${widthPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-1.5 py-6 text-center">
                                <BarChart3 className="size-5 text-slate-300" />
                                <p className="text-xs font-medium text-slate-500">Belum ada data penggunaan</p>
                            </div>
                        )}
                    </section>
                </details>{' '}
            </div>
        </AdminLayout>
    );
}
