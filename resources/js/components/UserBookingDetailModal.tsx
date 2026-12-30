import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Link } from '@inertiajs/react';
import { AlertCircle, Ban, Calendar, Pencil, Users, X } from 'lucide-react';
import { formatDateTime, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking, BookingStatus } from '@/types';

export function userStatusBadge(status: BookingStatus | string): { label: string; pill: string; dot: string } {
    switch (status) {
        case 'menunggu':
            return { label: 'Menunggu', pill: 'bg-amber-50/70 text-amber-700 border-amber-200/60', dot: 'bg-amber-500/80' };
        case 'disetujui':
            return { label: 'Disetujui', pill: 'bg-emerald-50/70 text-emerald-700 border-emerald-200/60', dot: 'bg-emerald-500/80' };
        case 'ditolak':
            return { label: 'Ditolak', pill: 'bg-rose-50/70 text-rose-700 border-rose-200/60', dot: 'bg-rose-500/80' };
        case 'selesai':
            return { label: 'Selesai', pill: 'bg-sky-50/70 text-sky-700 border-sky-200/60', dot: 'bg-sky-500/80' };
        case 'kedaluwarsa':
            return { label: 'Kedaluwarsa', pill: 'bg-slate-100/80 text-slate-600 border-slate-200/70', dot: 'bg-slate-400' };
        case 'dibatalkan':
            return { label: 'Dibatalkan', pill: 'bg-slate-100/80 text-slate-600 border-slate-200/70', dot: 'bg-slate-400' };
        default:
            return { label: status, pill: 'bg-slate-100/80 text-slate-600 border-slate-200/70', dot: 'bg-slate-400' };
    }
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

interface TimelineStep {
    id: string;
    label: string;
    time?: string | null;
    active: boolean;
}

function buildStatusTimeline(booking: Booking): TimelineStep[] {
    const steps: TimelineStep[] = [];
    const approverName = booking.approver?.name;

    if (booking.status === 'selesai') {
        steps.push({ id: 'selesai', label: 'Peminjaman selesai dilaksanakan', active: true });
        if (booking.approved_at || approverName) {
            steps.push({
                id: 'approved',
                label: approverName ? `Disetujui oleh ${approverName}` : 'Pengajuan disetujui',
                time: booking.approved_at ? formatDateTime(booking.approved_at) : null,
                active: false,
            });
        }
    } else if (booking.status === 'disetujui') {
        steps.push({
            id: 'disetujui',
            label: approverName ? `Disetujui oleh ${approverName}` : 'Pengajuan disetujui',
            time: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            active: true,
        });
    } else if (booking.status === 'ditolak') {
        steps.push({
            id: 'ditolak',
            label: approverName ? `Ditolak oleh ${approverName}` : 'Pengajuan ditolak',
            time: booking.approved_at ? formatDateTime(booking.approved_at) : null,
            active: true,
        });
    } else if (booking.status === 'dibatalkan') {
        steps.push({
            id: 'dibatalkan',
            label: 'Peminjaman dibatalkan',
            time: booking.catatan_admin && booking.approved_at ? formatDateTime(booking.approved_at) : null,
            active: true,
        });
    } else if (booking.status === 'kedaluwarsa') {
        steps.push({
            id: 'kedaluwarsa',
            label: 'Kedaluwarsa (melewati waktu pemakaian)',
            active: true,
        });
    } else {
        steps.push({
            id: 'menunggu',
            label: 'Menunggu persetujuan administrator',
            active: true,
        });
    }

    steps.push({
        id: 'created',
        label: 'Pengajuan dikirim',
        time: formatDateTime(booking.created_at),
        active: false,
    });

    return steps;
}

interface Props {
    booking: Booking | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCancelBooking: (booking: Booking) => void;
    cancelling: boolean;
    actionError: string;
}

export default function UserBookingDetailModal({
    booking,
    open,
    onOpenChange,
    onCancelBooking,
    cancelling,
    actionError,
}: Props) {
    const badge = booking ? userStatusBadge(booking.status) : null;
    const timeline = booking ? buildStatusTimeline(booking) : [];
    const isRejectedOrCancelled = booking?.status === 'ditolak' || booking?.status === 'dibatalkan';
    const capacity = booking?.room?.kapasitas ?? 0;

    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-white shadow-xl outline-none duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-[820px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:border-[#E2E8F0] sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95">
                    {booking && badge && (
                        <>
                            {/* Sticky Header */}
                            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
                                <div>
                                    <DialogPrimitive.Title className="text-base font-semibold leading-tight text-[#11253C]">
                                        Detail Peminjaman
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="mt-0.5 text-xs tabular-nums text-slate-500">
                                        ID Peminjaman #{booking.id}
                                    </DialogPrimitive.Description>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onOpenChange(false)}
                                    aria-label="Tutup detail peminjaman"
                                    className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-[#11253C]"
                                >
                                    <X className="size-4" />
                                </button>
                            </header>

                            {/* Scrollable Body */}
                            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                                <div className="space-y-4">
                                    {/* Status & Tanggal Pengajuan + Info Ruangan */}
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
                                            <h3 className="text-xl font-bold leading-tight tracking-tight text-[#11253C]">
                                                {booking.room?.kode ?? '-'}
                                            </h3>
                                            <p className="mt-0.5 text-sm font-medium text-slate-800">
                                                {booking.room?.nama ?? '-'}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {[
                                                    booking.room?.lokasi,
                                                    booking.room?.tipe ? roomTypeLabel(booking.room.tipe) : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        </div>
                                    </div>

                                    {actionError && (
                                        <div
                                            role="alert"
                                            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                                        >
                                            <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                                            <span>{actionError}</span>
                                        </div>
                                    )}

                                    {/* Highlight Alasan Penolakan / Pembatalan bila ada */}
                                    {booking.catatan_admin && isRejectedOrCancelled && (
                                        <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 px-4 py-3">
                                            <p className="text-xs font-semibold text-rose-800">
                                                {booking.status === 'ditolak'
                                                    ? 'Alasan Penolakan'
                                                    : 'Catatan Pembatalan'}
                                            </p>
                                            <p className="mt-1 text-xs leading-relaxed text-rose-900">
                                                {booking.catatan_admin}
                                            </p>
                                        </div>
                                    )}

                                    {/* Layout 2 Kolom Compact: Jadwal/Peserta & Dosen PJ/Persetujuan */}
                                    <div className="grid gap-4 border-y border-slate-100 py-4 sm:grid-cols-2">
                                        <div className="space-y-3">
                                            <div>
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                    <Calendar className="size-3.5 text-[#11253C]" />
                                                    Tanggal &amp; Waktu
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-[#11253C]">
                                                    {formatLongDate(booking.tanggal)}
                                                </p>
                                                <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                                                    {shortTime(booking.jam_mulai)} – {shortTime(booking.jam_selesai)} WIB
                                                </p>
                                            </div>

                                            <div>
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                    <Users className="size-3.5 text-[#11253C]" />
                                                    Jumlah Peserta
                                                </p>
                                                <p className="mt-1 text-sm font-semibold tabular-nums text-[#11253C]">
                                                    {booking.jumlah_peserta} orang
                                                    {capacity > 0 && (
                                                        <span className="font-normal text-slate-400">
                                                            {' '}
                                                            / kapasitas {capacity}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                    Dosen Penanggung Jawab
                                                </p>
                                                {booking.dosen_pj ? (
                                                    <>
                                                        <p className="mt-1 text-sm font-semibold text-[#11253C]">
                                                            {booking.dosen_pj.name}
                                                        </p>
                                                        <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                                                            NIP {booking.dosen_pj.nrp_nip}
                                                        </p>
                                                    </>
                                                ) : (
                                                    <p className="mt-1 text-xs text-slate-400">Tidak dicantumkan</p>
                                                )}
                                            </div>

                                            {booking.catatan_admin && !isRejectedOrCancelled && (
                                                <div>
                                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                        Catatan Administrator
                                                    </p>
                                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                                        {booking.catatan_admin}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Keperluan */}
                                    <div>
                                        <p className="mb-1.5 text-xs font-semibold text-[#11253C]">Keperluan</p>
                                        <div className="rounded-xl bg-[#F3F5F9] px-3.5 py-2.5 text-sm leading-relaxed text-slate-700">
                                            {booking.keperluan}
                                        </div>
                                    </div>

                                    {/* Riwayat Perubahan Status */}
                                    <div>
                                        <p className="mb-2.5 text-xs font-semibold text-[#11253C]">Riwayat Status</p>
                                        <ol className="space-y-2.5 pl-1">
                                            {timeline.map((step, idx) => {
                                                const isLast = idx === timeline.length - 1;
                                                return (
                                                    <li key={step.id} className="relative flex gap-3 pb-0.5">
                                                        {!isLast && (
                                                            <span
                                                                aria-hidden="true"
                                                                className="absolute top-3.5 left-[4px] h-[calc(100%+4px)] w-px bg-slate-200"
                                                            />
                                                        )}
                                                        <span
                                                            className={`relative mt-1.5 size-2 shrink-0 rounded-full ${
                                                                step.active ? 'bg-[#11253C]' : 'bg-slate-300'
                                                            }`}
                                                        />
                                                        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                                            <p className="text-xs font-medium text-slate-700">{step.label}</p>
                                                            {step.time && (
                                                                <span className="text-[11px] tabular-nums text-slate-400">
                                                                    {step.time}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    </div>
                                </div>
                            </div>

                            {/* Sticky Footer */}
                            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
                                {booking.can_cancel && (
                                    <button
                                        type="button"
                                        disabled={cancelling}
                                        onClick={() => onCancelBooking(booking)}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                                    >
                                        <Ban className="size-3.5" />
                                        {cancelling ? 'Membatalkan...' : 'Batalkan'}
                                    </button>
                                )}

                                {booking.can_edit && (
                                    <Link
                                        href={route('user.bookings.edit', booking.id)}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#11253C]/30 bg-white px-3.5 text-xs font-semibold text-[#11253C] transition hover:border-[#11253C] hover:bg-slate-50"
                                    >
                                        <Pencil className="size-3.5" />
                                        Edit
                                    </Link>
                                )}

                                <button
                                    type="button"
                                    onClick={() => onOpenChange(false)}
                                    className="inline-flex h-9 min-w-[88px] items-center justify-center rounded-lg bg-[#11253C] px-4 text-xs font-semibold text-white transition hover:bg-[#1a3554]"
                                >
                                    Tutup
                                </button>
                            </footer>
                        </>
                    )}
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
