import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Ban,
    Calendar,
    CheckCircle2,
    Clock,
    DoorOpen,
    UserCheck,
    Users,
    XCircle,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import InputError from '@/components/input-error';
import AdminLayout from '@/layouts/AdminLayout';
import { bookingStatusMeta, formatDate, formatDateTime, kategoriLabel, roomTypeLabel, shortTime } from '@/lib/simaru';
import { Booking } from '@/types';

interface Props {
    booking: Booking;
    conflicts: Booking[];
}

export default function AdminBookingsShow({ booking, conflicts }: Props) {
    const [actionMode, setActionMode] = useState<'approve' | 'reject' | 'cancel' | null>(null);
    const form = useForm({ catatan_admin: booking.catatan_admin ?? '' });
    const bookingError = (form.errors as Record<string, string | undefined>).booking;
    const badge = bookingStatusMeta(booking.status);

    const submitAction = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (actionMode === 'approve') {
            form.post(route('admin.bookings.approve', booking.id), {
                onSuccess: () => setActionMode(null),
            });
        } else if (actionMode === 'reject') {
            form.post(route('admin.bookings.reject', booking.id), {
                onSuccess: () => setActionMode(null),
            });
        } else if (actionMode === 'cancel') {
            form.post(route('admin.bookings.cancel', booking.id), {
                onSuccess: () => setActionMode(null),
            });
        }
    };

    return (
        <AdminLayout title={`Detail Peminjaman #${booking.id}`}>
            <Head title={`Peminjaman #${booking.id}`} />

            <div className="mx-auto max-w-4xl">
                <Link
                    href={route('admin.bookings.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke daftar peminjaman
                </Link>

                {conflicts.length > 0 && booking.status === 'menunggu' && (
                    <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-rose-600" />
                            <div>
                                <p className="font-semibold">Terdeteksi Bentrok Jadwal!</p>
                                <p className="mt-1 text-xs leading-5 text-rose-800">
                                    Pengajuan ini bentrok dengan peminjaman yang sudah <strong>Disetujui</strong> di ruangan yang sama. Sistem akan menolak persetujuan sampai bentrok diselesaikan.
                                </p>
                                <ul className="mt-2 list-disc pl-5 text-xs">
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

                {bookingError && (
                    <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        {bookingError}
                    </div>
                )}

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-start">
                        <div>
                            <div className="flex items-center gap-2.5">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>
                                    {badge.label}
                                </span>
                                <span className="text-xs text-slate-400">Diajukan {formatDateTime(booking.created_at)}</span>
                            </div>
                            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                                {booking.room?.kode} — {booking.room?.nama}
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {roomTypeLabel(booking.room?.tipe ?? '')} · {booking.room?.lokasi} · Kapasitas {booking.room?.kapasitas} orang
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {booking.status === 'menunggu' && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            form.clearErrors();
                                            setActionMode('approve');
                                        }}
                                        disabled={conflicts.length > 0}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <CheckCircle2 className="size-4" />
                                        Setujui
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            form.clearErrors();
                                            setActionMode('reject');
                                        }}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                                    >
                                        <XCircle className="size-4" />
                                        Tolak
                                    </button>
                                </>
                            )}
                            {(booking.status === 'menunggu' || booking.status === 'disetujui') && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        form.clearErrors();
                                        setActionMode('cancel');
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <Ban className="size-4" />
                                    Batalkan
                                </button>
                            )}
                        </div>
                    </div>

                    {actionMode && (
                        <form onSubmit={submitAction} className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <h3 className="text-sm font-semibold text-slate-900">
                                {actionMode === 'approve' && 'Konfirmasi Persetujuan Peminjaman'}
                                {actionMode === 'reject' && 'Tolak Pengajuan Peminjaman'}
                                {actionMode === 'cancel' && 'Batalkan Peminjaman'}
                            </h3>
                            <div className="mt-3">
                                <label htmlFor="catatan_admin" className="mb-1.5 block text-xs font-medium text-slate-700">
                                    Catatan Admin {actionMode === 'reject' ? '(Wajib diisi)' : '(Opsional)'}
                                </label>
                                <textarea
                                    id="catatan_admin"
                                    rows={3}
                                    value={form.data.catatan_admin}
                                    onChange={(e) => form.setData('catatan_admin', e.target.value)}
                                    placeholder={
                                        actionMode === 'reject'
                                            ? 'Tuliskan alasan penolakan secara jelas untuk peminjam...'
                                            : 'Tambahkan catatan atau arahan penggunaan ruangan...'
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-cyan-600"
                                />
                                <InputError message={form.errors.catatan_admin} />
                            </div>
                            <div className="mt-4 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActionMode(null)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className={`rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                                        actionMode === 'approve'
                                            ? 'bg-emerald-600 hover:bg-emerald-700'
                                            : actionMode === 'reject'
                                              ? 'bg-rose-600 hover:bg-rose-700'
                                              : 'bg-slate-800 hover:bg-slate-900'
                                    }`}
                                >
                                    {form.processing ? 'Memproses...' : 'Konfirmasi'}
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <Calendar className="size-4 text-cyan-700" />
                                TANGGAL & WAKTU PAKAI
                            </p>
                            <p className="mt-2 font-semibold text-slate-900">{formatDate(booking.tanggal)}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600">
                                <Clock className="size-3.5" />
                                {shortTime(booking.jam_mulai)} – {shortTime(booking.jam_selesai)} WIB
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <DoorOpen className="size-4 text-cyan-700" />
                                JUMLAH PESERTA
                            </p>
                            <p className="mt-2 text-lg font-semibold text-slate-900">
                                {booking.jumlah_peserta}{' '}
                                <span className="text-sm font-normal text-slate-500">
                                    / {booking.room?.kapasitas} kapasitas
                                </span>
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <Users className="size-4 text-cyan-700" />
                                PEMINJAM
                            </p>
                            <p className="mt-2 font-semibold text-slate-900">{booking.user?.name}</p>
                            <p className="text-xs text-slate-600">
                                {booking.user?.nrp_nip} · {kategoriLabel(booking.user?.kategori)}
                            </p>
                            {booking.user?.no_hp && <p className="mt-1 text-xs text-slate-500">HP: {booking.user.no_hp}</p>}
                        </div>

                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <UserCheck className="size-4 text-cyan-700" />
                                DOSEN PENANGGUNG JAWAB
                            </p>
                            {booking.dosen_pj ? (
                                <>
                                    <p className="mt-2 font-semibold text-slate-900">{booking.dosen_pj.name}</p>
                                    <p className="text-xs text-slate-600">NIP: {booking.dosen_pj.nrp_nip}</p>
                                </>
                            ) : (
                                <p className="mt-2 text-sm text-slate-500">Tidak memerlukan Dosen PJ</p>
                            )}
                        </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                        <p className="text-xs font-semibold text-slate-500">KEPERLUAN / AGENDA KEGIATAN</p>
                        <p className="mt-1.5 text-sm leading-6 text-slate-800">{booking.keperluan}</p>
                    </div>

                    {(booking.catatan_admin || booking.approver) && (
                        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-950">
                            <p className="text-xs font-semibold text-blue-800">CATATAN & RIWAYAT PROSES ADMIN</p>
                            <p className="mt-1">{booking.catatan_admin || '—'}</p>
                            {booking.approver && (
                                <p className="mt-1.5 text-xs text-blue-700">
                                    Diproses oleh {booking.approver.name} pada {formatDateTime(booking.approved_at)}
                                </p>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
