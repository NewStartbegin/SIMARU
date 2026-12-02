import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import AdminLayout from '@/layouts/AdminLayout';
import { kategoriLabel } from '@/lib/simaru';
import { SharedData } from '@/types';

interface Props {
    rooms: { id: number; kode: string; nama: string; tipe: string; kapasitas: number; lokasi: string }[];
    users: { id: number; name: string; nrp_nip: string; role: string; kategori: string | null }[];
    dosens: { id: number; name: string; nrp_nip: string }[];
}

export default function AdminBookingsCreate({ rooms, users, dosens }: Props) {
    const { auth } = usePage<SharedData>().props;
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm({
        user_id: String(auth.user.id),
        room_id: rooms[0] ? String(rooms[0].id) : '',
        dosen_pj_id: '',
        tanggal: today,
        jam_mulai: '08:00',
        jam_selesai: '10:00',
        keperluan: '',
        jumlah_peserta: 30,
        catatan_admin: '',
    });

    const selectedRoom = rooms.find((r) => String(r.id) === String(form.data.room_id));

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        form.post(route('admin.bookings.store'));
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <AdminLayout title="Buat Jadwal / Peminjaman">
            <Head title="Buat Jadwal Ruangan" />
            <div className="mx-auto max-w-3xl">
                <Link
                    href={route('admin.bookings.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke daftar peminjaman
                </Link>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">JADWAL LANGSUNG DISETUJUI</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Buat Peminjaman / Blok Jadwal Kuliah</h2>
                        <p className="mt-1.5 text-sm text-slate-500">
                            Peminjaman yang dibuat Admin langsung berstatus <strong>Disetujui</strong> (validasi bentrok & kapasitas tetap aktif). Pilih akun <em>Jadwal Kuliah Prodi Informatika</em> untuk mengunci ruangan pada jam kuliah.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="user_id" className={labelClass}>
                                    Atas Nama Peminjam / Jadwal <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    id="user_id"
                                    value={form.data.user_id}
                                    onChange={(e) => form.setData('user_id', e.target.value)}
                                    className={fieldClass}
                                >
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name} ({u.nrp_nip} · {kategoriLabel(u.kategori)})
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.user_id} />
                            </div>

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
                                            {r.kode} — {r.nama} (Kapasitas {r.kapasitas})
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.room_id} />
                            </div>

                            <div>
                                <label htmlFor="tanggal" className={labelClass}>
                                    Tanggal <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="tanggal"
                                    type="date"
                                    value={form.data.tanggal}
                                    onChange={(e) => form.setData('tanggal', e.target.value)}
                                    className={fieldClass}
                                />
                                <InputError message={form.errors.tanggal} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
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
                                    Dosen Pengampu / PJ (Opsional)
                                </label>
                                <select
                                    id="dosen_pj_id"
                                    value={form.data.dosen_pj_id}
                                    onChange={(e) => form.setData('dosen_pj_id', e.target.value)}
                                    className={fieldClass}
                                >
                                    <option value="">— Tanpa Dosen PJ —</option>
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
                                Keperluan / Mata Kuliah <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                                id="keperluan"
                                rows={3}
                                value={form.data.keperluan}
                                onChange={(e) => form.setData('keperluan', e.target.value)}
                                placeholder="Contoh: Jadwal Kuliah Struktur Data (Kelas B) atau Rapat Prodi"
                                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm outline-none focus:border-cyan-600"
                            />
                            <InputError message={form.errors.keperluan} />
                        </div>

                        <div>
                            <label htmlFor="catatan_admin" className={labelClass}>
                                Catatan Admin (Opsional)
                            </label>
                            <input
                                id="catatan_admin"
                                value={form.data.catatan_admin}
                                onChange={(e) => form.setData('catatan_admin', e.target.value)}
                                placeholder="Contoh: Blok jadwal kuliah rutin semester ganjil"
                                className={fieldClass}
                            />
                            <InputError message={form.errors.catatan_admin} />
                        </div>

                        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                            <Link
                                href={route('admin.bookings.index')}
                                className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                            >
                                <CalendarPlus className="size-4" />
                                {form.processing ? 'Menyimpan...' : 'Simpan & Setujui Langsung'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </AdminLayout>
    );
}
