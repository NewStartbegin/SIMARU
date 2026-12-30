import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Ban,
    BookOpen,
    CalendarDays,
    Check,
    ChevronDown,
    Clock,
    DoorOpen,
    GraduationCap,
    History,
    Mail,
    Phone,
    Users,
    X,
} from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { formatDateTime, kategoriLabel, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking, BookingStatus, SharedData } from '@/types';

type ActionMode = 'approve' | 'reject' | 'cancel' | null;

export interface MinimalStatusStyle {
    label: string;
    dotColor: string;
    textColor: string;
    bgColor: string;
}

export function getMinimalStatusStyle(status: BookingStatus | string): MinimalStatusStyle {
    switch (status) {
        case 'menunggu':
            return { label: 'Menunggu', dotColor: '#F59E0B', textColor: '#B45309', bgColor: '#FEF6E7' };
        case 'disetujui':
            return { label: 'Disetujui', dotColor: '#10B981', textColor: '#047857', bgColor: '#E8F8F1' };
        case 'selesai':
            return { label: 'Selesai', dotColor: '#3B82F6', textColor: '#1D4ED8', bgColor: '#EAF2FE' };
        case 'ditolak':
            return { label: 'Ditolak', dotColor: '#EF4444', textColor: '#B91C1C', bgColor: '#FEEEEE' };
        case 'dibatalkan':
            return { label: 'Dibatalkan', dotColor: '#64748B', textColor: '#475569', bgColor: '#F1F5F9' };
        case 'kedaluwarsa':
            return { label: 'Kedaluwarsa', dotColor: '#94A3B8', textColor: '#64748B', bgColor: '#F3F4F6' };
        default:
            return { label: status, dotColor: '#94A3B8', textColor: '#64748B', bgColor: '#F3F4F6' };
    }
}

