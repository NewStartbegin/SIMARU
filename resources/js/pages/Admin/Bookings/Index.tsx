import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarSearch,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Plus,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import AdminBookingDetailDrawer, {
    getAvatarTone,
    getMinimalStatusStyle,
    getNameInitials,
} from '@/components/AdminBookingDetailDrawer';
import AdminLayout from '@/layouts/AdminLayout';
import { shortTime } from '@/lib/simaru';
import { Booking, Paginated } from '@/types';

interface BookingCounts {
    all: number;
    menunggu: number;
    disetujui: number;
    selesai: number;
    ditolak: number;
    dibatalkan: number;
    kedaluwarsa: number;
}

interface BookingFilters {
    search: string;
    status: string;
    room_id: string;
    kategori: string;
    tanggal_dari: string;
    tanggal_sampai: string;
    per_page: number;
}

interface Props {
    bookings: Paginated<Booking>;
    conflictsByBooking?: Record<number, Booking[]>;
    rooms: { id: number; kode: string; nama: string }[];
    counts: BookingCounts;
    filters: BookingFilters;
}

function formatScheduleLine(tanggal: string, jamMulai: string, jamSelesai: string): string {
    const parsed = new Date(tanggal.length === 10 ? `${tanggal}T00:00:00` : tanggal);
    let dateText = tanggal;
    if (!Number.isNaN(parsed.getTime())) {
        const currentYear = new Date().getFullYear();
        const includeYear = parsed.getFullYear() !== currentYear;
        dateText = new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            ...(includeYear ? { year: 'numeric' } : {}),
        }).format(parsed);
    }

    return `${dateText} · ${shortTime(jamMulai)}–${shortTime(jamSelesai)}`;
}

