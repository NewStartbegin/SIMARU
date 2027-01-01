import { Head, Link, router } from '@inertiajs/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Building2, ChevronDown, Eye, MapPin, Pencil, Plus, Search, ShieldAlert, SlidersHorizontal, Trash2, Users, Wrench, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import RoomForm from '@/components/RoomForm';
import { roomFloorLabel, roomStatusMeta, roomTypeLabel } from '@/lib/simaru';
import { Paginated, Room } from '@/types';

type RoomDialog =
    | { mode: 'detail' | 'edit' | 'status' | 'delete'; room: Room }
    | null;

const displayRoomName = (room: Room) => room.nama.trim() || room.kode;

interface Props {
    rooms: Paginated<Room>;
    filters: { search: string; tipe: string; status: string; lantai: string };
}

export default function AdminRoomsIndex({ rooms, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [tipe, setTipe] = useState(filters.tipe ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [draftTipe, setDraftTipe] = useState(filters.tipe ?? '');
    const [draftStatus, setDraftStatus] = useState(filters.status ?? '');
    const [lantai, setLantai] = useState(filters.lantai ?? '');
    const [actionError, setActionError] = useState('');
    const [activeDialog, setActiveDialog] = useState<RoomDialog>(null);
    const [isDeletingRoom, setIsDeletingRoom] = useState(false);
    const isDeletingRoomRef = useRef(false);
    const filterDropdown = useRef<HTMLDetailsElement>(null);
    const activeFilterCount = Number(Boolean(tipe)) + Number(Boolean(status));

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = {
            search: overrides?.search ?? search,
            tipe: overrides?.tipe ?? tipe,
            status: overrides?.status ?? status,
            lantai: overrides?.lantai ?? lantai,
        };
        router.get(
            route('admin.rooms.index'),
            {
                search: next.search || undefined,
                tipe: next.tipe || undefined,
                status: next.status || undefined,
                lantai: next.lantai || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    useEffect(() => {
        const normalizedSearch = search.trim();
        if (normalizedSearch === filters.search) return;

        const timeout = window.setTimeout(() => {
            router.get(
                route('admin.rooms.index'),
                {
                    search: normalizedSearch || undefined,
                    tipe: tipe || undefined,
                    status: status || undefined,
                    lantai: lantai || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    only: ['rooms', 'filters'],
                    showProgress: false,
                },
            );
        }, 200);

        return () => window.clearTimeout(timeout);
    }, [search, filters.search, tipe, status, lantai]);

    const openFilters = () => {
        setDraftTipe(tipe);
        setDraftStatus(status);
    };

    const applyRoomFilters = () => {
        setTipe(draftTipe);
        setStatus(draftStatus);
        applyFilter({ tipe: draftTipe, status: draftStatus });
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const clearRoomFilters = () => {
        setDraftTipe('');
        setDraftStatus('');
        setTipe('');
        setStatus('');
        applyFilter({ tipe: '', status: '' });
        if (filterDropdown.current) filterDropdown.current.open = false;
    };

    const submitConfirmation = () => {
        if (!activeDialog || (activeDialog.mode !== 'status' && activeDialog.mode !== 'delete')) return;
        setActionError('');

        if (activeDialog.mode === 'status') {
            router.patch(
                route('admin.rooms.toggle-status', activeDialog.room.id),
                {},
                { preserveScroll: true, onSuccess: () => setActiveDialog(null) },
            );
        } else {
            if (isDeletingRoomRef.current) return;
            isDeletingRoomRef.current = true;
            setIsDeletingRoom(true);
            router.delete(route('admin.rooms.destroy', activeDialog.room.id), {
                preserveScroll: true,
                onSuccess: () => setActiveDialog(null),
                onError: (errors) => setActionError(errors.room ?? 'Ruangan tidak dapat dihapus.'),
                onFinish: () => {
                    isDeletingRoomRef.current = false;
                    setIsDeletingRoom(false);
                },
            });
        }
    };

    return (
        <AdminLayout title="Data Ruangan">
            <Head title="Manajemen Ruangan" />

            <div className="mb-7">
                <div>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Manajemen Ruangan</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Kelola ruang kelas, laboratorium, ruang rapat, kapasitas, dan status maintenance.
                    </p>
                </div>
            </div>

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Link
                        href={route('admin.rooms.create')}
                        className="inline-flex h-10 w-fit shrink-0 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                    >
                        <Plus className="size-4" />
                        Tambah Ruangan
                    </Link>
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:justify-end">
                        <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari ruangan..."
                                className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                            />
                        </div>
                    <details
                        ref={filterDropdown}
                        onToggle={(event) => {
                            if (event.currentTarget.open) openFilters();
                        }}
                        className="relative shrink-0"
                    >
                        <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                            <SlidersHorizontal className="size-4" />
                            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                            <ChevronDown className="size-4" />
                        </summary>
                        <div className="absolute top-full right-0 z-40 mt-2 w-[min(90vw,20rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                            <div>
                            <label htmlFor="room-filter-type" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Tipe Ruangan
                            </label>
                            <select
                                id="room-filter-type"
                                value={draftTipe}
                                onChange={(event) => setDraftTipe(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                            >
                                <option value="">Semua Tipe</option>
                                <option value="kelas">Ruang Kelas</option>
                                <option value="lab">Laboratorium</option>
                                <option value="ruang_rapat">Ruang Rapat</option>
                            </select>
                            </div>
                            <div className="mt-3">
                            <label htmlFor="room-filter-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Status Ruangan
                            </label>
                            <select
                                id="room-filter-status"
                                value={draftStatus}
                                onChange={(event) => setDraftStatus(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                            >
                                <option value="">Semua Status</option>
                                <option value="tersedia">Tersedia</option>
                                <option value="maintenance">Maintenance</option>
                            </select>
                            </div>
                            <div className="mt-4 flex justify-between border-t border-slate-100 pt-3">
                            <button
                                type="button"
                                onClick={clearRoomFilters}
                                className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                            >
                                Hapus
                            </button>
                            <button
                                type="button"
                                onClick={applyRoomFilters}
                                className="h-9 rounded-lg bg-[#10253f] px-3 text-sm font-semibold text-white hover:bg-[#183858]"
                            >
                                Terapkan
                            </button>
                            </div>
                        </div>
                    </details>
                    </div>
                </div>
            </section>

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
                                onClick={() => {
                                    setLantai(floor.value);
                                    applyFilter({ lantai: floor.value });
                                }}
                                aria-current={lantai === floor.value ? 'page' : undefined}
                                className={`shrink-0 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                                    lantai === floor.value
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
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {rooms.data.map((room) => {
                            const meta = roomStatusMeta(room.status);
                            const displayName = displayRoomName(room);
                            return (
                                <article
                                    key={room.id}
                                    className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                                >
                                    <div className="relative mb-4 aspect-[16/7] overflow-hidden rounded-xl bg-gradient-to-br from-[#10253f] to-[#1e4b73]">
                                        {room.foto_url ? (
                                            <img
                                                src={room.foto_url}
                                                alt={`Foto ${displayName}`}
                                                loading="lazy"
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex size-full items-center justify-center text-white/70">
                                                <Building2 className="size-8" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex min-w-0 items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-semibold text-slate-900">{displayName}</h3>
                                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                <MapPin className="size-3.5 shrink-0" />
                                                {roomFloorLabel(room.lokasi)}
                                            </p>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                            <Users className="size-3.5" />
                                            {room.kapasitas} orang
                                        </span>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800">
                                            {roomTypeLabel(room.tipe)}
                                        </span>
                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
                                            <span className={`size-1.5 rounded-full ${meta.dot}`} />
                                            {meta.label}
                                        </span>
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActionError('');
                                                setActiveDialog({ mode: 'detail', room });
                                            }}
                                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <Eye className="size-4" />
                                            Detail
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActionError('');
                                                setActiveDialog({ mode: 'edit', room });
                                            }}
                                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#10253f] px-3 text-sm font-medium text-white hover:bg-[#183858]"
                                        >
                                            <Pencil className="size-4" />
                                            Edit
                                        </button>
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
                </div>
            </div>

            <DialogPrimitive.Root
                open={activeDialog !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setActiveDialog(null);
                        setActionError('');
                    }
                }}
            >
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                    <DialogPrimitive.Content className="fixed inset-0 z-50 flex max-h-[100dvh] w-full flex-col overflow-y-auto bg-white p-5 shadow-xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
                        <DialogPrimitive.Close
                            aria-label="Tutup popup"
                            className="absolute top-4 right-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                            <X className="size-4" />
                        </DialogPrimitive.Close>

                        {activeDialog?.mode === 'detail' && (
                            <>
                                <div className="mb-6 pr-10">
                                    <p className="text-xs font-semibold tracking-wider text-cyan-700">DETAIL RUANGAN</p>
                                    <DialogPrimitive.Title className="mt-1 text-xl font-semibold text-slate-900">
                                        {displayRoomName(activeDialog.room)}
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="sr-only">
                                        Informasi detail {displayRoomName(activeDialog.room)}.
                                    </DialogPrimitive.Description>
                                </div>

                                <div className="mb-5 aspect-video max-h-80 overflow-hidden rounded-xl bg-gradient-to-br from-[#10253f] to-[#1e4b73]">
                                    {activeDialog.room.foto_url ? (
                                        <img
                                            src={activeDialog.room.foto_url}
                                            alt={`Foto ${displayRoomName(activeDialog.room)}`}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-full items-center justify-center text-white/70">
                                            <Building2 className="size-10" />
                                        </div>
                                    )}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Tipe</p>
                                        <p className="mt-1 font-semibold text-slate-900">{roomTypeLabel(activeDialog.room.tipe)}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Status</p>
                                        <p className="mt-1 font-semibold text-slate-900">{roomStatusMeta(activeDialog.room.status).label}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Kapasitas</p>
                                        <p className="mt-1 font-semibold text-slate-900">{activeDialog.room.kapasitas} orang</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Lokasi</p>
                                        <p className="mt-1 flex items-start gap-1.5 font-semibold text-slate-900">
                                            <MapPin className="mt-0.5 size-4 shrink-0" />
                                            {activeDialog.room.lokasi}
                                        </p>
                                    </div>
                                </div>

                                {activeDialog.room.deskripsi && (
                                    <div className="mt-5">
                                        <h3 className="text-sm font-semibold text-slate-800">Deskripsi</h3>
                                        <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{activeDialog.room.deskripsi}</p>
                                    </div>
                                )}

                                <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActionError('');
                                                setActiveDialog({ mode: 'status', room: activeDialog.room });
                                            }}
                                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-amber-200 px-3 text-sm font-medium text-amber-800 hover:bg-amber-50"
                                        >
                                            <Wrench className="size-4" />
                                            {activeDialog.room.status === 'tersedia' ? 'Jadikan maintenance' : 'Aktifkan'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActionError('');
                                                setActiveDialog({ mode: 'delete', room: activeDialog.room });
                                            }}
                                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
                                        >
                                            <Trash2 className="size-4" />
                                            Hapus
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveDialog({ mode: 'edit', room: activeDialog.room })}
                                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                                    >
                                        <Pencil className="size-4" />
                                        Edit ruangan
                                    </button>
                                </div>
                            </>
                        )}

                        {activeDialog?.mode === 'edit' && (
                            <div className="pr-1">
                                <div className="mb-5 pr-10">
                                    <p className="text-xs font-semibold tracking-wider text-cyan-700">PERBARUI RUANGAN</p>
                                    <DialogPrimitive.Title className="mt-1 text-xl font-semibold text-slate-900">
                                        Edit {activeDialog.room.kode}
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="mt-1 text-sm text-slate-500">
                                        Perbarui informasi ruangan lalu simpan perubahan.
                                    </DialogPrimitive.Description>
                                </div>
                                <RoomForm
                                    mode="edit"
                                    room={activeDialog.room}
                                    onCancel={() => setActiveDialog(null)}
                                    onSaved={() => setActiveDialog(null)}
                                />
                            </div>
                        )}

                        {(activeDialog?.mode === 'status' || activeDialog?.mode === 'delete') && (
                            <div className="mx-auto my-auto w-full max-w-lg py-8">
                                <div className={`mx-auto grid size-12 place-items-center rounded-full ${
                                    activeDialog.mode === 'delete' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                                }`}>
                                    {activeDialog.mode === 'delete' ? <Trash2 className="size-5" /> : <Wrench className="size-5" />}
                                </div>
                                <DialogPrimitive.Title className="mt-4 text-center text-lg font-semibold text-slate-900">
                                    {activeDialog.mode === 'delete' ? 'Hapus ruangan?' : 'Ubah status ruangan?'}
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="mt-2 text-center text-sm leading-6 text-slate-600">
                                    {activeDialog.mode === 'delete'
                                        ? `Ruangan ${activeDialog.room.kode} (${activeDialog.room.nama}) akan dihapus. Data peminjaman terkait dapat ikut terhapus.`
                                        : `Status ${activeDialog.room.kode} akan diubah menjadi ${activeDialog.room.status === 'tersedia' ? 'Maintenance' : 'Tersedia'}.`}
                                </DialogPrimitive.Description>
                                {actionError && (
                                    <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                                        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                                        {actionError}
                                    </div>
                                )}
                                <div className="mt-6 grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDialog(null);
                                            setActionError('');
                                        }}
                                        className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isDeletingRoom}
                                        onClick={submitConfirmation}
                                        className={`h-10 rounded-lg px-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60 ${
                                            activeDialog.mode === 'delete'
                                                ? 'bg-rose-600 hover:bg-rose-700'
                                                : 'bg-amber-600 hover:bg-amber-700'
                                        }`}
                                    >
                                        {activeDialog.mode === 'delete'
                                            ? isDeletingRoom ? 'Menghapus...' : 'Ya, hapus'
                                            : 'Ya, ubah status'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </AdminLayout>
    );
}