export function getNameInitials(name?: string | null): string {
    if (!name) return '?';
    const cleaned = name
        .replace(/^(dr\.?|prof\.?|ir\.?|drs\.?|h\.?|hj\.?)\s+/i, '')
        .split(',')[0]
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getAvatarTone(seed?: number | string | null): string {
    const num =
        typeof seed === 'number'
            ? seed
            : String(seed ?? '')
                  .split('')
                  .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return num % 2 === 0 ? 'bg-[#E6F4FE] text-[#1A568C]' : 'bg-[#E1F7FA] text-[#0E7490]';
}

function formatLongIndonesianDate(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(d);
}

interface TimelineEntry {
    id: string;
    title: string;
    timestamp?: string | null;
    note?: string | null;
    noteLabel?: string;
    dotColor: string;
    emphasizeNote?: boolean;
}

function buildTimeline(booking: Booking): TimelineEntry[] {
    const entries: TimelineEntry[] = [];
    const approverName = booking.approver?.name;

    if (booking.status === 'selesai') {
        entries.push({ id: 'status-selesai', title: 'Peminjaman selesai', dotColor: '#3B82F6' });
        if (booking.approved_at || approverName || booking.catatan_admin) {
            entries.push({
                id: 'approved',
                title: approverName ? `Disetujui oleh ${approverName}` : 'Peminjaman disetujui',
                timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
                note: booking.catatan_admin,
                noteLabel: 'Catatan admin',
                dotColor: '#10B981',
            });
        }
    } else if (booking.status === 'disetujui') {
        entries.push({
            id: 'status-disetujui',
            title: approverName ? `Disetujui oleh ${approverName}` : 'Peminjaman disetujui',
            timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            noteLabel: 'Catatan admin',
            dotColor: '#10B981',
        });
    } else if (booking.status === 'ditolak') {
        entries.push({
            id: 'status-ditolak',
            title: approverName ? `Ditolak oleh ${approverName}` : 'Pengajuan ditolak',
            timestamp: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            noteLabel: 'Alasan penolakan',
            dotColor: '#EF4444',
            emphasizeNote: true,
        });
    } else if (booking.status === 'dibatalkan') {
        entries.push({
            id: 'status-dibatalkan',
            title: booking.catatan_admin && approverName ? `Dibatalkan oleh ${approverName}` : 'Peminjaman dibatalkan',
            timestamp: booking.catatan_admin && booking.approved_at ? formatDateTime(booking.approved_at) : null,
            note: booking.catatan_admin,
            noteLabel: 'Alasan pembatalan',
            dotColor: '#64748B',
            emphasizeNote: Boolean(booking.catatan_admin),
        });
    } else if (booking.status === 'kedaluwarsa') {
        entries.push({
            id: 'status-kedaluwarsa',
            title: 'Kedaluwarsa (melewati waktu pemakaian)',
            dotColor: '#94A3B8',
        });
    } else {
        entries.push({ id: 'status-menunggu', title: 'Menunggu persetujuan', dotColor: '#F59E0B' });
    }

    entries.push({
        id: 'created',
        title: 'Pengajuan dibuat',
        timestamp: formatDateTime(booking.created_at),
        dotColor: '#CBD5E1',
    });

    return entries;
}

function Accordion({
    icon,
    label,
    summary,
    open,
    onToggle,
    children,
}: {
    icon: ReactNode;
    label: string;
    summary?: ReactNode;
    open: boolean;
    onToggle: () => void;
    children: ReactNode;
}) {
    return (
        <div className="border-b border-[#E5EAF2]">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-3 py-4 text-left"
            >
                <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-5 shrink-0 place-items-center text-[#64748B]">{icon}</span>
                    <span className="min-w-0">
                        <span className="block text-[13px] text-[#64748B]">{label}</span>
                        {summary && <span className="block truncate text-[15px] font-semibold text-[#10253F]">{summary}</span>}
                    </span>
                </span>
                <ChevronDown
                    className={`size-5 shrink-0 text-[#64748B] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>
            <div
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                    open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
            >
                <div className="overflow-hidden" inert={!open}>
                    <div className="pb-4">{children}</div>
                </div>
            </div>
        </div>
    );
}

interface DrawerContentBodyProps {
    booking: Booking;
    conflicts: Booking[];
    onClose: () => void;
    onBookingUpdated: (updated: Booking) => void;
    onDirtyChange: (dirty: boolean) => void;
}

function DrawerContentBody({ booking, conflicts, onClose, onBookingUpdated, onDirtyChange }: DrawerContentBodyProps) {
    const { auth } = usePage<SharedData>().props;
    const [actionMode, setActionMode] = useState<ActionMode>(null);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [dosenOpen, setDosenOpen] = useState(false);
    const actionFormRef = useRef<HTMLFormElement>(null);

    const form = useForm({ catatan_admin: booking.catatan_admin ?? '' });
    const bookingError = (form.errors as Record<string, string | undefined>).booking;

    useEffect(() => {
        setActionMode(null);
        setHistoryOpen(false);
        setDosenOpen(false);
        form.clearErrors();
        form.setData('catatan_admin', booking.catatan_admin ?? '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [booking.id, booking.status]);

    useEffect(() => {
        const hasUnsaved = actionMode !== null && form.data.catatan_admin.trim() !== (booking.catatan_admin ?? '').trim();
        onDirtyChange(actionMode !== null || hasUnsaved);
    }, [actionMode, form.data.catatan_admin, booking.catatan_admin, onDirtyChange]);

    useEffect(() => {
        if (actionMode && actionFormRef.current) {
            actionFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }, [actionMode]);

    const statusStyle = getMinimalStatusStyle(booking.status);
    const capacity = booking.room?.kapasitas ?? 0;
    const hasCapacity = Number.isFinite(capacity) && capacity > 0;
    const participantPct = hasCapacity ? Math.round((booking.jumlah_peserta / capacity) * 100) : 0;
    const barWidthPct = Math.min(100, Math.max(0, participantPct));
    const overCapacity = hasCapacity && participantPct > 100;

    const timeline = buildTimeline(booking);
    const canApproveOrReject = booking.status === 'menunggu';
    const canCancel = booking.status === 'disetujui';
    const hasConflicts = canApproveOrReject && conflicts.length > 0;
    const hasHistoryNote = timeline.some((t) => t.note);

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
            form.data.catatan_admin.trim() || (actionMode === 'cancel' ? 'Dibatalkan oleh administrator.' : null);

        form.post(targetRoute, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setActionMode(null);
                onDirtyChange(false);
                onBookingUpdated({
                    ...booking,
                    status: nextStatus,
                    catatan_admin: submittedNote,
                    approved_by: auth.user.id,
                    approved_at: new Date().toISOString(),
                    approver: { id: auth.user.id, name: auth.user.name, nrp_nip: auth.user.nrp_nip },
                });
            },
        });
    };

    const roomSubtitle = [booking.room?.lokasi, booking.room?.tipe ? roomTypeLabel(booking.room.tipe) : null]
        .filter(Boolean)
        .join(' · ');

    const rowClass = 'flex items-start justify-between gap-4 py-3.5';
    const labelClass = 'inline-flex shrink-0 items-center gap-2.5 text-[13px] text-[#64748B]';
    const valueClass = 'min-w-0 break-words text-right text-sm font-medium text-[#10213D]';

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            {/* Header */}
            <header className="shrink-0 border-b border-[#E5EAF2] bg-white px-4 py-5 sm:px-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <DialogPrimitive.Title className="text-xl font-bold leading-tight text-[#10253F]">
                            Detail Peminjaman
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description asChild>
                            <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
                                <span className="tabular-nums">#{booking.id}</span>
                                <span aria-hidden="true" className="h-3.5 w-px bg-[#E5EAF2]" />
                                <span
                                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                                    style={{ backgroundColor: statusStyle.bgColor, color: statusStyle.textColor }}
                                >
                                    <span className="size-1.5 rounded-full" style={{ backgroundColor: statusStyle.dotColor }} />
                                    {statusStyle.label}
                                </span>
                            </div>
                        </DialogPrimitive.Description>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail peminjaman"
                        className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-lg text-[#64748B] transition hover:bg-slate-100 hover:text-[#10213D]"
                    >
                        <X className="size-5" />
                    </button>
                </div>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 [scrollbar-color:#CBD5E1_transparent] [scrollbar-width:thin] sm:px-6">
                <div className="space-y-6">
                    {hasConflicts && (
                        <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900">
                            <div className="flex items-start gap-2.5">
                                <AlertTriangle className="mt-0.5 size-[18px] shrink-0 text-[#DC2626]" />
                                <div className="min-w-0">
                                    <p className="font-semibold">Jadwal bentrok dengan peminjaman disetujui</p>
                                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-red-800">
                                        {conflicts.map((c) => (
                                            <li key={c.id} className="break-words">
                                                #{c.id} · {shortTime(c.jam_mulai)}–{shortTime(c.jam_selesai)} oleh {c.user?.name} ({c.keperluan})
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {bookingError && (
                        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                            {bookingError}
                        </div>
                    )}

                    {/* Card Ruangan */}
                    <section className="rounded-2xl bg-[#EFFBFD] p-5">
                        <div className="flex items-center gap-3.5 border-b border-[#10253F]/8 pb-4">
                            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#CFF4FA] text-[#10253F]">
                                <DoorOpen className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-[22px] leading-tight font-bold text-[#10253F]" title={booking.room?.nama}>
                                    {booking.room?.kode ?? '-'}
                                </p>
                                {roomSubtitle && <p className="mt-0.5 truncate text-[13px] text-[#64748B]">{roomSubtitle}</p>}
                            </div>
                        </div>

                        <dl className="divide-y divide-[#10253F]/6">
                            <div className={rowClass}>
                                <dt className={labelClass}>
                                    <CalendarDays className="size-[18px]" />
                                    Tanggal
                                </dt>
                                <dd className={valueClass}>{formatLongIndonesianDate(booking.tanggal)}</dd>
                            </div>
                            <div className={rowClass}>
                                <dt className={labelClass}>
                                    <Clock className="size-[18px]" />
                                    Waktu
                                </dt>
                                <dd className={`${valueClass} tabular-nums`}>
                                    {shortTime(booking.jam_mulai)} – {shortTime(booking.jam_selesai)} WIB
                                </dd>
                            </div>
                            <div className={rowClass}>
                                <dt className={labelClass}>
                                    <BookOpen className="size-[18px]" />
                                    Keperluan
                                </dt>
                                <dd className={valueClass}>{booking.keperluan}</dd>
                            </div>
                            <div className="py-3.5 pb-0">
                                <div className="flex items-start justify-between gap-4">
                                    <dt className={labelClass}>
                                        <Users className="size-[18px]" />
                                        Peserta
                                    </dt>
                                    <dd className={`${valueClass} tabular-nums`}>
                                        {booking.jumlah_peserta}
                                        {hasCapacity ? ` / ${capacity} orang` : ' orang'}
                                    </dd>
                                </div>
                                {hasCapacity && (
                                    <div className="mt-3 flex items-center gap-3">
                                        <div
                                            role="progressbar"
                                            aria-valuenow={Math.min(participantPct, 100)}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-label="Penggunaan kapasitas ruangan"
                                            className="h-2 flex-1 overflow-hidden rounded-full bg-white/80"
                                        >
                                            <div
                                                className={`h-full rounded-full transition-all duration-300 ${
                                                    overCapacity ? 'bg-[#DC2626]' : 'bg-[#00CBE6]'
                                                }`}
                                                style={{ width: `${barWidthPct}%` }}
                                            />
                                        </div>
                                        <span
                                            className={`text-xs font-medium tabular-nums ${
                                                overCapacity ? 'text-[#DC2626]' : 'text-[#64748B]'
                                            }`}
                                        >
                                            {participantPct}%
                                        </span>
                                    </div>
                                )}
                            </div>
                        </dl>
                    </section>

                    {/* Peminjam */}
                    <section>
                        <h3 className="mb-4 text-base font-semibold text-[#10253F]">Peminjam</h3>
                        <div className="flex items-center gap-3.5">
                            <div
                                className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold ${getAvatarTone(
                                    booking.user?.id ?? booking.user?.name
                                )}`}
                            >
                                {getNameInitials(booking.user?.name)}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-[15px] font-semibold text-[#10213D]">{booking.user?.name ?? '-'}</p>
                                <p className="mt-0.5 truncate text-[13px] text-[#64748B]">
                                    <span className="tabular-nums">{booking.user?.nrp_nip ?? '-'}</span>
                                    {booking.user?.kategori && ` · ${kategoriLabel(booking.user.kategori)}`}
                                </p>
                            </div>
                        </div>

                        {(booking.user?.no_hp || booking.user?.email) && (
                            <ul className="mt-4 space-y-3">
                                {booking.user?.no_hp && (
                                    <li className="flex items-center gap-3 text-sm">
                                        <Phone className="size-[18px] shrink-0 text-[#64748B]" />
                                        <a
                                            href={`tel:${booking.user.no_hp}`}
                                            className="min-w-0 break-all tabular-nums text-[#10213D] transition hover:text-[#10253F] hover:underline"
                                        >
                                            {booking.user.no_hp}
                                        </a>
                                    </li>
                                )}
                                {booking.user?.email && (
                                    <li className="flex items-center gap-3 text-sm">
                                        <Mail className="size-[18px] shrink-0 text-[#64748B]" />
                                        <a
                                            href={`mailto:${booking.user.email}`}
                                            className="min-w-0 break-all text-[#10213D] transition hover:text-[#10253F] hover:underline"
                                        >
                                            {booking.user.email}
                                        </a>
                                    </li>
                                )}
                            </ul>
                        )}
                        <div className="mt-5 border-b border-[#E5EAF2]" />
                    </section>

                    {/* Dosen Penanggung Jawab & Riwayat (accordion) */}
                    <section className="-mt-6">
                        {booking.dosen_pj && (
                            <Accordion
                                icon={<GraduationCap className="size-5" />}
                                label="Dosen penanggung jawab"
                                summary={booking.dosen_pj.name}
                                open={dosenOpen}
                                onToggle={() => setDosenOpen((o) => !o)}
                            >
                                <ul className="ml-8 space-y-3 text-sm text-[#10213D]">
                                    <li className="flex items-start justify-between gap-4">
                                        <span className="text-[13px] text-[#64748B]">NIP</span>
                                        <span className="break-all tabular-nums">{booking.dosen_pj.nrp_nip}</span>
                                    </li>
                                    {booking.dosen_pj.no_hp && (
                                        <li className="flex items-start justify-between gap-4">
                                            <span className="text-[13px] text-[#64748B]">Telepon</span>
                                            <a href={`tel:${booking.dosen_pj.no_hp}`} className="break-all tabular-nums hover:underline">
                                                {booking.dosen_pj.no_hp}
                                            </a>
                                        </li>
                                    )}
                                    {booking.dosen_pj.email && (
                                        <li className="flex items-start justify-between gap-4">
                                            <span className="text-[13px] text-[#64748B]">Email</span>
                                            <a href={`mailto:${booking.dosen_pj.email}`} className="break-all text-right hover:underline">
                                                {booking.dosen_pj.email}
                                            </a>
                                        </li>
                                    )}
                                </ul>
                            </Accordion>
                        )}

                        <Accordion
                            icon={<History className="size-5" />}
                            label="Riwayat & catatan"
                            summary={
                                !historyOpen && hasHistoryNote ? (
                                    <span className="text-[13px] font-medium text-[#D97706]">Ada catatan admin</span>
                                ) : undefined
                            }
                            open={historyOpen}
                            onToggle={() => setHistoryOpen((o) => !o)}
                        >
                            <ol className="ml-1.5 space-y-4">
                                {timeline.map((item, idx) => {
                                    const isLast = idx === timeline.length - 1;
                                    return (
                                        <li key={item.id} className="relative flex gap-3.5">
                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute top-4 left-[4px] h-[calc(100%+4px)] w-px bg-[#E5EAF2]"
                                                />
                                            )}
                                            <span
                                                className="relative mt-1.5 size-[9px] shrink-0 rounded-full"
                                                style={{ backgroundColor: item.dotColor }}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-[#10213D]">{item.title}</p>
                                                {item.timestamp && (
                                                    <p className="mt-0.5 text-xs tabular-nums text-[#64748B]">{item.timestamp}</p>
                                                )}
                                                {item.note && (
                                                    <div
                                                        className={`mt-2 rounded-lg px-3 py-2 text-[13px] leading-relaxed break-words ${
                                                            item.emphasizeNote
                                                                ? 'bg-[#FFF5F5] text-[#B91C1C]'
                                                                : 'bg-[#F5F7FB] text-[#475569]'
                                                        }`}
                                                    >
                                                        {item.noteLabel && (
                                                            <span className="mb-0.5 block text-xs font-semibold">{item.noteLabel}</span>
                                                        )}
                                                        {item.note}
                                                    </div>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </Accordion>
                    </section>

                    {/* Form konfirmasi tindakan */}
                    {actionMode && (
                        <form
                            ref={actionFormRef}
                            id={`drawer-booking-action-form-${booking.id}`}
                            onSubmit={submitAction}
                            className="rounded-2xl bg-[#F5F7FB] p-4"
                        >
                            <p className="text-[15px] font-semibold text-[#10253F]">
                                {actionMode === 'approve' && 'Konfirmasi Persetujuan'}
                                {actionMode === 'reject' && 'Alasan Penolakan'}
                                {actionMode === 'cancel' && 'Konfirmasi Pembatalan'}
                            </p>
                            <label
                                htmlFor={`drawer_catatan_admin_${booking.id}`}
                                className="mt-3 mb-1.5 block text-[13px] text-[#64748B]"
                            >
                                Catatan Admin {actionMode === 'reject' ? '(Wajib diisi)' : '(Opsional)'}
                            </label>
                            <textarea
                                id={`drawer_catatan_admin_${booking.id}`}
                                rows={3}
                                value={form.data.catatan_admin}
                                onChange={(e) => form.setData('catatan_admin', e.target.value)}
                                autoFocus
                                placeholder={
                                    actionMode === 'reject'
                                        ? 'Tuliskan alasan penolakan untuk peminjam...'
                                        : 'Tambahkan catatan singkat jika perlu...'
                                }
                                className="w-full rounded-xl border border-[#E5EAF2] bg-white px-3 py-2.5 text-sm text-[#10213D] placeholder:text-slate-400 outline-none transition focus:border-[#10253F]/40 focus:ring-2 focus:ring-[#00CBE6]/20"
                            />
                            <InputError message={form.errors.catatan_admin} />
                        </form>
                    )}
                </div>
            </div>

            {/* Footer */}
            <footer className="shrink-0 border-t border-[#E5EAF2] bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {actionMode ? (
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            disabled={form.processing}
                            onClick={() => {
                                form.clearErrors();
                                setActionMode(null);
                            }}
                            className="inline-flex h-12 items-center justify-center rounded-xl border border-[#E5EAF2] bg-white px-4 text-sm font-semibold text-[#10213D] transition duration-200 hover:bg-[#F8FAFC] disabled:opacity-60"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            form={`drawer-booking-action-form-${booking.id}`}
                            disabled={form.processing}
                            className={`inline-flex h-12 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                                actionMode === 'reject' ? 'bg-[#DC2626] hover:bg-[#B91C1C]' : 'bg-[#10253F] hover:bg-[#183858]'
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
                    </div>
                ) : canApproveOrReject ? (
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => openAction('reject')}
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-[#FFF5F5] px-4 text-sm font-semibold text-[#DC2626] transition duration-200 hover:bg-[#FEE2E2]"
                        >
                            <X className="size-[18px]" />
                            Tolak
                        </button>
                        <button
                            type="button"
                            onClick={() => openAction('approve')}
                            disabled={hasConflicts}
                            title={hasConflicts ? 'Tidak dapat disetujui karena jadwal bentrok' : undefined}
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#10253F] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-[#183858] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <Check className="size-[18px] text-[#00CBE6]" />
                            Setujui
                        </button>
                    </div>
                ) : canCancel ? (
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-12 items-center justify-center rounded-xl border border-[#E5EAF2] bg-white px-4 text-sm font-semibold text-[#10213D] transition duration-200 hover:bg-[#F8FAFC]"
                        >
                            Tutup
                        </button>
                        <button
                            type="button"
                            onClick={() => openAction('cancel')}
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-[#FFF5F5] px-4 text-sm font-semibold text-[#DC2626] transition duration-200 hover:bg-[#FEE2E2]"
                        >
                            <Ban className="size-[18px]" />
                            Batalkan
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#10253F] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-[#183858]"
                    >
                        Tutup
                    </button>
                )}
            </footer>
        </div>
    );
}

interface AdminBookingDetailDrawerProps {
    booking: Booking | null;
    conflicts: Booking[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onBookingUpdated: (updated: Booking) => void;
}

export default function AdminBookingDetailDrawer({
    booking,
    conflicts,
    open,
    onOpenChange,
    onBookingUpdated,
}: AdminBookingDetailDrawerProps) {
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
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#10213D]/35 backdrop-blur-[2px] duration-250 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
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
                    onCloseAutoFocus={(e) => {
                        e.preventDefault();
                    }}
                    className="fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-xl outline-none duration-250 ease-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:w-[min(100vw,470px)] sm:border-l sm:border-[#E5EAF2]"
                >
                    {booking && (
                        <DrawerContentBody
                            booking={booking}
                            conflicts={conflicts}
                            onClose={requestClose}
                            onBookingUpdated={onBookingUpdated}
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
