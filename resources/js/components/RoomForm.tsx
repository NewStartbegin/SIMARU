import { Link, useForm } from '@inertiajs/react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import InputError from '@/components/input-error';
import { Room, RoomStatus, RoomTipe } from '@/types';

const SUGGESTED_FACILITIES = [
    'Proyektor',
    'AC',
    'Papan Tulis',
    'Wi-Fi',
    'Sound System',
    'Smart TV',
    'PC Workstation',
    'Jaringan LAN',
    'Kamera Video Conference',
    'Mikrofon',
];

const getRoomLocationParts = (location: string) => {
    const floorMatch = /(?:lantai|lt\.?)\s*([1-4])\b/i.exec(location);

    if (!floorMatch || floorMatch.index === undefined) {
        return { building: location, floor: '', detail: '' };
    }

    return {
        building: location.slice(0, floorMatch.index).trim(),
        floor: floorMatch[1],
        detail: location.slice(floorMatch.index + floorMatch[0].length).trim(),
    };
};

interface Props {
    mode: 'create' | 'edit';
    room?: Room;
    onCancel?: () => void;
    onSaved?: () => void;
}

export default function RoomForm({ mode, room, onCancel, onSaved }: Props) {
    const [facilityInput, setFacilityInput] = useState('');
    const [previewUrl, setPreviewUrl] = useState<string | null>(room?.foto_url ?? null);
    const initialLocation = getRoomLocationParts(room?.lokasi ?? '');
    const [locationBuilding, setLocationBuilding] = useState(initialLocation.building);
    const [locationFloor, setLocationFloor] = useState(initialLocation.floor);
    const [locationDetail, setLocationDetail] = useState(initialLocation.detail);

    const form = useForm<{
        kode: string;
        nama: string;
        tipe: RoomTipe;
        lokasi: string;
        kapasitas: number | string;
        fasilitas: string[];
        foto: File | null;
        remove_foto: boolean;
        status: RoomStatus;
        deskripsi: string;
        _method?: string;
    }>({
        kode: room?.kode ?? '',
        nama: room?.nama ?? '',
        tipe: room?.tipe ?? 'kelas',
        lokasi: room?.lokasi ?? '',
        kapasitas: room?.kapasitas ?? 30,
        fasilitas: room?.fasilitas ?? [],
        foto: null,
        remove_foto: false,
        status: room?.status ?? 'tersedia',
        deskripsi: room?.deskripsi ?? '',
    });

    const addFacility = (label: string) => {
        const clean = label.trim();
        if (!clean || form.data.fasilitas.includes(clean)) return;
        form.setData('fasilitas', [...form.data.fasilitas, clean]);
        setFacilityInput('');
    };

    const removeFacility = (label: string) => {
        form.setData(
            'fasilitas',
            form.data.fasilitas.filter((item) => item !== label)
        );
    };

    const updateLocation = (building: string, floor: string, detail: string) => {
        form.setData('lokasi', [building.trim(), floor ? `Lantai ${floor}` : '', detail.trim()].filter(Boolean).join(' '));
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        form.setData('foto', file);
        form.setData('remove_foto', false);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleRemovePhoto = () => {
        form.setData('foto', null);
        form.setData('remove_foto', true);
        setPreviewUrl(null);
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mode === 'create') {
            form.post(route('admin.rooms.store'), { forceFormData: true, onSuccess: onSaved });
        } else if (room) {
            form.post(route('admin.rooms.update', room.id), { forceFormData: true, onSuccess: onSaved });
        }
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <label htmlFor="kode" className={labelClass}>
                        Kode Ruangan <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id="kode"
                        value={form.data.kode}
                        onChange={(e) => form.setData('kode', e.target.value.toUpperCase())}
                        className={fieldClass}
                        placeholder="Contoh: IF-101 atau LAB-RPL"
                        autoFocus
                    />
                    <InputError message={form.errors.kode} />
                </div>

                <div>
                    <label htmlFor="nama" className={labelClass}>
                        Nama Ruangan{' '}
                        {mode === 'create' ? (
                            <span className="text-rose-500">*</span>
                        ) : (
                            <span className="text-xs font-normal text-slate-400">(Opsional)</span>
                        )}
                    </label>
                    <input
                        id="nama"
                        value={form.data.nama}
                        onChange={(e) => form.setData('nama', e.target.value)}
                        className={fieldClass}
                        placeholder="Contoh: Laboratorium Rekayasa Perangkat Lunak"
                    />
                    <InputError message={form.errors.nama} />
                </div>

                <div>
                    <label htmlFor="tipe" className={labelClass}>
                        Tipe Ruangan <span className="text-rose-500">*</span>
                    </label>
                    <select
                        id="tipe"
                        value={form.data.tipe}
                        onChange={(e) => form.setData('tipe', e.target.value as RoomTipe)}
                        className={fieldClass}
                    >
                        <option value="kelas">Ruang Kelas</option>
                        <option value="lab">Laboratorium</option>
                        <option value="ruang_rapat">Ruang Rapat</option>
                    </select>
                    <InputError message={form.errors.tipe} />
                </div>

                <div>
                    <label htmlFor="kapasitas" className={labelClass}>
                        Kapasitas (Orang){' '}
                        {mode === 'create' ? (
                            <span className="text-rose-500">*</span>
                        ) : (
                            <span className="text-xs font-normal text-slate-400">(Opsional)</span>
                        )}
                    </label>
                    <input
                        id="kapasitas"
                        type="number"
                        min={1}
                        max={1000}
                        value={form.data.kapasitas}
                        onChange={(e) => form.setData('kapasitas', e.target.value)}
                        className={fieldClass}
                    />
                    <InputError message={form.errors.kapasitas} />
                </div>

                {mode === 'edit' ? (
                    <div className="sm:col-span-2">
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                                <label htmlFor="location-building" className={labelClass}>
                                    Lokasi / Gedung <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="location-building"
                                    value={locationBuilding}
                                    onChange={(e) => {
                                        setLocationBuilding(e.target.value);
                                        updateLocation(e.target.value, locationFloor, locationDetail);
                                    }}
                                    className={fieldClass}
                                    placeholder="Contoh: Gedung Informatika"
                                />
                            </div>
                            <div>
                                <label htmlFor="lokasi" className={labelClass}>
                                    Lantai <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    id="lokasi"
                                    value={locationFloor}
                                    required
                                    onChange={(e) => {
                                        setLocationFloor(e.target.value);
                                        updateLocation(locationBuilding, e.target.value, locationDetail);
                                    }}
                                    className={fieldClass}
                                >
                                    <option value="">Pilih lantai</option>
                                    {[1, 2, 3, 4].map((floor) => (
                                        <option key={floor} value={String(floor)}>
                                            Lantai {floor}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="location-detail" className={labelClass}>
                                    Detail lokasi
                                </label>
                                <input
                                    id="location-detail"
                                    value={locationDetail}
                                    onChange={(e) => {
                                        setLocationDetail(e.target.value);
                                        updateLocation(locationBuilding, locationFloor, e.target.value);
                                    }}
                                    className={fieldClass}
                                    placeholder="Opsional, mis. Sayap Barat"
                                />
                            </div>
                        </div>
                        <InputError message={form.errors.lokasi} />
                    </div>
                ) : (
                    <div>
                        <label htmlFor="lokasi" className={labelClass}>
                            Lokasi / Lantai <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="lokasi"
                            value={form.data.lokasi}
                            onChange={(e) => form.setData('lokasi', e.target.value)}
                            className={fieldClass}
                            placeholder="Contoh: Gedung Informatika Lantai 2"
                        />
                        <InputError message={form.errors.lokasi} />
                    </div>
                )}

                <div>
                    <label htmlFor="status" className={labelClass}>
                        Status Operasional <span className="text-rose-500">*</span>
                    </label>
                    <select
                        id="status"
                        value={form.data.status}
                        onChange={(e) => form.setData('status', e.target.value as RoomStatus)}
                        className={fieldClass}
                    >
                        <option value="tersedia">Tersedia (Dapat Dipinjam)</option>
                        <option value="maintenance">Maintenance (Tidak Dapat Dipinjam)</option>
                    </select>
                    <InputError message={form.errors.status} />
                </div>
            </div>

            {mode === 'create' && (
                <div>
                    <label className={labelClass}>Fasilitas Ruangan</label>
                    <div className="flex gap-2">
                        <input
                            value={facilityInput}
                            onChange={(e) => setFacilityInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addFacility(facilityInput);
                                }
                            }}
                            placeholder="Ketik nama fasilitas lalu klik Tambah..."
                            className={fieldClass}
                        />
                        <button
                            type="button"
                            onClick={() => addFacility(facilityInput)}
                            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            <Plus className="size-4" />
                            Tambah
                        </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {SUGGESTED_FACILITIES.filter((f) => !form.data.fasilitas.includes(f)).map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => addFacility(item)}
                                className="rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:border-cyan-600 hover:text-cyan-800"
                            >
                                + {item}
                            </button>
                        ))}
                    </div>

                    {form.data.fasilitas.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {form.data.fasilitas.map((item) => (
                                <span
                                    key={item}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-medium text-cyan-900"
                                >
                                    {item}
                                    <button
                                        type="button"
                                        onClick={() => removeFacility(item)}
                                        className="rounded-full p-0.5 hover:bg-cyan-200/70"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div>
                <label htmlFor="deskripsi" className={labelClass}>
                    Deskripsi / Catatan Ruangan
                </label>
                <textarea
                    id="deskripsi"
                    rows={3}
                    value={form.data.deskripsi}
                    onChange={(e) => form.setData('deskripsi', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15"
                    placeholder="Keterangan tambahan mengenai ruangan atau aturan penggunaan..."
                />
                <InputError message={form.errors.deskripsi} />
            </div>

            <div>
                <label className={labelClass}>Foto Ruangan (Maks. 2 MB, JPG/PNG/WEBP)</label>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    {previewUrl ? (
                        <div className="relative h-32 w-52 overflow-hidden rounded-xl border border-slate-200">
                            <img src={previewUrl} alt="Preview ruangan" className="size-full object-cover" />
                            <button
                                type="button"
                                onClick={handleRemovePhoto}
                                className="absolute top-2 right-2 rounded-lg bg-rose-600 p-1.5 text-white shadow hover:bg-rose-700"
                                title="Hapus foto"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </div>
                    ) : (
                        <div className="grid h-32 w-52 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                            <ImagePlus className="size-7" />
                        </div>
                    )}
                    <div className="flex-1">
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleFileChange}
                            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-100 file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                        />
                        <InputError message={form.errors.foto} />
                    </div>
                </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                {onCancel ? (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Batal
                    </button>
                ) : (
                    <Link
                        href={route('admin.rooms.index')}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Batal
                    </Link>
                )}
                <button
                    type="submit"
                    disabled={form.processing}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                >
                    {form.processing ? 'Menyimpan...' : mode === 'create' ? 'Tambah Ruangan' : 'Simpan Perubahan'}
                </button>
            </div>
        </form>
    );
}
