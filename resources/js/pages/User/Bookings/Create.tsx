import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Info, Send } from 'lucide-react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import UserLayout from '@/layouts/UserLayout';
import { roomTypeLabel } from '@/lib/simaru';
import { SharedData } from '@/types';

interface RoomOption {
    id: number;
    kode: string;
    nama: string;
    tipe: string;
    lokasi: string;
    kapasitas: number;
    fasilitas: string[] | null;
}

interface DosenOption {
    id: number;
    name: string;
    nrp_nip: string;
}

interface Props {
    rooms: RoomOption[];
    dosens: DosenOption[];
    prefill: { room_id: string; tanggal: string; jam_mulai: string; jam_selesai: string };
    minDate: string;
}

export default function UserBookingsCreate({ rooms, dosens, prefill, minDate }: Props) {
    const { auth, simaruPolicy } = usePage<SharedData>().props;
    const requiresDosenPj = Boolean(auth.user.requires_dosen_pj);

    const form = useForm({
        room_id: prefill.room_id || (rooms[0] ? String(rooms[0].id) : ''),
        dosen_pj_id: '',
        tanggal: prefill.tanggal || minDate,
        jam_mulai: prefill.jam_mulai || '09:00',
        jam_selesai: prefill.jam_selesai || '11:00',
        keperluan: '',
        jumlah_peserta: 10,
    });

    const selectedRoom = rooms.find((r) => String(r.id) === String(form.data.room_id));

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        form.post(route('user.bookings.store'));
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <UserLayout title="Ajukan Peminjaman">
            <Head title="Form Pengajuan Peminjaman" />

            <div className="mx-auto max-w-3xl">
                <Link
                    href={route('user.rooms.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke daftar ruangan
                </Link>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">FORMULIR PEMINJAMAN RUANGAN</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Ajukan Peminjaman Ruangan</h2>
                        <p className="mt-1.5 text-sm text-slate-500">
                            Sistem akan memvalidasi bentrok jadwal, kapasitas ruangan, dan kebijakan peminjaman secara otomatis.
                        </p>
                    </div>

                    <div className="mb-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-5 text-blue-950">
                        <Info className="mt-0.5 size-4 shrink-0 text-blue-700" />
                        <ul className="list-disc space-y-1 pl-4">
                            <li>
                                Pengajuan minimal <strong>H-{simaruPolicy.min_lead_days}</strong> (paling cepat tanggal{' '}
                                <strong>{minDate}</strong>).
                            </li>
                            <li>
                                Jam operasional: <strong>{simaruPolicy.operating_start} – {simaruPolicy.operating_end}</strong>, durasi maksimal{' '}
                                <strong>{simaruPolicy.max_duration_hours} jam</strong> per pengajuan.
                            </li>
                            {requiresDosenPj && (
                                <li>
                                    Sebagai <strong>Mahasiswa / Organisasi</strong>, Anda wajib mencantumkan <strong>Dosen Penanggung Jawab</strong>.
                                </li>
                            )}
                        </ul>
                    </div>

                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label htmlFor="room_id" className={labelClass}>
                                Pilih Ruangan <span className="text-rose-500">*</span>
                            </label>
                            <select
                                id="room_id"
                                value={form.data.room_id}
                                onChange={(e) => form.setData('room_id', e.target.value)}
                                className={fieldClass}
                            >
                                <option value="">— Pilih Ruangan —</option>
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.kode} — {r.nama} ({roomTypeLabel(r.tipe)}, Maks. {r.kapasitas} orang)
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.room_id} />

                            {selectedRoom && (
                                <div className="mt-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                                    <span className="font-semibold text-slate-800">{selectedRoom.lokasi}</span> · Kapasitas maksimal{' '}
                                    <strong>{selectedRoom.kapasitas} orang</strong>
                                    {selectedRoom.fasilitas && selectedRoom.fasilitas.length > 0 && (
                                        <span> · Fasilitas: {selectedRoom.fasilitas.join(', ')}</span>
                                    )}
                                </div>
                            )}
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
                                    {requiresDosenPj ? (
                                        <span className="text-rose-500">*</span>
                                    ) : (
                                        <span className="text-xs font-normal text-slate-400">(Opsional)</span>
                                    )}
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
                                Keperluan / Nama Kegiatan <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                                id="keperluan"
                                rows={3}
                                value={form.data.keperluan}
                                onChange={(e) => form.setData('keperluan', e.target.value)}
                                placeholder="Jelaskan kegiatan yang akan dilaksanakan di ruangan..."
                                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15"
                            />
                            <InputError message={form.errors.keperluan} />
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                            <Link
                                href={route('user.bookings.index')}
                                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                            >
                                <Send className="size-4" />
                                {form.processing ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Peminjaman'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </UserLayout>
    );
}
