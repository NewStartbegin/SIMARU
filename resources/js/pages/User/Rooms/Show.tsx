import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Building2, CalendarPlus, Clock, MapPin, Users } from 'lucide-react';
import UserLayout from '@/layouts/UserLayout';
import { bookingStatusMeta, formatDate, roomStatusMeta, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking, Room } from '@/types';

export default function UserRoomsShow({
    room,
    upcomingBookings,
}: {
    room: Room;
    upcomingBookings: Booking[];
}) {
    const meta = roomStatusMeta(room.status);

    return (
        <UserLayout title={`Detail ${room.kode}`}>
            <Head title={`${room.kode} — ${room.nama}`} />

            <div className="mx-auto max-w-4xl">
                <Link
                    href={route('user.rooms.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke daftar ruangan
                </Link>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="relative h-56 bg-gradient-to-br from-[#10253f] to-[#1e4b73]">
                        {room.foto_url ? (
                            <img src={room.foto_url} alt={room.nama} className="size-full object-cover" />
                        ) : (
                            <div className="flex size-full flex-col items-center justify-center text-white/60">
                                <Building2 className="size-12" />
                                <span className="mt-2 text-sm font-semibold tracking-widest">{room.kode}</span>
                            </div>
                        )}
                        <span className={`absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>
                            <span className={`size-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                        </span>
                    </div>

                    <div className="p-6 sm:p-8">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div>
                                <p className="text-xs font-semibold tracking-wider text-cyan-700">
                                    {room.kode} · {roomTypeLabel(room.tipe).toUpperCase()}
                                </p>
                                <h2 className="mt-1 text-2xl font-semibold text-slate-900">{room.nama}</h2>
                                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                                    <span className="flex items-center gap-1.5">
                                        <MapPin className="size-4 text-slate-400" />
                                        {room.lokasi}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Users className="size-4 text-slate-400" />
                                        Kapasitas {room.kapasitas} orang
                                    </span>
                                </div>
                            </div>

                            {room.status === 'tersedia' && (
                                <Link
                                    href={route('user.bookings.create', { room_id: room.id })}
                                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858]"
                                >
                                    <CalendarPlus className="size-4" />
                                    Ajukan Peminjaman
                                </Link>
                            )}
                        </div>

                        {room.deskripsi && (
                            <p className="mt-4 text-sm leading-6 text-slate-600">{room.deskripsi}</p>
                        )}

                        {room.fasilitas && room.fasilitas.length > 0 && (
                            <div className="mt-5 border-t border-slate-100 pt-5">
                                <p className="text-xs font-semibold tracking-wider text-slate-500">FASILITAS TERSEDIA</p>
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                    {room.fasilitas.map((f) => (
                                        <span key={f} className="rounded-xl bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-900">
                                            {f}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-6 py-4">
                        <h3 className="font-semibold">Jadwal Mendatang untuk {room.kode}</h3>
                        <p className="text-xs text-slate-500">Daftar peminjaman disetujui dan pengajuan menunggu</p>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {upcomingBookings.map((b) => {
                            const badge = bookingStatusMeta(b.status);
                            return (
                                <div key={b.id} className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <Clock className="size-4 text-cyan-700" />
                                            {formatDate(b.tanggal)} · {shortTime(b.jam_mulai)}–{shortTime(b.jam_selesai)}
                                        </p>
                                        <p className="mt-1 text-sm text-slate-700">{b.keperluan}</p>
                                        <p className="text-xs text-slate-500">Peminjam: {b.user?.name}</p>
                                    </div>
                                    <span className={`inline-flex self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-center ${badge.className}`}>
                                        {badge.label}
                                    </span>
                                </div>
                            );
                        })}
                        {upcomingBookings.length === 0 && (
                            <div className="px-6 py-10 text-center text-sm text-slate-500">
                                Belum ada jadwal mendatang untuk ruangan ini.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </UserLayout>
    );
}
