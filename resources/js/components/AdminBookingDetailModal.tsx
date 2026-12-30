import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Ban,
    Calendar,
    CheckCircle2,
    ChevronDown,
    Mail,
    Phone,
    X,
    XCircle,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { formatDateTime, kategoriLabel, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking, BookingStatus, SharedData } from '@/types';

type ActionMode = 'approve' | 'reject' | 'cancel' | null;

function getInitials(name: string | null | undefined): string {
    if (!name) return '?';
    const cleaned = name
        .replace(/^(Dr\.|Prof\.|Ir\.|H\.|Hj\.)\s*/i, '')
        .replace(/,.*$/, '')
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return name.slice(0, 1).toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatLongDate(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(d);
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

interface TimelineEntry {
    id: string;
    title: string;
    timestamp?: string | null;
    note?: string | null;
    tone: 'cyan' | 'emerald' | 'rose' | 'amber' | 'slate';
    emphasizeNote?: boolean;
}

function buildActualTimeline(booking: Booking): TimelineEntry[] {
    const entries: TimelineEntry[] = [];
    const approverName = booking.approver?.name;

    if (booking.status === 'selesai') {
        entries.push({
            id: 'status-selesai',
            title: 'Status saat ini: Selesai',
            tone: 'cyan',
        });
        if (booking.approved_at || approverName || booking.catatan_admin) {
            entries.push({
                id: 'approved',
                title: approverName ? `Disetujui oleh ${approverName}` : 'Peminjaman disetujui',
                timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
                note: booking.catatan_admin,
                tone: 'emerald',
            });
        }
    } else if (booking.status === 'disetujui') {
        entries.push({
            id: 'status-disetujui',
            title: approverName ? `Disetujui oleh ${approverName}` : 'Status saat ini: Disetujui',
            timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            tone: 'emerald',
        });
    } else if (booking.status === 'ditolak') {
        entries.push({
            id: 'status-ditolak',
            title: approverName ? `Ditolak oleh ${approverName}` : 'Status saat ini: Ditolak',
            timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            tone: 'rose',
            emphasizeNote: true,
        });
    } else if (booking.status === 'dibatalkan') {
        entries.push({
            id: 'status-dibatalkan',
            title: approverName ? `Dibatalkan oleh ${approverName}` : 'Status saat ini: Dibatalkan',
            timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            tone: 'rose',
            emphasizeNote: Boolean(booking.catatan_admin),
        });
    } else if (booking.status === 'kedaluwarsa') {
        entries.push({
            id: 'status-kedaluwarsa',
            title: 'Status saat ini: Kedaluwarsa',
            tone: 'slate',
        });
    } else {
        entries.push({
            id: 'status-menunggu',
            title: 'Status saat ini: Menunggu persetujuan',
            tone: 'amber',
        });
    }

    entries.push({
        id: 'created',
        title: 'Pengajuan dibuat',
        timestamp: formatDateTime(booking.created_at),
        tone: 'slate',
    });

    return entries;
}

const TIMELINE_DOT: Record<TimelineEntry['tone'], string> = {
    cyan: 'bg-cyan-600',
    emerald: 'bg-emerald-500',
    rose: 'bg-rose-500',
    amber: 'bg-amber-500',
    slate: 'bg-slate-400',
};

export interface BookingDetailViewProps {
    booking: Booking;
    conflicts: Booking[];
    onClose?: () => void;
    onActionSuccess?: (updatedBooking: Booking) => void;
    onDirtyChange?: (isDirty: boolean) => void;
    showHeader?: boolean;
    closeLabel?: string;
}

export function BookingDetailView({
    booking,
    conflicts,
    onClose,
    onActionSuccess,
    onDirtyChange,
    showHeader = true,
    closeLabel = 'Tutup',
}: BookingDetailViewProps) {
    const { auth } = usePage<SharedData>().props;
    const [actionMode, setActionMode] = useState<ActionMode>(null);
    const [historyOpen, setHistoryOpen] = useState(true);
    const actionFormRef = useRef<HTMLFormElement>(null);

    const form = useForm({ catatan_admin: booking.catatan_admin ?? '' });
    const bookingError = (form.errors as Record<string, string | undefined>).booking;

    // Reset state ketika booking berubah
    useEffect(() => {
        setActionMode(null);
        setHistoryOpen(true);
        form.clearErrors();
        form.setData('catatan_admin', booking.catatan_admin ?? '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [booking.id, booking.status]);

    // Informasikan ke modal jika terdapat input belum disimpan
    useEffect(() => {
        const hasUnsaved = actionMode !== null && form.data.catatan_admin.trim() !== (booking.catatan_admin ?? '').trim();
        onDirtyChange?.(actionMode !== null || hasUnsaved);
    }, [actionMode, form.data.catatan_admin, booking.catatan_admin, onDirtyChange]);

    // Auto-scroll ke form konfirmasi saat dibuka
    useEffect(() => {
        if (actionMode && actionFormRef.current) {
            actionFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }, [actionMode]);

    const badge = softStatusBadge(booking.status);
    const capacity = booking.room?.kapasitas ?? 0;
    const participantPct = capacity > 0 ? Math.round((booking.jumlah_peserta / capacity) * 100) : 0;
    const barWidthPct = Math.min(100, Math.max(0, participantPct));
    const capacityBarClass =
        participantPct > 100 ? 'bg-rose-500' : participantPct >= 85 ? 'bg-amber-500' : 'bg-cyan-600';

    const timeline = buildActualTimeline(booking);
    const canApproveOrReject = booking.status === 'menunggu';
    const canCancel = booking.status === 'menunggu' || booking.status === 'disetujui';
    const isTerminalStatus = !canApproveOrReject && !canCancel;
    const hasConflicts = canApproveOrReject && conflicts.length > 0;

    const openAction = (mode: Exclude<ActionMode, null>) => {
        form.clearErrors();
        if (mode === 'reject' && form.data.catatan_admin === (booking.catatan_admin ?? '')) {
            form.setData('catatan_admin', '');
        }
        setActionMode(mode);
    };

    const submitAction = (e?: FormEvent) => {
        e?.preventDefault();
        if (!actionMode) return;

        const targetRoute =
            actionMode === 'approve'
                ? route('admin.bookings.approve', booking.id)
                : actionMode === 'reject'
                  ? route('admin.bookings.reject', booking.id)
                  : route('admin.bookings.cancel', booking.id);

        const nextStatus: BookingStatus =
            actionMode === 'approve' ? 'disetujui' : actionMode === 'reject' ? 'ditolak' : 'dibatalkan';
        const submittedNote =
            form.data.catatan_admin.trim() ||
            (actionMode === 'cancel' ? 'Dibatalkan oleh administrator.' : null);

        form.post(targetRoute, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setActionMode(null);
                onDirtyChange?.(false);
                onActionSuccess?.({
                    ...booking,
                    status: nextStatus,
                    catatan_admin: submittedNote,
                    approved_by: auth.user.id,
                    approved_at: new Date().toISOString(),
                    approver: {
                        id: auth.user.id,
                        name: auth.user.name,
                        nrp_nip: auth.user.nrp_nip,
                    },
                });
            },
        });
    };

    const borrowerCategory = booking.user?.kategori;
    const borrowerRequiresDosenPj = borrowerCategory === 'mahasiswa' || borrowerCategory === 'organisasi';

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            {/* Sticky Header */}
            {showHeader && (
                <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
                    <div>
                        <DialogPrimitive.Title className="text-base font-semibold leading-tight text-[#10253f]">
                            Detail Peminjaman
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="mt-0.5 text-xs tabular-nums text-slate-500">
                            ID Peminjaman #{booking.id}
                        </DialogPrimitive.Description>
                    </div>
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup detail peminjaman"
                            className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100/80 text-slate-600 transition hover:bg-slate-200/80 hover:text-slate-900"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </header>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                <div className="space-y-5">
                    {/* Status Badge + Tanggal Pengajuan + Informasi Ruangan */}
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.pill}`}
                            >
                                <span className={`size-1.5 rounded-full ${badge.dot}`} />
                                {badge.label}
                            </span>
                            <span className="text-xs tabular-nums text-slate-500">
                                Diajukan {formatDateTime(booking.created_at)}
                            </span>
                        </div>

                        <div className="mt-3">
                            <h3 className="text-2xl font-bold leading-tight tracking-tight text-[#10253f]">
                                {booking.room?.kode ?? '-'}
                            </h3>
                            <p className="mt-0.5 text-sm font-medium text-slate-800">{booking.room?.nama ?? '-'}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {[booking.room?.lokasi, booking.room?.tipe ? roomTypeLabel(booking.room.tipe) : null]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        </div>
                    </div>

                    {/* Peringatan Bentrok Jadwal (hanya bila status menunggu & terdeteksi bentrok) */}
                    {hasConflicts && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
                            <div className="flex items-start gap-2.5">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                                <div>
                                    <p className="font-semibold">Bentrok dengan jadwal yang sudah disetujui</p>
                                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-rose-800">
                                        {conflicts.map((c) => (
                                            <li key={c.id}>
                                                #{c.id} · {shortTime(c.jam_mulai)}–{shortTime(c.jam_selesai)} oleh {c.user?.name} ({c.keperluan})
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Error dari validasi aksi server */}
                    {bookingError && (
                        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                            {bookingError}
                        </div>
                    )}

                    {/* Jadwal & Kapasitas (2 Compact Cards dalam 1 Baris) */}
                    <div className="grid gap-3.5 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
                            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                <Calendar className="size-3.5 text-cyan-700" />
                                Tanggal &amp; Waktu
                            </p>
                            <p className="mt-1.5 text-base font-bold text-[#10253f]">{formatLongDate(booking.tanggal)}</p>
                            <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                                {shortTime(booking.jam_mulai)} – {shortTime(booking.jam_selesai)} WIB
                            </p>
                        </div>

                        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
                            <p className="text-xs font-medium text-slate-500">Jumlah Peserta</p>
                            <div className="mt-1.5 flex items-baseline justify-between gap-2">
                                <p className="text-base font-bold tabular-nums text-[#10253f]">
                                    {booking.jumlah_peserta}
                                    {capacity > 0 && (
                                        <span className="font-semibold text-slate-400"> / {capacity}</span>
                                    )}
                                </p>
                                {capacity > 0 && (
                                    <span className="text-xs font-medium tabular-nums text-slate-500">
                                        {participantPct}%
                                    </span>
                                )}
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className={`h-full rounded-full transition-all ${capacityBarClass}`}
                                    style={{ width: `${barWidthPct}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Informasi Peminjam & Dosen Penanggung Jawab (2 Kolom Tanpa Card Tambahan) */}
                    <div className="grid gap-5 border-b border-slate-100 pb-5 sm:grid-cols-2">
                        <div>
                            <p className="mb-2.5 text-xs font-semibold text-slate-700">Peminjam</p>
                            <div className="flex items-start gap-3">
                                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-100/80 text-xs font-semibold text-[#10253f]">
                                    {getInitials(booking.user?.name)}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#10253f]">
                                        {booking.user?.name ?? '-'}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        <span className="tabular-nums">{booking.user?.nrp_nip ?? '-'}</span>
                                        {booking.user?.kategori && ` · ${kategoriLabel(booking.user.kategori)}`}
                                    </p>
                                    {booking.user?.no_hp && (
                                        <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-slate-500">
                                            <Phone className="size-3 shrink-0 text-slate-400" />
                                            {booking.user.no_hp}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2.5 text-xs font-semibold text-slate-700">Dosen Penanggung Jawab</p>
                            {booking.dosen_pj ? (
                                <div className="flex items-start gap-3">
                                    <div className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-100/80 text-xs font-semibold text-[#10253f]">
                                        {getInitials(booking.dosen_pj.name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-[#10253f]">
                                            {booking.dosen_pj.name}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Dosen · <span className="tabular-nums">{booking.dosen_pj.nrp_nip}</span>
                                        </p>
                                        {booking.dosen_pj.no_hp ? (
                                            <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-slate-500">
                                                <Phone className="size-3 shrink-0 text-slate-400" />
                                                {booking.dosen_pj.no_hp}
                                            </p>
                                        ) : booking.dosen_pj.email ? (
                                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                                                <Mail className="size-3 shrink-0 text-slate-400" />
                                                {booking.dosen_pj.email}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-slate-400">
                                    {borrowerRequiresDosenPj
                                        ? 'Belum ditentukan'
                                        : 'Tidak memerlukan Dosen Penanggung Jawab'}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Keperluan */}
                    <div>
                        <p className="mb-2 text-xs font-semibold text-slate-700">Keperluan</p>
                        <div className="rounded-xl bg-slate-50/90 px-4 py-3 text-sm leading-relaxed text-slate-700">
                            {booking.keperluan}
                        </div>
                    </div>

                    {/* Riwayat & Catatan Admin (Collapsible Vertical Timeline) */}
                    <div>
                        <button
                            type="button"
                            onClick={() => setHistoryOpen((open) => !open)}
                            aria-expanded={historyOpen}
                            className="flex w-full items-center justify-between gap-2 py-1 text-left"
                        >
                            <span className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-700">Riwayat &amp; Catatan Admin</span>
                                {!historyOpen && booking.catatan_admin && (
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                            booking.status === 'ditolak' || booking.status === 'dibatalkan'
                                                ? 'bg-rose-50 text-rose-700'
                                                : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        Ada catatan
                                    </span>
                                )}
                            </span>
                            <ChevronDown
                                className={`size-4 text-slate-400 transition-transform ${
                                    historyOpen ? 'rotate-180' : ''
                                }`}
                            />
                        </button>

                        {historyOpen && (
                            <ol className="mt-2.5 space-y-3 pl-1">
                                {timeline.map((item, idx) => {
                                    const isLast = idx === timeline.length - 1;
                                    return (
                                        <li key={item.id} className="relative flex gap-3 pb-0.5">
                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute top-3.5 left-[5px] h-[calc(100%+4px)] w-px bg-slate-200"
                                                />
                                            )}
                                            <span
                                                className={`relative mt-1.5 size-2.5 shrink-0 rounded-full ${TIMELINE_DOT[item.tone]}`}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                                    <p className="text-xs font-medium text-slate-800">{item.title}</p>
                                                    {item.timestamp && (
                                                        <span className="text-[11px] tabular-nums text-slate-400">
                                                            {item.timestamp}
                                                        </span>
                                                    )}
                                                </div>
                                                {item.note && (
                                                    <p
                                                        className={`mt-1.5 rounded-lg px-3 py-2 text-xs leading-relaxed ${
                                                            item.emphasizeNote
                                                                ? 'border border-rose-200/80 bg-rose-50 text-rose-800'
                                                                : 'bg-slate-50 text-slate-600'
                                                        }`}
                                                    >
                                                        {item.note}
                                                    </p>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </div>

                    {/* Inline Form Konfirmasi Tindakan Admin */}
                    {actionMode && (
                        <form
                            ref={actionFormRef}
                            id={`booking-action-form-${booking.id}`}
                            onSubmit={submitAction}
                            className="rounded-xl border border-slate-200 bg-slate-50/90 p-4"
                        >
                            <p className="text-xs font-semibold text-[#10253f]">
                                {actionMode === 'approve' && 'Konfirmasi Persetujuan'}
                                {actionMode === 'reject' && 'Alasan Penolakan'}
                                {actionMode === 'cancel' && 'Konfirmasi Pembatalan'}
                            </p>
                            <div className="mt-2.5">
                                <label
                                    htmlFor={`catatan_admin_${booking.id}`}
                                    className="mb-1 block text-[11px] font-medium text-slate-600"
                                >
                                    Catatan Admin {actionMode === 'reject' ? '(Wajib diisi)' : '(Opsional)'}
                                </label>
                                <textarea
                                    id={`catatan_admin_${booking.id}`}
                                    rows={2}
                                    value={form.data.catatan_admin}
                                    onChange={(e) => form.setData('catatan_admin', e.target.value)}
                                    autoFocus
                                    placeholder={
                                        actionMode === 'reject'
                                            ? 'Tuliskan alasan penolakan untuk peminjam...'
                                            : 'Tambahkan catatan singkat jika perlu...'
                                    }
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/10"
                                />
                                <InputError message={form.errors.catatan_admin} />
                            </div>
                        </form>
                    )}
                </div>
            </div>

            {/* Sticky Footer */}
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
                {actionMode ? (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.clearErrors();
                                setActionMode(null);
                            }}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            form={`booking-action-form-${booking.id}`}
                            disabled={form.processing}
                            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white transition disabled:opacity-60 ${
                                actionMode === 'approve'
                                    ? 'bg-emerald-600 hover:bg-emerald-700'
                                    : actionMode === 'reject'
                                      ? 'bg-rose-600 hover:bg-rose-700'
                                      : 'bg-[#10253f] hover:bg-[#183858]'
                            }`}
                        >
                            {form.processing
                                ? 'Memproses...'
                                : actionMode === 'approve'
                                  ? 'Konfirmasi Setujui'
                                  : actionMode === 'reject'
                                    ? 'Konfirmasi Tolak'
                                    : 'Konfirmasi Batalkan'}
                        </button>
                    </>
                ) : (
                    <>
                        {onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                className={
                                    isTerminalStatus
                                        ? 'inline-flex h-9 min-w-[96px] items-center justify-center rounded-lg bg-[#10253f] px-4 text-xs font-semibold text-white transition hover:bg-[#183858]'
                                        : 'inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50'
                                }
                            >
                                {closeLabel}
                            </button>
                        )}

                        {canCancel && (
                            <button
                                type="button"
                                onClick={() => openAction('cancel')}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                            >
                                <Ban className="size-3.5" />
                                Batalkan
                            </button>
                        )}

                        {canApproveOrReject && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openAction('reject')}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                                >
                                    <XCircle className="size-3.5" />
                                    Tolak
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openAction('approve')}
                                    disabled={hasConflicts}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#10253f] px-4 text-xs font-semibold text-white transition hover:bg-[#183858] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    <CheckCircle2 className="size-3.5 text-cyan-300" />
                                    Setujui
                                </button>
                            </>
                        )}
                    </>
                )}
            </footer>
        </div>
    );
}

interface AdminBookingDetailModalProps {
    booking: Booking | null;
    conflicts: Booking[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onBookingUpdated: (updated: Booking) => void;
}

export default function AdminBookingDetailModal({
    booking,
    conflicts,
    open,
    onOpenChange,
    onBookingUpdated,
}: AdminBookingDetailModalProps) {
    const isDirtyRef = useRef(false);

    const requestClose = () => {
        if (isDirtyRef.current) {
            const confirmed = window.confirm('Terdapat input tindakan yang belum disimpan. Tutup detail peminjaman?');
            if (!confirmed) return;
        }
        isDirtyRef.current = false;
        onOpenChange(false);
    };

    return (
        <DialogPrimitive.Root
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) {
                    requestClose();
                } else {
                    onOpenChange(true);
                }
            }}
        >
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content
                    onEscapeKeyDown={(e) => {
                        if (isDirtyRef.current) {
                            e.preventDefault();
                            requestClose();
                        }
                    }}
                    onPointerDownOutside={(e) => {
                        if (isDirtyRef.current) {
                            e.preventDefault();
                            requestClose();
                        }
                    }}
                    className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-white shadow-xl outline-none duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-[960px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:border-slate-200/90 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95"
                >
                    {booking && (
                        <BookingDetailView
                            booking={booking}
                            conflicts={conflicts}
                            onClose={requestClose}
                            onActionSuccess={onBookingUpdated}
                            onDirtyChange={(dirty) => {
                                isDirtyRef.current = dirty;
                            }}
                        />
                    )}
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