function toIsoDate(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export default function AdminBookingsIndex({ bookings, conflictsByBooking = {}, rooms, counts, filters }: Props) {
    const [form, setForm] = useState<BookingFilters>({
        search: filters.search ?? '',
        status: filters.status ?? '',
        room_id: filters.room_id ?? '',
        kategori: filters.kategori ?? '',
        tanggal_dari: filters.tanggal_dari ?? '',
        tanggal_sampai: filters.tanggal_sampai ?? '',
        per_page: filters.per_page ?? 15,
    });
    const [isLoading, setIsLoading] = useState(false);

    // Dropdown status & Popover filter tambahan
    const [statusOpen, setStatusOpen] = useState(false);
    const [filterOpen, setFilterOpen] = useState(false);
    const [draftRoomId, setDraftRoomId] = useState(filters.room_id ?? '');
    const [draftKategori, setDraftKategori] = useState(filters.kategori ?? '');
    const [draftStart, setDraftStart] = useState(filters.tanggal_dari ?? '');
    const [draftEnd, setDraftEnd] = useState(filters.tanggal_sampai ?? '');

    // Side Drawer Detail Peminjaman
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    const statusDropdownRef = useRef<HTMLDivElement>(null);
    const filterPopoverRef = useRef<HTMLDivElement>(null);
    const lastTriggerRef = useRef<HTMLElement | null>(null);
    const isFirstRender = useRef(true);
    const formRef = useRef(form);
    formRef.current = form;

    // Sinkronkan data drawer bila tabel diperbarui setelah tindakan admin
    useEffect(() => {
        setSelectedBooking((prev) => {
            if (!prev) return null;
            const fresh = bookings.data.find((item) => item.id === prev.id);
            return fresh ?? prev;
        });
    }, [bookings.data]);

    // Sinkronkan state filter saat navigasi back/forward
    useEffect(() => {
        setForm({
            search: filters.search ?? '',
            status: filters.status ?? '',
            room_id: filters.room_id ?? '',
            kategori: filters.kategori ?? '',
            tanggal_dari: filters.tanggal_dari ?? '',
            tanggal_sampai: filters.tanggal_sampai ?? '',
            per_page: filters.per_page ?? 15,
        });
    }, [
        filters.search,
        filters.status,
        filters.room_id,
        filters.kategori,
        filters.tanggal_dari,
        filters.tanggal_sampai,
        filters.per_page,
    ]);

    const visitWithFilters = useCallback((next: BookingFilters) => {
        router.get(
            route('admin.bookings.index'),
            {
                search: next.search.trim() || undefined,
                status: next.status || undefined,
                room_id: next.room_id || undefined,
                kategori: next.kategori || undefined,
                tanggal_dari: next.tanggal_dari || undefined,
                tanggal_sampai: next.tanggal_sampai || undefined,
                per_page: next.per_page !== 15 ? next.per_page : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setIsLoading(true),
                onFinish: () => setIsLoading(false),
            }
        );
    }, []);

    const applyFilter = useCallback(
        (overrides: Partial<BookingFilters>) => {
            const next = { ...formRef.current, ...overrides };
            setForm(next);
            visitWithFilters(next);
        },
        [visitWithFilters]
    );

    // Debounce pencarian
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timer = window.setTimeout(() => {
            if (form.search.trim() !== (filters.search ?? '').trim()) {
                visitWithFilters(formRef.current);
            }
        }, 350);

        return () => window.clearTimeout(timer);
    }, [form.search, filters.search, visitWithFilters]);

    // Tutup dropdown status saat klik luar / Escape
    useEffect(() => {
        if (!statusOpen) return;
        const onPointerDown = (e: MouseEvent) => {
            if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
                setStatusOpen(false);
            }
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setStatusOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [statusOpen]);

    // Tutup popover filter tambahan saat klik luar / Escape
    useEffect(() => {
        if (!filterOpen) return;
        const onPointerDown = (e: MouseEvent) => {
            if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target as Node)) {
                setFilterOpen(false);
            }
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setFilterOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [filterOpen]);

    const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        visitWithFilters(form);
    };

    const handleOpenDetail = (booking: Booking, triggerEl?: HTMLElement | null) => {
        lastTriggerRef.current = triggerEl ?? null;
        setSelectedBooking(booking);
        setDrawerOpen(true);
    };

    const handleDrawerOpenChange = (open: boolean) => {
        setDrawerOpen(open);
        if (!open) {
            window.requestAnimationFrame(() => {
                lastTriggerRef.current?.focus({ preventScroll: true });
            });
        }
    };

    const handleOpenFilterPopover = () => {
        if (!filterOpen) {
            setDraftRoomId(form.room_id);
            setDraftKategori(form.kategori);
            setDraftStart(form.tanggal_dari);
            setDraftEnd(form.tanggal_sampai);
        }
        setStatusOpen(false);
        setFilterOpen((prev) => !prev);
    };

    const handleApplyExtraFilters = () => {
        setFilterOpen(false);
        applyFilter({
            room_id: draftRoomId,
            kategori: draftKategori,
            tanggal_dari: draftStart,
            tanggal_sampai: draftEnd,
        });
    };

    const handleResetExtraFilters = () => {
        setDraftRoomId('');
        setDraftKategori('');
        setDraftStart('');
        setDraftEnd('');
        setFilterOpen(false);
        applyFilter({
            room_id: '',
            kategori: '',
            tanggal_dari: '',
            tanggal_sampai: '',
        });
    };

    const handleResetAll = () => {
        const cleared: BookingFilters = {
            search: '',
            status: '',
            room_id: '',
            kategori: '',
            tanggal_dari: '',
            tanggal_sampai: '',
            per_page: form.per_page,
        };
        setDraftRoomId('');
        setDraftKategori('');
        setDraftStart('');
        setDraftEnd('');
        setFilterOpen(false);
        setStatusOpen(false);
        setForm(cleared);
        visitWithFilters(cleared);
    };

    const applyDatePreset = (preset: 'today' | '7d' | 'month') => {
        const now = new Date();
        if (preset === 'today') {
            const iso = toIsoDate(now);
            setDraftStart(iso);
            setDraftEnd(iso);
            return;
        }
        if (preset === '7d') {
            const start = new Date(now);
            start.setDate(now.getDate() - 6);
            setDraftStart(toIsoDate(start));
            setDraftEnd(toIsoDate(now));
            return;
        }
        const first = new Date(now.getFullYear(), now.getMonth(), 1);
        const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        setDraftStart(toIsoDate(first));
        setDraftEnd(toIsoDate(last));
    };

    const statusOptions: { key: string; label: string; count: number; dotColor?: string }[] = [
        { key: '', label: 'Semua status', count: counts.all },
        { key: 'menunggu', label: 'Menunggu', count: counts.menunggu, dotColor: '#F59E0B' },
        { key: 'disetujui', label: 'Disetujui', count: counts.disetujui, dotColor: '#10B981' },
        { key: 'selesai', label: 'Selesai', count: counts.selesai, dotColor: '#3B82F6' },
        { key: 'ditolak', label: 'Ditolak', count: counts.ditolak, dotColor: '#EF4444' },
        { key: 'dibatalkan', label: 'Dibatalkan', count: counts.dibatalkan, dotColor: '#64748B' },
        { key: 'kedaluwarsa', label: 'Kedaluwarsa', count: counts.kedaluwarsa, dotColor: '#94A3B8' },
    ];

    const activeStatusOption = statusOptions.find((opt) => opt.key === form.status) ?? statusOptions[0];
    const activeExtraFilterCount = [
        Boolean(form.room_id),
        Boolean(form.kategori),
        Boolean(form.tanggal_dari || form.tanggal_sampai),
    ].filter(Boolean).length;
    const hasAnyFilter = Boolean(form.search.trim() || form.status || activeExtraFilterCount > 0);

    // Ambil URL pagination prev & next dari paginator backend Laravel (withQueryString)
    const prevLink = bookings.links[0]?.url ?? null;
    const nextLink = bookings.links[bookings.links.length - 1]?.url ?? null;

    const goToPage = (url: string | null) => {
        if (!url) return;
        router.visit(url, {
            preserveState: true,
            preserveScroll: true,
            onStart: () => setIsLoading(true),
            onFinish: () => setIsLoading(false),
        });
    };

    return (
        <AdminLayout title="Data Peminjaman">
            <Head title="Data Peminjaman" />

            <div className="space-y-5 sm:space-y-6">
                {/* Toolbar Horizontal (di luar card tabel) */}
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    {/* Kiri: Search + Status Dropdown + Filter Tambahan */}
                    <div className="flex flex-1 flex-wrap items-center gap-3 md:flex-nowrap">
                        {/* Search Input (~40-45% lebar konten pada desktop) */}
                        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-[44%] md:min-w-[240px] md:max-w-[460px]">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-[#64748B]" />
                            <input
                                type="text"
                                value={form.search}
                                onChange={(e) => setForm((prev) => ({ ...prev, search: e.target.value }))}
                                placeholder="Cari peminjam..."
                                aria-label="Cari peminjam, NRP/NIP, ruangan, atau keperluan"
                                className="h-11 w-full rounded-xl border border-[#E5EAF2] bg-white pr-9 pl-10 text-sm text-[#10213D] placeholder:text-[#64748B] shadow-[0_1px_2px_rgba(16,37,63,0.03)] outline-none transition focus:border-[#10253F]/40 focus:ring-2 focus:ring-[#22D3EE]/20"
                            />
                            {form.search && (
                                <button
                                    type="button"
                                    aria-label="Hapus pencarian"
                                    onClick={() => applyFilter({ search: '' })}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#64748B] transition hover:bg-slate-100 hover:text-[#10213D]"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </form>

                        {/* Dropdown Status + Tombol Filter Tambahan */}
                        <div className="flex w-full items-center gap-3 sm:w-auto">
                            {/* Custom Dropdown "Semua status" dengan jumlah data per status */}
                            <div ref={statusDropdownRef} className="relative flex-1 sm:flex-none">
                                <button
                                    type="button"
                                    aria-haspopup="listbox"
                                    aria-expanded={statusOpen}
                                    onClick={() => {
                                        setFilterOpen(false);
                                        setStatusOpen((open) => !open);
                                    }}
                                    className="inline-flex h-11 w-full min-w-[168px] items-center justify-between gap-2.5 rounded-xl border border-[#E5EAF2] bg-white px-4 text-sm font-medium text-[#10213D] shadow-[0_1px_2px_rgba(16,37,63,0.03)] transition hover:border-slate-300 hover:bg-[#F8FAFC] sm:w-[178px]"
                                >
                                    <span className="flex items-center gap-2 truncate">
                                        {activeStatusOption.dotColor && (
                                            <span
                                                className="size-2 shrink-0 rounded-full"
                                                style={{ backgroundColor: activeStatusOption.dotColor }}
                                            />
                                        )}
                                        <span className="truncate">{activeStatusOption.label}</span>
                                    </span>
                                    <ChevronDown
                                        className={`size-[18px] shrink-0 text-[#64748B] transition-transform ${
                                            statusOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>

                                {statusOpen && (
                                    <div
                                        role="listbox"
                                        aria-label="Filter status peminjaman"
                                        className="absolute left-0 z-30 mt-2 w-60 rounded-2xl border border-[#E5EAF2] bg-white p-1.5 shadow-[0_10px_28px_rgba(16,37,63,0.08)]"
                                    >
                                        {statusOptions.map((opt) => {
                                            const isSelected = form.status === opt.key;
                                            return (
                                                <button
                                                    key={opt.key || 'all'}
                                                    type="button"
                                                    role="option"
                                                    aria-selected={isSelected}
                                                    onClick={() => {
                                                        setStatusOpen(false);
                                                        applyFilter({ status: opt.key });
                                                    }}
                                                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                                                        isSelected
                                                            ? 'bg-[#F5F7FB] font-medium text-[#10213D]'
                                                            : 'text-[#10213D] hover:bg-[#F8FAFC]'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5 truncate">
                                                        {opt.dotColor ? (
                                                            <span
                                                                className="size-2 shrink-0 rounded-full"
                                                                style={{ backgroundColor: opt.dotColor }}
                                                            />
                                                        ) : (
                                                            <span className="size-2 shrink-0 rounded-full bg-slate-300" />
                                                        )}
                                                        <span className="truncate">{opt.label}</span>
                                                    </span>
                                                    <span className="flex items-center gap-2">
                                                        <span className="text-xs tabular-nums text-[#64748B]">
                                                            {opt.count}
                                                        </span>
                                                        {isSelected && (
                                                            <Check className="size-3.5 text-[#10253F]" />
                                                        )}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Tombol Filter Tambahan (SlidersHorizontal) */}
                            <div ref={filterPopoverRef} className="relative">
                                <button
                                    type="button"
                                    onClick={handleOpenFilterPopover}
                                    aria-label="Filter tambahan"
                                    aria-expanded={filterOpen}
                                    title="Filter tambahan"
                                    className={`relative grid size-11 shrink-0 place-items-center rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,37,63,0.03)] transition ${
                                        activeExtraFilterCount > 0 || filterOpen
                                            ? 'border-[#10253F]/30 bg-[#F8FAFC] text-[#10253F]'
                                            : 'border-[#E5EAF2] text-[#10213D] hover:border-slate-300 hover:bg-[#F8FAFC]'
                                    }`}
                                >
                                    <SlidersHorizontal className="size-[18px]" />
                                    {activeExtraFilterCount > 0 && (
                                        <span
                                            aria-label={`${activeExtraFilterCount} filter aktif`}
                                            className="absolute top-2 right-2 size-2 rounded-full bg-[#22D3EE] ring-2 ring-white"
                                        />
                                    )}
                                </button>

                                {filterOpen && (
                                    <div className="absolute right-0 z-30 mt-2 w-[310px] rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_12px_32px_rgba(16,37,63,0.1)] sm:left-0 sm:right-auto sm:w-[336px]">
                                        <div className="mb-3.5 flex items-center justify-between">
                                            <p className="text-sm font-semibold text-[#10213D]">Filter Tambahan</p>
                                            <button
                                                type="button"
                                                onClick={() => setFilterOpen(false)}
                                                aria-label="Tutup popover filter"
                                                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#10213D]"
                                            >
                                                <X className="size-4" />
                                            </button>
                                        </div>

                                        <div className="space-y-3.5">
                                            {/* Filter Ruangan */}
                                            <div>
                                                <label
                                                    htmlFor="filter-room"
                                                    className="mb-1.5 block text-xs font-medium text-[#64748B]"
                                                >
                                                    Ruangan
                                                </label>
                                                <select
                                                    id="filter-room"
                                                    value={draftRoomId}
                                                    onChange={(e) => setDraftRoomId(e.target.value)}
                                                    className="h-10 w-full rounded-[10px] border border-[#E5EAF2] bg-white px-3 text-sm text-[#10213D] outline-none transition focus:border-[#10253F]/40 focus:ring-2 focus:ring-[#22D3EE]/20"
                                                >
                                                    <option value="">Semua ruangan</option>
                                                    {rooms.map((r) => (
                                                        <option key={r.id} value={r.id}>
                                                            {r.kode} — {r.nama}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Filter Kategori Peminjam */}
                                            <div>
                                                <label
                                                    htmlFor="filter-kategori"
                                                    className="mb-1.5 block text-xs font-medium text-[#64748B]"
                                                >
                                                    Kategori Peminjam
                                                </label>
                                                <select
                                                    id="filter-kategori"
                                                    value={draftKategori}
                                                    onChange={(e) => setDraftKategori(e.target.value)}
                                                    className="h-10 w-full rounded-[10px] border border-[#E5EAF2] bg-white px-3 text-sm text-[#10213D] outline-none transition focus:border-[#10253F]/40 focus:ring-2 focus:ring-[#22D3EE]/20"
                                                >
                                                    <option value="">Semua kategori</option>
                                                    <option value="mahasiswa">Mahasiswa</option>
                                                    <option value="dosen">Dosen</option>
                                                    <option value="tendik">Tendik</option>
                                                    <option value="organisasi">Organisasi</option>
                                                </select>
                                            </div>

                                            {/* Filter Rentang Tanggal */}
                                            <div>
                                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                                    <span className="text-xs font-medium text-[#64748B]">
                                                        Rentang Tanggal
                                                    </span>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => applyDatePreset('today')}
                                                            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] transition hover:bg-[#F5F7FB] hover:text-[#10213D]"
                                                        >
                                                            Hari ini
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => applyDatePreset('7d')}
                                                            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] transition hover:bg-[#F5F7FB] hover:text-[#10213D]"
                                                        >
                                                            7 hari
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => applyDatePreset('month')}
                                                            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] transition hover:bg-[#F5F7FB] hover:text-[#10213D]"
                                                        >
                                                            Bulan ini
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <input
                                                        type="date"
                                                        aria-label="Tanggal mulai"
                                                        value={draftStart}
                                                        max={draftEnd || undefined}
                                                        onChange={(e) => setDraftStart(e.target.value)}
                                                        className="h-10 w-full rounded-[10px] border border-[#E5EAF2] bg-white px-2.5 text-xs text-[#10213D] outline-none transition focus:border-[#10253F]/40"
                                                    />
                                                    <input
                                                        type="date"
                                                        aria-label="Tanggal selesai"
                                                        value={draftEnd}
                                                        min={draftStart || undefined}
                                                        onChange={(e) => setDraftEnd(e.target.value)}
                                                        className="h-10 w-full rounded-[10px] border border-[#E5EAF2] bg-white px-2.5 text-xs text-[#10213D] outline-none transition focus:border-[#10253F]/40"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5EAF2] pt-3.5">
                                            <button
                                                type="button"
                                                onClick={handleResetExtraFilters}
                                                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E5EAF2] bg-white px-3.5 text-xs font-semibold text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#10213D]"
                                            >
                                                Reset
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleApplyExtraFilters}
                                                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#10253F] px-4 text-xs font-semibold text-white transition hover:bg-[#183858]"
                                            >
                                                Terapkan
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Kanan: Tombol "+ Buat Peminjaman" */}
                    <Link
                        href={route('admin.bookings.create')}
                        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#10253F] px-5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(16,37,63,0.12)] transition hover:bg-[#183858]"
                    >
                        <Plus className="size-[18px] text-[#22D3EE]" />
                        <span>Buat Peminjaman</span>
                    </Link>
                </div>

                {/* Container Tabel Putih Tunggal */}
                <section className="rounded-2xl border border-[#E5EAF2] bg-white px-5 shadow-[0_1px_3px_rgba(16,37,63,0.04)] sm:px-6">
                    {/* Desktop & Tablet Table */}
                    <div className="hidden md:block">
                        <table className="w-full table-fixed text-left">
                            <colgroup>
                                <col className="w-[28%]" />
                                <col className="w-[17%]" />
                                <col className="w-[25%]" />
                                <col className="w-[20%]" />
                                <col className="w-[10%]" />
                            </colgroup>
                            <thead>
                                <tr className="border-b border-[#E5EAF2]">
                                    <th className="py-4 pr-4 text-sm font-medium text-[#10213D]">Peminjam</th>
                                    <th className="py-4 pr-4 text-sm font-medium text-[#10213D]">Ruangan</th>
                                    <th className="py-4 pr-4 text-sm font-medium text-[#10213D]">Jadwal</th>
                                    <th className="py-4 pr-4 text-sm font-medium text-[#10213D]">Status</th>
                                    <th className="py-4 text-right">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E5EAF2]/80 text-sm">
                                {isLoading ? (
                                    Array.from({ length: 6 }).map((_, idx) => (
                                        <tr key={`skeleton-${idx}`} className="h-16 animate-pulse">
                                            <td className="py-3.5 pr-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="size-9 shrink-0 rounded-full bg-slate-100" />
                                                    <div className="h-4 w-32 rounded bg-slate-100" />
                                                </div>
                                            </td>
                                            <td className="py-3.5 pr-4">
                                                <div className="h-4 w-20 rounded bg-slate-100" />
                                            </td>
                                            <td className="py-3.5 pr-4">
                                                <div className="h-4 w-36 rounded bg-slate-100" />
                                            </td>
                                            <td className="py-3.5 pr-4">
                                                <div className="h-4 w-24 rounded bg-slate-100" />
                                            </td>
                                            <td className="py-3.5 text-right">
                                                <div className="ml-auto h-4 w-5 rounded bg-slate-100" />
                                            </td>
                                        </tr>
                                    ))
                                ) : bookings.data.length > 0 ? (
                                    bookings.data.map((b) => {
                                        const st = getMinimalStatusStyle(b.status);
                                        const isPending = b.status === 'menunggu';
                                        const userName = b.user?.name ?? '-';
                                        const scheduleText = formatScheduleLine(b.tanggal, b.jam_mulai, b.jam_selesai);

                                        return (
                                            <tr
                                                key={b.id}
                                                tabIndex={0}
                                                onClick={(e) => handleOpenDetail(b, e.currentTarget)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        handleOpenDetail(b, e.currentTarget);
                                                    }
                                                }}
                                                className="group h-16 cursor-pointer transition-colors hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none"
                                            >
                                                {/* Peminjam: Avatar 36px + Nama (1 baris) */}
                                                <td className="py-3.5 pr-4">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <div
                                                            className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${getAvatarTone(
                                                                b.user?.id ?? userName
                                                            )}`}
                                                        >
                                                            {getNameInitials(userName)}
                                                        </div>
                                                        <span
                                                            className="truncate text-sm font-medium text-[#10213D]"
                                                            title={userName}
                                                        >
                                                            {userName}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Ruangan: Kode saja tanpa badge */}
                                                <td className="py-3.5 pr-4">
                                                    <span
                                                        className="block truncate text-sm text-[#10213D]"
                                                        title={b.room?.nama ?? b.room?.kode}
                                                    >
                                                        {b.room?.kode ?? '-'}
                                                    </span>
                                                </td>

                                                {/* Jadwal: Satu baris dengan tabular-nums */}
                                                <td className="py-3.5 pr-4">
                                                    <span className="block truncate text-sm tabular-nums text-[#10213D]">
                                                        {scheduleText}
                                                    </span>
                                                </td>

                                                {/* Status: Titik kecil + teks (tanpa pill) */}
                                                <td className="py-3.5 pr-4">
                                                    <span
                                                        className="inline-flex items-center gap-2 text-sm font-medium"
                                                        style={{ color: st.textColor }}
                                                    >
                                                        <span
                                                            className="size-2 shrink-0 rounded-full"
                                                            style={{ backgroundColor: st.dotColor }}
                                                        />
                                                        <span className="truncate">{st.label}</span>
                                                    </span>
                                                </td>

                                                {/* Aksi: Tinjau (Menunggu) atau ChevronRight (lainnya) */}
                                                <td className="py-3.5 text-right">
                                                    {isPending ? (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenDetail(b, e.currentTarget);
                                                            }}
                                                            className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#C6F1F8] bg-[#EBFBFE] px-4 text-sm font-semibold text-[#10253F] transition hover:border-[#8FE3F2] hover:bg-[#D9F6FC]"
                                                        >
                                                            Tinjau
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            aria-label={`Lihat detail peminjaman ${userName}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenDetail(b, e.currentTarget);
                                                            }}
                                                            className="inline-grid size-9 place-items-center rounded-lg text-[#64748B] transition group-hover:translate-x-0.5 group-hover:text-[#10213D]"
                                                        >
                                                            <ChevronRight className="size-[18px]" />
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="py-16 text-center">
                                            <div className="flex flex-col items-center justify-center gap-3">
                                                <CalendarSearch
                                                    className="size-10 text-slate-300"
                                                    strokeWidth={1.5}
                                                />
                                                <p className="text-sm font-medium text-[#64748B]">
                                                    Tidak ada peminjaman
                                                </p>
                                                {hasAnyFilter && (
                                                    <button
                                                        type="button"
                                                        onClick={handleResetAll}
                                                        className="mt-1 inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E5EAF2] bg-white px-4 text-xs font-semibold text-[#10213D] transition hover:bg-[#F8FAFC]"
                                                    >
                                                        Reset Filter
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Compact List (tanpa horizontal scroll) */}
                    <div className="divide-y divide-[#E5EAF2]/80 md:hidden">
                        {isLoading ? (
                            Array.from({ length: 4 }).map((_, idx) => (
                                <div key={`m-skeleton-${idx}`} className="animate-pulse py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="size-9 shrink-0 rounded-full bg-slate-100" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 w-32 rounded bg-slate-100" />
                                            <div className="h-3.5 w-44 rounded bg-slate-100" />
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : bookings.data.length > 0 ? (
                            bookings.data.map((b) => {
                                const st = getMinimalStatusStyle(b.status);
                                const isPending = b.status === 'menunggu';
                                const userName = b.user?.name ?? '-';
                                const scheduleText = formatScheduleLine(b.tanggal, b.jam_mulai, b.jam_selesai);

                                return (
                                    <div
                                        key={b.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={(e) => handleOpenDetail(b, e.currentTarget)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                handleOpenDetail(b, e.currentTarget);
                                            }
                                        }}
                                        className="flex items-center justify-between gap-3 py-4 transition-colors active:bg-[#F8FAFC]"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div
                                                className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${getAvatarTone(
                                                    b.user?.id ?? userName
                                                )}`}
                                            >
                                                {getNameInitials(userName)}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-[#10213D]">
                                                    {userName}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs tabular-nums text-[#64748B]">
                                                    {b.room?.kode ?? '-'} · {scheduleText}
                                                </p>
                                                <span
                                                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium"
                                                    style={{ color: st.textColor }}
                                                >
                                                    <span
                                                        className="size-1.5 shrink-0 rounded-full"
                                                        style={{ backgroundColor: st.dotColor }}
                                                    />
                                                    {st.label}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="shrink-0">
                                            {isPending ? (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleOpenDetail(b, e.currentTarget);
                                                    }}
                                                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#C6F1F8] bg-[#EBFBFE] px-3.5 text-xs font-semibold text-[#10253F]"
                                                >
                                                    Tinjau
                                                </button>
                                            ) : (
                                                <ChevronRight className="size-[18px] text-[#64748B]" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                                <CalendarSearch className="size-10 text-slate-300" strokeWidth={1.5} />
                                <p className="text-sm font-medium text-[#64748B]">Tidak ada peminjaman</p>
                                {hasAnyFilter && (
                                    <button
                                        type="button"
                                        onClick={handleResetAll}
                                        className="mt-1 inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E5EAF2] bg-white px-4 text-xs font-semibold text-[#10213D]"
                                    >
                                        Reset Filter
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer Pagination Minimalis di Kanan Bawah */}
                    {bookings.data.length > 0 && (
                        <div className="flex items-center justify-end border-t border-[#E5EAF2]/80 py-5">
                            <nav aria-label="Navigasi halaman" className="inline-flex items-center gap-3">
                                <button
                                    type="button"
                                    disabled={!prevLink || bookings.current_page <= 1}
                                    onClick={() => goToPage(prevLink)}
                                    aria-label="Halaman sebelumnya"
                                    className="grid size-9 place-items-center rounded-[10px] border border-[#E5EAF2] bg-white text-[#10213D] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="size-[18px]" />
                                </button>

                                <span className="min-w-[44px] text-center text-sm font-medium tabular-nums text-[#10213D]">
                                    {bookings.current_page} / {Math.max(1, bookings.last_page)}
                                </span>

                                <button
                                    type="button"
                                    disabled={!nextLink || bookings.current_page >= bookings.last_page}
                                    onClick={() => goToPage(nextLink)}
                                    aria-label="Halaman berikutnya"
                                    className="grid size-9 place-items-center rounded-[10px] border border-[#E5EAF2] bg-white text-[#10213D] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronRight className="size-[18px]" />
                                </button>
                            </nav>
                        </div>
                    )}
                </section>
            </div>

            <AdminBookingDetailDrawer
                booking={selectedBooking}
                conflicts={selectedBooking ? conflictsByBooking[selectedBooking.id] ?? [] : []}
                open={drawerOpen}
                onOpenChange={handleDrawerOpenChange}
                onBookingUpdated={(updated) => setSelectedBooking(updated)}
            />
        </AdminLayout>
    );
}
