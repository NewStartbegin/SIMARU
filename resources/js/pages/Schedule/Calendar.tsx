import { Head, Link, router, usePage } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Users, X } from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import UserLayout from '@/layouts/UserLayout';
import { bookingStatusMeta, formatDate, kategoriLabel, roomTypeLabel } from '@/lib/simaru';
import { BookingStatus, SharedData } from '@/types';

interface CalendarDay {
    date: string;
    day_short: string;
    day_full: string;
    day_num: string;
    is_today: boolean;
}

interface CalendarRoom {
    id: number;
    kode: string;
    nama: string;
    tipe: string;
    status: string;
    kapasitas: number;
}

interface CalendarBooking {
    id: number;
    room_id: number;
    room: CalendarRoom | null;
    user_name: string;
    user_kategori: string;
    dosen_pj_name: string | null;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
    jumlah_peserta: number;
    status: BookingStatus;
}

interface Props {
    view: 'day' | 'week';
    anchorDate: string;
    startDate: string;
    endDate: string;
    prevDate: string;
    nextDate: string;
    days: CalendarDay[];
    rooms: CalendarRoom[];
    bookings: CalendarBooking[];
    selectedRoomId: string;
}

const HOURS = Array.from({ length: 15 }, (_, idx) => `${String(idx + 7).padStart(2, '0')}:00`);

