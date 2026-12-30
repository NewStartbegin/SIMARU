import { Head, Link, router } from '@inertiajs/react';
import { ClipboardList, Eye, Plus, RotateCcw, Search, SearchX, ShieldAlert, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import UserBookingDetailModal, { userStatusBadge } from '@/components/UserBookingDetailModal';
import UserLayout from '@/layouts/UserLayout';
import { formatDate, shortTime } from '@/lib/simaru';
import { Booking, Paginated } from '@/types';

interface Props {
    bookings: Paginated<Booking>;
    filters: { status: string; search: string };
}

const STATUS_TABS: { key: string; label: string }[] = [
    { key: '', label: 'Semua' },
    { key: 'menunggu', label: 'Menunggu' },
    { key: 'disetujui', label: 'Disetujui' },
    { key: 'ditolak', label: 'Ditolak' },
    { key: 'selesai', label: 'Selesai' },
    { key: 'kedaluwarsa', label: 'Kedaluwarsa' },
    { key: 'dibatalkan', label: 'Dibatalkan' },
];

export default function UserBookingsIndex({ bookings, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [actionError, setActionError] = useState('');
    const [cancelling, setCancelling] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [modalOpen, setModalOpen] = useState(false);

    const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

    // Sinkronkan filter saat navigasi browser (back/forward) atau link eksternal
    useEffect(() => {
        setSearch(filters.search ?? '');
        setStatus(filters.status ?? '');
    }, [filters.search, filters.status]);

    // Sinkronkan data modal ketika data tabel diperbarui (mis. setelah pembatalan)
    useEffect(() => {
        setSelectedBooking((prev) => {
            if (!prev) return null;
            const fresh = bookings.data.find((item) => item.id === prev.id);
            return fresh ?? prev;
        });
    }, [bookings.data]);

    const applyFilter = (overrides?: Partial<{ search: string; status: string }>) => {
        const nextSearch = (overrides?.search ?? search).trim();
        const nextStatus = overrides?.status ?? status;
        setSearch(overrides?.search ?? search);
        setStatus(nextStatus);

        router.get(
            route('user.bookings.index'),
            {
                search: nextSearch || undefined,
                status: nextStatus || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get(route('user.bookings.index'), {}, { preserveState: true, preserveScroll: true, replace: true });
    };

    const openDetail = (booking: Booking, triggerEl: HTMLButtonElement) => {
        lastTriggerRef.current = triggerEl;
        setActionError('');
        setSelectedBooking(booking);
        setModalOpen(true);
    };

    const handleModalOpenChange = (open: boolean) => {
        setModalOpen(open);
        if (!open) {
            window.requestAnimationFrame(() => {
                lastTriggerRef.current?.focus({ preventScroll: true });
            });
        }
    };

    const cancelBooking = (b: Booking) => {
        if (!window.confirm(`Batalkan pengajuan peminjaman ${b.room?.kode} pada ${formatDate(b.tanggal)}?`)) return;
        setActionError('');
        setCancelling(true);

        router.post(
            route('user.bookings.cancel', b.id),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setSelectedBooking((prev) =>
                        prev && prev.id === b.id
                            ? { ...prev, status: 'dibatalkan', can_edit: false, can_cancel: false }
                            : prev
                    );
                },
                onError: (errors) => {
                    setActionError(errors.booking ?? 'Peminjaman tidak dapat dibatalkan.');
                },
                onFinish: () => setCancelling(false),
            }
        );
    };

    const hasActiveFilter = Boolean(search.trim() || status);

    return (
        <UserLayout title="Riwayat Peminjaman">
            <Head title="Riwayat Peminjaman" />

            <div className="space-y-4">
                {/* Header Halaman Compact */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold tracking-tight text-[#11253C]">Riwayat Peminjaman</h2>
                    <Link
                        href={route('user.bookings.create')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#11253C] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1a3554]"
                    >
                        <Plus className="size-3.5" />
                        Ajukan Peminjaman
                    </Link>
                </div>

                {actionError && !modalOpen && (
                    <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
                    >
                        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                        <span>{actionError}</span>
                    </div>
                )}

                {/* Main Table Card */}
                <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    {/* Horizontal Minimalist Status Tabs */}
                    <div
                        role="tablist"
                        aria-label="Filter status peminjaman"
                        className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] px-4 sm:px-5"
                    >
                        {STATUS_TABS.map((tab) => {
                            const isActive = status === tab.key;
                            return (
                                <button
                                    key={tab.key || 'all'}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => applyFilter({ status: tab.key })}
                                    className={`shrink-0 border-b-2 px-3 py-3 text-xs transition ${
                                        isActive
                                            ? 'border-[#11253C] font-semibold text-[#11253C]'
                                            : 'border-transparent font-medium text-slate-500 hover:border-slate-300 hover:text-slate-800'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Single-Row Search & Action Bar */}
                    <form
                        onSubmit={submit}
                        className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:px-5"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari ruangan atau keperluan..."
                                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white pr-8 pl-8.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#11253C] focus:ring-2 focus:ring-[#11253C]/10"
                            />
                            {search && (
                                <button
                                    type="button"
                                    aria-label="Hapus kata kunci"
                                    onClick={() => applyFilter({ search: '' })}
                                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-[#11253C] px-4 text-xs font-semibold text-white transition hover:bg-[#1a3554] sm:flex-none"
                            >
                                Cari
                            </button>
                            <button
                                type="button"
                                onClick={handleReset}
                                disabled={!hasActiveFilter}
                                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#11253C] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                            >
                                <RotateCcw className="size-3.5" />
                                Reset
                            </button>
                        </div>
                    </form>

                    {/* Compact Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px] text-left">
                            <thead className="border-b border-[#E2E8F0] bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-4 py-2.5 sm:px-5">Ruangan</th>
                                    <th className="px-4 py-2.5 sm:px-5">Tanggal &amp; Waktu</th>
                                    <th className="px-4 py-2.5 sm:px-5">Keperluan</th>
                                    <th className="px-4 py-2.5 sm:px-5">Status</th>
                                    <th className="px-4 py-2.5 text-right sm:px-5">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {bookings.data.length > 0 ? (
                                    bookings.data.map((b) => {
                                        const badge = userStatusBadge(b.status);
                                        return (
                                            <tr key={b.id} className="bg-white transition-colors hover:bg-slate-50/70">
                                                {/* Ruangan: Kode semibold + Nama sekunder (tanpa background badge) */}
                                                <td className="px-4 py-3 sm:px-5">
                                                    <p className="font-semibold text-[#11253C]">{b.room?.kode ?? '-'}</p>
                                                    <p
                                                        className="mt-0.5 max-w-[200px] truncate text-[11px] text-slate-500"
                                                        title={b.room?.nama}
                                                    >
                                                        {b.room?.nama ?? '-'}
                                                    </p>
                                                </td>

                                                {/* Tanggal & Waktu */}
                                                <td className="px-4 py-3 whitespace-nowrap sm:px-5">
                                                    <p className="font-medium tabular-nums text-[#11253C]">
                                                        {formatDate(b.tanggal)}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                                                        {shortTime(b.jam_mulai)} – {shortTime(b.jam_selesai)} WIB
                                                    </p>
                                                </td>

                                                {/* Keperluan (truncated) */}
                                                <td className="max-w-[260px] px-4 py-3 sm:px-5">
                                                    <p className="truncate text-slate-600" title={b.keperluan}>
                                                        {b.keperluan}
                                                    </p>
                                                </td>

                                                {/* Status Soft Badge */}
                                                <td className="px-4 py-3 whitespace-nowrap sm:px-5">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.pill}`}
                                                    >
                                                        <span className={`size-1.5 rounded-full ${badge.dot}`} />
                                                        {badge.label}
                                                    </span>
                                                </td>

                                                {/* Aksi: Tombol Detail outline navy dengan ikon eye */}
                                                <td className="px-4 py-3 text-right whitespace-nowrap sm:px-5">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => openDetail(b, e.currentTarget)}
                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#11253C]/25 bg-white px-3 text-xs font-semibold text-[#11253C] transition hover:border-[#11253C] hover:bg-slate-50"
                                                    >
                                                        <Eye className="size-3.5" />
                                                        Detail
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-12 text-center">
                                            {hasActiveFilter ? (
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <SearchX className="size-6 text-slate-300" />
                                                    <p className="text-xs font-medium text-slate-500">
                                                        Riwayat peminjaman tidak ditemukan
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={handleReset}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#11253C] hover:bg-slate-50"
                                                    >
                                                        <RotateCcw className="size-3" />
                                                        Reset filter
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center justify-center gap-1.5">
                                                    <ClipboardList className="size-6 text-slate-300" />
                                                    <p className="text-xs font-medium text-slate-500">
                                                        Belum ada riwayat peminjaman
                                                    </p>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer & Pagination */}
                    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-xs tabular-nums text-slate-500">
                            Menampilkan <span className="font-semibold text-[#11253C]">{bookings.from ?? 0}–{bookings.to ?? 0}</span> dari{' '}
                            <span className="font-semibold text-[#11253C]">{bookings.total}</span> peminjaman
                        </p>

                        {bookings.last_page > 1 && (
                            <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-1">
                                {bookings.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url ?? '#'}
                                        preserveScroll
                                        preserveState
                                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-xs font-medium tabular-nums transition ${
                                            link.active
                                                ? 'bg-[#11253C] text-white'
                                                : link.url
                                                  ? 'text-slate-600 hover:bg-slate-100 hover:text-[#11253C]'
                                                  : 'pointer-events-none text-slate-300'
                                        }`}
                                    >
                                        {link.label
                                            .replace('&laquo; Previous', '‹')
                                            .replace('Next &raquo;', '›')
                                            .replace('&laquo;', '‹')
                                            .replace('&raquo;', '›')}
                                    </Link>
                                ))}
                            </nav>
                        )}
                    </div>
                </section>
            </div>

            <UserBookingDetailModal
                booking={selectedBooking}
                open={modalOpen}
                onOpenChange={handleModalOpenChange}
                onCancelBooking={cancelBooking}
                cancelling={cancelling}
                actionError={actionError}
            />
        </UserLayout>
    );
}
