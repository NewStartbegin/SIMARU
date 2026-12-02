import { Head, Link, router } from '@inertiajs/react';
import { Building2, MapPin, Pencil, Plus, Search, ShieldAlert, Trash2, Users, Wrench } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { roomStatusMeta, roomTypeLabel } from '@/lib/simaru';
import { Paginated, Room } from '@/types';

interface Props {
    rooms: Paginated<Room>;
    filters: { search: string; tipe: string; status: string };
}

export default function AdminRoomsIndex({ rooms, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [tipe, setTipe] = useState(filters.tipe ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [actionError, setActionError] = useState('');

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = {
            search: overrides?.search ?? search,
            tipe: overrides?.tipe ?? tipe,
            status: overrides?.status ?? status,
        };
        router.get(
            route('admin.rooms.index'),
            {
                search: next.search || undefined,
                tipe: next.tipe || undefined,
                status: next.status || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const submitSearch = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    const toggleStatus = (room: Room) => {
        const target = room.status === 'tersedia' ? 'Maintenance' : 'Tersedia';
        if (!window.confirm(`Ubah status ruangan ${room.kode} menjadi ${target}?`)) return;
        router.patch(route('admin.rooms.toggle-status', room.id), {}, { preserveScroll: true });
    };

    const deleteRoom = (room: Room) => {
        if (!window.confirm(`Hapus ruangan ${room.kode} (${room.nama})? Data peminjaman terkait akan ikut terhapus.`)) return;
        setActionError('');
        router.delete(route('admin.rooms.destroy', room.id), {
            preserveScroll: true,
            onError: (errors) => setActionError(errors.room ?? 'Ruangan tidak dapat dihapus.'),
        });
    };

    return (
        <AdminLayout title="Data Ruangan">
            <Head title="Manajemen Ruangan" />

            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">INVENTARIS RUANGAN PRODI</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen Ruangan</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Kelola ruang kelas, laboratorium, ruang rapat, fasilitas, kapasitas, dan status maintenance.
                    </p>
                </div>
                <Link
                    href={route('admin.rooms.create')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                >
                    <Plus className="size-4" />
                    Tambah Ruangan
                </Link>
            </div>

            {actionError && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    {actionError}
                </div>
            )}

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <form onSubmit={submitSearch} className="grid gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-5">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode, nama ruangan, atau lokasi..."
                            className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                        />
                    </div>
                    <select
                        value={tipe}
                        onChange={(e) => {
                            setTipe(e.target.value);
                            applyFilter({ tipe: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-3"
                    >
                        <option value="">Semua Tipe</option>
                        <option value="kelas">Ruang Kelas</option>
                        <option value="lab">Laboratorium</option>
                        <option value="ruang_rapat">Ruang Rapat</option>
                    </select>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilter({ status: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-2"
                    >
                        <option value="">Semua Status</option>
                        <option value="tersedia">Tersedia</option>
                        <option value="maintenance">Maintenance</option>
                    </select>
                    <button
                        type="submit"
                        className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 md:col-span-2"
                    >
                        Filter
                    </button>
                </form>
            </section>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {rooms.data.map((room) => {
                    const meta = roomStatusMeta(room.status);
                    return (
                        <article
                            key={room.id}
                            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                        >
                            <div className="relative h-40 bg-gradient-to-br from-[#10253f] to-[#1e4b73]">
                                {room.foto_url ? (
                                    <img src={room.foto_url} alt={room.nama} className="size-full object-cover" />
                                ) : (
                                    <div className="flex size-full flex-col items-center justify-center text-white/60">
                                        <Building2 className="size-10" />
                                        <span className="mt-1.5 text-xs font-semibold tracking-widest">{room.kode}</span>
                                    </div>
                                )}
                                <span className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
                                    <span className={`size-1.5 rounded-full ${meta.dot}`} />
                                    {meta.label}
                                </span>
                                <span className="absolute bottom-3 left-3 rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-bold text-white">
                                    {room.kode}
                                </span>
                            </div>

                            <div className="flex flex-1 flex-col p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-xs font-semibold text-cyan-700">{roomTypeLabel(room.tipe)}</p>
                                        <h3 className="mt-0.5 text-base font-semibold text-slate-900">{room.nama}</h3>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                        <Users className="size-3.5" />
                                        {room.kapasitas}
                                    </span>
                                </div>

                                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                                    <MapPin className="size-3.5 shrink-0" />
                                    {room.lokasi}
                                </p>

                                {room.fasilitas && room.fasilitas.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {room.fasilitas.slice(0, 5).map((f) => (
                                            <span
                                                key={f}
                                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                                            >
                                                {f}
                                            </span>
                                        ))}
                                        {room.fasilitas.length > 5 && (
                                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                                                +{room.fasilitas.length - 5}
                                            </span>
                                        )}
                                    </div>
                                )}

                                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                                    <span className="text-xs text-slate-400">
                                        {room.approved_bookings_count ?? 0} peminjaman tercatat
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => toggleStatus(room)}
                                            title="Ubah status tersedia/maintenance"
                                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                        >
                                            <Wrench className="size-3.5" />
                                            {room.status === 'tersedia' ? 'Maintenance' : 'Aktifkan'}
                                        </button>
                                        <Link
                                            href={route('admin.rooms.edit', room.id)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <Pencil className="size-3.5" />
                                            Edit
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => deleteRoom(room)}
                                            aria-label={`Hapus ${room.nama}`}
                                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            {rooms.data.length === 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center text-sm text-slate-500">
                    Tidak ada ruangan yang cocok dengan filter pencarian.
                </div>
            )}
        </AdminLayout>
    );
}