export default function ScheduleCalendar({
    view,
    anchorDate,
    startDate,
    endDate,
    prevDate,
    nextDate,
    days,
    rooms,
    bookings,
    selectedRoomId,
}: Props) {
    const { auth } = usePage<SharedData>().props;
    const isAdmin = auth.user.role === 'admin';
    const Layout = isAdmin ? AdminLayout : UserLayout;
    const [selectedBooking, setSelectedBooking] = useState<CalendarBooking | null>(null);

    const navigate = (params: { view?: 'day' | 'week'; date?: string; room_id?: string }) => {
        router.get(
            route('calendar.index'),
            {
                view: params.view ?? view,
                date: params.date ?? anchorDate,
                room_id: (params.room_id ?? selectedRoomId) || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const getBookingsForDay = (date: string) => bookings.filter((b) => b.tanggal === date);

    const statusCardStyle = (status: BookingStatus) => {
        if (status === 'disetujui') return 'border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100';
        if (status === 'menunggu') return 'border-dashed border-amber-300 bg-amber-50/90 text-amber-950 hover:bg-amber-100';
        return 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100';
    };

    return (
        <Layout title="Kalender Ruangan">
            <Head title="Kalender Jadwal Ruangan" />

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">JADWAL PENGGUNAAN RUANGAN</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Kalender Ruangan</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Pantau jadwal pemakaian harian dan mingguan seluruh ruangan Prodi Informatika.
                    </p>
                </div>
                <Link
                    href={isAdmin ? route('admin.bookings.create') : route('user.bookings.create')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                >
                    <Plus className="size-4" />
                    {isAdmin ? 'Tambah Jadwal / Blok Kuliah' : 'Ajukan Peminjaman'}
                </Link>
            </div>

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                            <button
                                type="button"
                                onClick={() => navigate({ view: 'week' })}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                                    view === 'week' ? 'bg-[#10253f] text-white' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Mingguan
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate({ view: 'day' })}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                                    view === 'day' ? 'bg-[#10253f] text-white' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Harian
                            </button>
                        </div>

                        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                            <button
                                type="button"
                                onClick={() => navigate({ date: prevDate })}
                                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                                aria-label="Sebelumnya"
                            >
                                <ChevronLeft className="size-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate({ date: new Date().toISOString().slice(0, 10) })}
                                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                                Hari Ini
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate({ date: nextDate })}
                                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                                aria-label="Berikutnya"
                            >
                                <ChevronRight className="size-4" />
                            </button>
                        </div>

                        <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                            <CalendarDays className="size-4 text-cyan-700" />
                            {view === 'day'
                                ? formatDate(startDate)
                                : `${formatDate(startDate)} – ${formatDate(endDate)}`}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="date"
                            value={anchorDate}
                            onChange={(e) => navigate({ date: e.target.value })}
                            className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-cyan-600"
                        />
                        <select
                            value={selectedRoomId}
                            onChange={(e) => navigate({ room_id: e.target.value })}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-cyan-600"
                        >
                            <option value="">Semua Ruangan ({rooms.length})</option>
                            {rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.kode} — {r.nama} {r.status === 'maintenance' ? '(Maintenance)' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                        <span className="size-3 rounded border border-emerald-400 bg-emerald-100" />
                        Disetujui (Terkunci)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="size-3 rounded border border-dashed border-amber-400 bg-amber-100" />
                        Menunggu Persetujuan
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="size-3 rounded border border-sky-300 bg-sky-100" />
                        Selesai
                    </span>
                </div>
            </section>

            {view === 'week' ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-7">
                    {days.map((day) => {
                        const dayBookings = getBookingsForDay(day.date);
                        return (
                            <div
                                key={day.date}
                                className={`flex min-h-[280px] flex-col rounded-2xl border bg-white shadow-sm ${
                                    day.is_today ? 'border-cyan-500 ring-1 ring-cyan-500/20' : 'border-slate-200'
                                }`}
                            >
                                <div
                                    className={`flex items-center justify-between rounded-t-2xl border-b px-3.5 py-3 ${
                                        day.is_today ? 'border-cyan-100 bg-cyan-50/70' : 'border-slate-100 bg-slate-50/70'
                                    }`}
                                >
                                    <div>
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                            {day.day_short}
                                        </p>
                                        <p className={`text-lg font-bold ${day.is_today ? 'text-cyan-800' : 'text-slate-900'}`}>
                                            {day.day_num}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => navigate({ view: 'day', date: day.date })}
                                        className="rounded-lg px-2 py-1 text-[11px] font-medium text-cyan-800 hover:bg-cyan-100/70"
                                    >
                                        Detail
                                    </button>
                                </div>

                                <div className="flex-1 space-y-2 p-2.5">
                                    {dayBookings.map((b) => (
                                        <button
                                            key={b.id}
                                            type="button"
                                            onClick={() => setSelectedBooking(b)}
                                            className={`w-full rounded-xl border p-2.5 text-left transition ${statusCardStyle(b.status)}`}
                                        >
                                            <p className="text-[11px] font-bold">
                                                {b.jam_mulai}–{b.jam_selesai}
                                            </p>
                                            <p className="mt-0.5 truncate text-xs font-semibold">
                                                {b.room?.kode} · {b.room?.nama}
                                            </p>
                                            <p className="mt-0.5 line-clamp-2 text-[11px] opacity-85">{b.keperluan}</p>
                                        </button>
                                    ))}
                                    {dayBookings.length === 0 && (
                                        <p className="py-8 text-center text-xs text-slate-400">Tidak ada jadwal</p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-4">
                        <h3 className="font-semibold text-slate-900">{days[0]?.day_full}</h3>
                        <p className="text-xs text-slate-500">{bookings.length} jadwal tercatat pada hari ini</p>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {HOURS.map((hour) => {
                            const hourInt = parseInt(hour.slice(0, 2), 10);
                            const matching = bookings.filter((b) => {
                                const startH = parseInt(b.jam_mulai.slice(0, 2), 10);
                                const endH = parseInt(b.jam_selesai.slice(0, 2), 10);
                                const endM = parseInt(b.jam_selesai.slice(3, 5), 10);
                                return startH <= hourInt && (endH > hourInt || (endH === hourInt && endM > 0));
                            });

                            return (
                                <div key={hour} className="grid grid-cols-[76px_1fr] items-stretch">
                                    <div className="border-r border-slate-100 bg-slate-50/50 px-3 py-3 text-right text-xs font-semibold text-slate-500">
                                        {hour}
                                    </div>
                                    <div className="flex flex-wrap gap-2 p-2.5">
                                        {matching.map((b) => (
                                            <button
                                                key={`${hour}-${b.id}`}
                                                type="button"
                                                onClick={() => setSelectedBooking(b)}
                                                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${statusCardStyle(b.status)}`}
                                            >
                                                <span className="font-bold">{b.room?.kode}</span> · {b.jam_mulai}–{b.jam_selesai} —{' '}
                                                <span className="font-medium">{b.keperluan}</span> ({b.user_name})
                                            </button>
                                        ))}
                                        {matching.length === 0 && (
                                            <span className="py-1 text-xs text-slate-300">—</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {selectedBooking && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        bookingStatusMeta(selectedBooking.status).className
                                    }`}
                                >
                                    {bookingStatusMeta(selectedBooking.status).label}
                                </span>
                                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                                    {selectedBooking.room?.kode} — {selectedBooking.room?.nama}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {roomTypeLabel(selectedBooking.room?.tipe ?? '')} · Kapasitas {selectedBooking.room?.kapasitas} orang
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedBooking(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
                            <div className="flex items-center gap-2 text-slate-700">
                                <Clock className="size-4 text-cyan-700" />
                                <span>
                                    {formatDate(selectedBooking.tanggal)} ·{' '}
                                    <strong>
                                        {selectedBooking.jam_mulai} – {selectedBooking.jam_selesai}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-700">
                                <Users className="size-4 text-cyan-700" />
                                <span>
                                    Peminjam: <strong>{selectedBooking.user_name}</strong> ({kategoriLabel(selectedBooking.user_kategori)}) ·{' '}
                                    {selectedBooking.jumlah_peserta} peserta
                                </span>
                            </div>
                            {selectedBooking.dosen_pj_name && (
                                <p className="text-xs text-slate-600">
                                    Dosen Penanggung Jawab: <strong>{selectedBooking.dosen_pj_name}</strong>
                                </p>
                            )}
                            <div className="border-t border-slate-200/80 pt-2.5">
                                <p className="text-xs font-semibold text-slate-500">KEPERLUAN</p>
                                <p className="mt-1 text-slate-800">{selectedBooking.keperluan}</p>
                            </div>
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            {isAdmin && (
                                <Link
                                    href={route('admin.bookings.show', selectedBooking.id)}
                                    className="rounded-xl bg-[#10253f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183858]"
                                >
                                    Kelola Peminjaman
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedBooking(null)}
                                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
}
