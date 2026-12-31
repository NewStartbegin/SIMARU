import { Head, Link, router } from '@inertiajs/react';
import { Building2, CalendarPlus, CheckCircle2, ChevronDown, Eye, MapPin, RotateCcw, Search, SlidersHorizontal, Users, XCircle } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import UserLayout from '@/layouts/UserLayout';
import { roomStatusMeta, roomTypeLabel } from '@/lib/simaru';
import { Room } from '@/types';

interface Filters {
    search: string;
    tipe: string;
    kapasitas_min: string;
    fasilitas: string;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    hanya_tersedia: boolean;
    lantai: string;
}

const roomFloorLabel = (location: string) => {
    const floor = location.match(/\b(?:lantai|lt\.?)\s*([1-4])\b/i)?.[1];
    return floor ? `Lantai ${floor}` : 'Lantai tidak diketahui';
};

export default function UserRoomsIndex({
    rooms,
    allFacilities,
    hasTimeFilter,
    filters,
}: {
    rooms: Room[];
    allFacilities: string[];
    hasTimeFilter: boolean;
    filters: Filters;
}) {
    const [form, setForm] = useState<Filters>(filters);
    const filterDropdown = useRef<HTMLDetailsElement>(null);
    const availableRoomCount = rooms.filter((room) => room.slot_available).length;
    const activeFilterCount =
        Number(Boolean(form.search.trim())) +
        Number(Boolean(form.tipe)) +
        Number(Boolean(form.kapasitas_min)) +
        Number(Boolean(form.fasilitas)) +
        Number(Boolean(form.tanggal || form.jam_mulai || form.jam_selesai)) +
        Number(form.hanya_tersedia) +
        Number(Boolean(form.lantai));

    const applyFilters = (nextForm: Filters = form) => {
        router.get(
            route('user.rooms.index'),
            {
                search: nextForm.search || undefined,
                tipe: nextForm.tipe || undefined,
                kapasitas_min: nextForm.kapasitas_min || undefined,
                fasilitas: nextForm.fasilitas || undefined,
                tanggal: nextForm.tanggal || undefined,
                jam_mulai: nextForm.jam_mulai || undefined,
                jam_selesai: nextForm.jam_selesai || undefined,
                hanya_tersedia: nextForm.hanya_tersedia ? 1 : undefined,
                lantai: nextForm.lantai || undefined,
            },
            { preserveState: true, replace: true },
        );
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilters();
    };

    const resetFilters = () => {
        const empty: Filters = {
            search: '',
            tipe: '',
            kapasitas_min: '',
            fasilitas: '',
            tanggal: '',
            jam_mulai: '',
            jam_selesai: '',
            hanya_tersedia: false,
            lantai: '',
        };
        setForm(empty);
        router.get(route('user.rooms.index'), {}, { preserveState: true, replace: true });
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const selectFloor = (lantai: string) => {
        const nextForm = { ...form, lantai };
        setForm(nextForm);
        applyFilters(nextForm);
    };

    const bookingLink = (roomId: number) =>
        route('user.bookings.create', {
            room_id: roomId,
            tanggal: form.tanggal || undefined,
            jam_mulai: form.jam_mulai || undefined,
            jam_selesai: form.jam_selesai || undefined,
        });

    const inputClass =
        'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-cyan-600';

    return (
        <UserLayout title="Daftar Ruangan">
            <Head title="Cari & Daftar Ruangan" />

            <div className="mb-6">
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">Daftar Ruangan</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Filter berdasarkan tanggal, jam pemakaian, tipe ruangan, kapasitas minimum, dan fasilitas yang dibutuhkan.
                </p>
            </div>

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="shrink-0 text-sm text-slate-500">
                        <span className="font-semibold text-slate-900">{availableRoomCount}</span> Ruangan Tersedia
                    </p>
                    <form onSubmit={submit} className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                        <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                aria-label="Kata kunci ruangan"
                                value={form.search}
                                onChange={(e) => setForm({ ...form, search: e.target.value })}
                                placeholder="Cari kode, nama, atau lokasi..."
                                className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                            />
                        </div>

                        <details ref={filterDropdown} className="relative shrink-0">
                            <summary className="flex h-10 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                                <SlidersHorizontal className="size-4" />
                                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                                <ChevronDown className="size-4" />
                            </summary>
                            <div className="absolute top-full right-0 z-40 mt-2 max-h-[80vh] w-[min(90vw,24rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Tipe Ruangan</label>
                                    <select
                                        value={form.tipe}
                                        onChange={(e) => setForm({ ...form, tipe: e.target.value })}
                                        className={inputClass}
                                    >
                                        <option value="">Semua Tipe</option>
                                        <option value="kelas">Ruang Kelas</option>
                                        <option value="lab">Laboratorium</option>
                                        <option value="ruang_rapat">Ruang Rapat</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Kapasitas Minimal</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={form.kapasitas_min}
                                        onChange={(e) => setForm({ ...form, kapasitas_min: e.target.value })}
                                        placeholder="Contoh: 30"
                                        className={inputClass}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Fasilitas</label>
                                    <input
                                        list="simaru-facilities"
                                        value={form.fasilitas}
                                        onChange={(e) => setForm({ ...form, fasilitas: e.target.value })}
                                        placeholder="Contoh: Proyektor, AC, PC..."
                                        className={inputClass}
                                    />
                                    <datalist id="simaru-facilities">
                                        {allFacilities.map((f) => (
                                            <option key={f} value={f} />
                                        ))}
                                    </datalist>
                                </div>
                            </div>

                            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                                <div className="sm:col-span-3">
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Cek Tanggal Pakai</label>
                                    <input
                                        type="date"
                                        value={form.tanggal}
                                        onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Jam Mulai</label>
                                    <input
                                        type="time"
                                        value={form.jam_mulai}
                                        onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-500">Jam Selesai</label>
                                    <input
                                        type="time"
                                        value={form.jam_selesai}
                                        onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>
                                <label className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 sm:col-span-3">
                                    <input
                                        type="checkbox"
                                        checked={form.hanya_tersedia}
                                        onChange={(e) => setForm({ ...form, hanya_tersedia: e.target.checked })}
                                        className="size-4 rounded border-slate-300 text-cyan-700"
                                    />
                                    Hanya tampilkan yang tersedia
                                </label>
                            </div>

                            <div className="mt-4 flex justify-between border-t border-slate-100 pt-3">
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
                                >
                                    <RotateCcw className="size-4" />
                                    Reset
                                </button>
                                <button
                                    type="submit"
                                    className="h-9 rounded-lg bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                                >
                                    Terapkan
                                </button>
                            </div>
                            </div>
                        </details>
                    </form>
                </div>
            </section>

            {hasTimeFilter && (
                <div className="mb-5 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-xs text-cyan-900">
                    Menampilkan ketersediaan ruangan untuk tanggal <strong>{form.tanggal}</strong> pukul{' '}
                    <strong>
                        {form.jam_mulai} – {form.jam_selesai}
                    </strong>
                    .
                </div>
            )}

            <div className="grid gap-5 lg:grid-cols-[190px_minmax(0,1fr)]">
                <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="px-2 text-xs font-semibold tracking-wider text-slate-500">PILIH LANTAI</h3>
                    <nav aria-label="Filter lantai ruangan" className="mt-3 flex gap-2 overflow-x-auto lg:flex-col">
                        {[
                            { value: '', label: 'Semua Lantai' },
                            ...[1, 2, 3, 4].map((floor) => ({ value: String(floor), label: `Lantai ${floor}` })),
                        ].map((floor) => (
                            <button
                                key={floor.value || 'all'}
                                type="button"
                                onClick={() => selectFloor(floor.value)}
                                aria-pressed={form.lantai === floor.value}
                                className={`shrink-0 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                                    form.lantai === floor.value
                                        ? 'bg-[#10253f] text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                {floor.label}
                            </button>
                        ))}
                    </nav>
                </aside>

                <div>
                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {rooms.map((room) => {
                            const meta = roomStatusMeta(room.status);
                            const isMaintenance = room.status === 'maintenance';
                            const isSlotBusy = hasTimeFilter && room.has_conflict_in_slot;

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
                                        <span
                                            className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}
                                        >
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
                                                {room.kapasitas} orang
                                            </span>
                                        </div>

                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                                            <MapPin className="size-3.5 shrink-0" />
                                            {roomFloorLabel(room.lokasi)}
                                        </p>

                                        {hasTimeFilter && !isMaintenance && (
                                            <div
                                                className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                                    isSlotBusy
                                                        ? 'bg-rose-50 text-rose-700'
                                                        : 'bg-emerald-50 text-emerald-700'
                                                }`}
                                            >
                                                {isSlotBusy ? (
                                                    <>
                                                        <XCircle className="size-3.5" /> Terpakai di jam tersebut
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle2 className="size-3.5" /> Kosong di jam tersebut
                                                    </>
                                                )}
                                            </div>
                                        )}

                                        <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-4">
                                            <Link
                                                href={route('user.rooms.show', room.id)}
                                                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                            >
                                                <Eye className="size-3.5" />
                                                Detail & Jadwal
                                            </Link>
                                            {!isMaintenance && (
                                                <Link
                                                    href={bookingLink(room.id)}
                                                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10253f] text-xs font-semibold text-white hover:bg-[#183858]"
                                                >
                                                    <CalendarPlus className="size-3.5" />
                                                    Pinjam
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {rooms.length === 0 && (
                        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-14 text-center text-sm text-slate-500">
                            Tidak ada ruangan yang cocok dengan kriteria pencarian Anda.
                        </div>
                    )}
                </div>
            </div>
        </UserLayout>
    );
}
