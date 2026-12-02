import { Head, Link, router } from '@inertiajs/react';
import { Ban, Pencil, Plus, Search, ShieldAlert } from 'lucide-react';
import { FormEvent, useState } from 'react';
import UserLayout from '@/layouts/UserLayout';
import { bookingStatusMeta, formatDate, shortTime } from '@/lib/simaru';
import { Booking, Paginated } from '@/types';

interface Props {
    bookings: Paginated<Booking>;
    filters: { status: string; search: string };
}

export default function UserBookingsIndex({ bookings, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [actionError, setActionError] = useState('');

    const applyFilter = (overrides?: Partial<typeof filters>) => {
        const next = {
            search: overrides?.search ?? search,
            status: overrides?.status ?? status,
        };
        router.get(
            route('user.bookings.index'),
            {
                search: next.search || undefined,
                status: next.status || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        applyFilter();
    };

    const cancelBooking = (b: Booking) => {
        if (!window.confirm(`Batalkan pengajuan peminjaman ${b.room?.kode} pada ${formatDate(b.tanggal)}?`)) return;
        setActionError('');
        router.post(
            route('user.bookings.cancel', b.id),
            {},
            {
                preserveScroll: true,
                onError: (errors) => setActionError(errors.booking ?? 'Peminjaman tidak dapat dibatalkan.'),
            }
        );
    };

    return (
        <UserLayout title="Riwayat Peminjaman">
            <Head title="Riwayat Peminjaman Saya" />

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-cyan-700">RIWAYAT & STATUS</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Riwayat Peminjaman Saya</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Pantau status persetujuan, edit pengajuan yang masih Menunggu, atau batalkan sebelum waktu berlangsung.
                    </p>
                </div>
                <Link
                    href={route('user.bookings.create')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white hover:bg-[#183858]"
                >
                    <Plus className="size-4" />
                    Ajukan Peminjaman
                </Link>
            </div>

            {actionError && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    {actionError}
                </div>
            )}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <form onSubmit={submit} className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-12">
                    <div className="relative md:col-span-6">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari keperluan atau ruangan..."
                            className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-cyan-600"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilter({ status: e.target.value });
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm md:col-span-4"
                    >
                        <option value="">Semua Status</option>
                        <option value="menunggu">Menunggu</option>
                        <option value="disetujui">Disetujui</option>
                        <option value="ditolak">Ditolak</option>
                        <option value="dibatalkan">Dibatalkan</option>
                        <option value="selesai">Selesai</option>
                        <option value="kedaluwarsa">Kedaluwarsa</option>
                    </select>
                    <button
                        type="submit"
                        className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 md:col-span-2"
                    >
                        Cari
                    </button>
                </form>

                <div className="divide-y divide-slate-100">
                    {bookings.data.map((b) => {
                        const badge = bookingStatusMeta(b.status);
                        return (
                            <div key={b.id} className="p-5 sm:px-6">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
                                                {badge.label}
                                            </span>
                                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                                                {b.room?.kode}
                                            </span>
                                            <span className="font-semibold text-slate-900">{b.room?.nama}</span>
                                        </div>

                                        <p className="text-sm text-slate-700">
                                            <strong>{formatDate(b.tanggal)}</strong> · {shortTime(b.jam_mulai)} – {shortTime(b.jam_selesai)} WIB ·{' '}
                                            {b.jumlah_peserta} peserta
                                        </p>

                                        <p className="text-sm text-slate-600">{b.keperluan}</p>

                                        {b.dosen_pj && (
                                            <p className="text-xs text-cyan-800">
                                                Dosen Penanggung Jawab: <strong>{b.dosen_pj.name}</strong>
                                            </p>
                                        )}

                                        {b.catatan_admin && (
                                            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                                                <span className="font-semibold text-slate-900">Catatan Admin:</span> {b.catatan_admin}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        {b.can_edit && (
                                            <Link
                                                href={route('user.bookings.edit', b.id)}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </Link>
                                        )}
                                        {b.can_cancel && (
                                            <button
                                                type="button"
                                                onClick={() => cancelBooking(b)}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                            >
                                                <Ban className="size-3.5" />
                                                Batalkan
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {bookings.data.length === 0 && (
                        <div className="p-14 text-center text-sm text-slate-500">
                            Belum ada riwayat peminjaman yang sesuai.
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-slate-500">
                        Menampilkan {bookings.from ?? 0}–{bookings.to ?? 0} dari {bookings.total} peminjaman
                    </p>
                    <div className="flex flex-wrap gap-1">
                        {bookings.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url ?? '#'}
                                preserveScroll
                                className={`min-w-9 rounded-lg px-3 py-2 text-center text-xs font-medium ${
                                    link.active
                                        ? 'bg-[#10253f] text-white'
                                        : link.url
                                          ? 'text-slate-600 hover:bg-slate-100'
                                          : 'pointer-events-none text-slate-300'
                                }`}
                            >
                                {link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </UserLayout>
    );
}
