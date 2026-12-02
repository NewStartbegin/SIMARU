import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import UserLayout from '@/layouts/UserLayout';
import { roomTypeLabel } from '@/lib/simaru';
import { SharedData } from '@/types';

interface EditableBooking {
    id: number;
    room_id: number;
    dosen_pj_id: number | null;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
    jumlah_peserta: number;
    status: string;
}

interface RoomOption {
    id: number;
    kode: string;
    nama: string;
    tipe: string;
    lokasi: string;
    kapasitas: number;
    status: string;
}

interface DosenOption {
    id: number;
    name: string;
    nrp_nip: string;
}

export default function UserBookingsEdit({
    booking,
    rooms,
    dosens,
    minDate,
}: {
    booking: EditableBooking;
    rooms: RoomOption[];
    dosens: DosenOption[];
    minDate: string;
}) {
    const { auth } = usePage<SharedData>().props;
    const requiresDosenPj = Boolean(auth.user.requires_dosen_pj);

    const form = useForm({
        room_id: String(booking.room_id),
        dosen_pj_id: booking.dosen_pj_id ? String(booking.dosen_pj_id) : '',
        tanggal: booking.tanggal,
        jam_mulai: booking.jam_mulai,
        jam_selesai: booking.jam_selesai,
        keperluan: booking.keperluan,
        jumlah_peserta: booking.jumlah_peserta,
    });

    const selectedRoom = rooms.find((r) => String(r.id) === String(form.data.room_id));

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        form.put(route('user.bookings.update', booking.id));
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <UserLayout title={`Edit Pengajuan #${booking.id}`}>
            <Head title={`Edit Peminjaman #${booking.id}`} />

            <div className="mx-auto max-w-3xl">
                <Link
                    href={route('user.bookings.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke riwayat peminjaman
                </Link>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">PERBARUI PENGAJUAN MENUNGGU</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Edit Pengajuan Peminjaman #{booking.id}</h2>
                        <p className="mt-1.5 text-sm text-slate-500">
                            Pengajuan hanya dapat diubah selama masih berstatus <strong>Menunggu</strong> persetujuan Admin.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label htmlFor="room_id" className={labelClass}>
                                Ruangan <span className="text-rose-500">*</span>
                            </label>
                            <select
                                id="room_id"
                                value={form.data.room_id}
                                onChange={(e) => form.setData('room_id', e.target.value)}
                                className={fieldClass}
                            >
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.kode} — {r.nama} ({roomTypeLabel(r.tipe)}, Maks. {r.kapasitas} org)
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.room_id} />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-3">
                            <div>
                                <label htmlFor="tanggal" className={labelClass}>
                                    Tanggal Pakai <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="tanggal"
                                    type="date"
                                    min={minDate}
                                    value={form.data.tanggal}
                                    onChange={(e) => form.setData('tanggal', e.target.value)}
                                    className={fieldClass}
                                />
                                <InputError message={form.errors.tanggal} />
                            </div>
                            <div>
                                <label htmlFor="jam_mulai" className={labelClass}>
                                    Jam Mulai <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="jam_mulai"
                                    type="time"
                                    value={form.data.jam_mulai}
                                    onChange={(e) => form.setData('jam_mulai', e.target.value)}
                                    className={fieldClass}
                                />
                                <InputError message={form.errors.jam_mulai} />
                            </div>
                            <div>
                                <label htmlFor="jam_selesai" className={labelClass}>
                                    Jam Selesai <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="jam_selesai"
                                    type="time"
                                    value={form.data.jam_selesai}
                                    onChange={(e) => form.setData('jam_selesai', e.target.value)}
                                    className={fieldClass}
                                />
                                <InputError message={form.errors.jam_selesai} />
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="jumlah_peserta" className={labelClass}>
                                    Jumlah Peserta <span className="text-rose-500">*</span>
                                    {selectedRoom && (
                                        <span className="ml-1 text-xs font-normal text-slate-400">
                                            (Maks. {selectedRoom.kapasitas})
                                        </span>
                                    )}
                                </label>
                                <input
                                    id="jumlah_peserta"
                                    type="number"
                                    min={1}
                                    max={selectedRoom?.kapasitas ?? 1000}
                                    value={form.data.jumlah_peserta}
                                    onChange={(e) => form.setData('jumlah_peserta', Number(e.target.value))}
                                    className={fieldClass}
                                />
                                <InputError message={form.errors.jumlah_peserta} />
                            </div>
                            <div>
                                <label htmlFor="dosen_pj_id" className={labelClass}>
                                    Dosen Penanggung Jawab{' '}
                                    {requiresDosenPj ? <span className="text-rose-500">*</span> : '(Opsional)'}
                                </label>
                                <select
                                    id="dosen_pj_id"
                                    value={form.data.dosen_pj_id}
                                    onChange={(e) => form.setData('dosen_pj_id', e.target.value)}
                                    className={fieldClass}
                                >
                                    <option value="">— Pilih Dosen Penanggung Jawab —</option>
                                    {dosens.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.name} ({d.nrp_nip})
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.dosen_pj_id} />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="keperluan" className={labelClass}>
                                Keperluan <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                                id="keperluan"
                                rows={3}
                                value={form.data.keperluan}
                                onChange={(e) => form.setData('keperluan', e.target.value)}
                                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm shadow-sm outline-none focus:border-cyan-600"
                            />
                            <InputError message={form.errors.keperluan} />
                        </div>

                        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                            <Link
                                href={route('user.bookings.index')}
                                className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                            >
                                <Save className="size-4" />
                                {form.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </UserLayout>
    );
}
