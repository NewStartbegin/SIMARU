import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    ChevronDown,
    DoorOpen,
    Loader2,
    Search,
    Send,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import UserLayout from '@/layouts/UserLayout';
import { formatDate, roomTypeLabel } from '@/lib/simaru';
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

interface SelectItem {
    value: string;
    label: string;
    sublabel?: string;
    searchText: string;
}

interface SearchableSelectProps {
    id: string;
    value: string;
    onChange: (value: string) => void;
    options: SelectItem[];
    placeholder: string;
    searchPlaceholder: string;
    emptyText?: string;
    clearable?: boolean;
    hasError?: boolean;
}

function SearchableSelect({
    id,
    value,
    onChange,
    options,
    placeholder,
    searchPlaceholder,
    emptyText = 'Tidak ditemukan',
    clearable = false,
    hasError = false,
}: SearchableSelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const selected = useMemo(() => options.find((o) => o.value === value) ?? null, [options, value]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((o) => o.searchText.toLowerCase().includes(q));
    }, [options, query]);

    useEffect(() => {
        if (!open) return;
        window.requestAnimationFrame(() => searchInputRef.current?.focus());

        const onPointerDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setQuery('');
            }
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div ref={containerRef} className="relative">
            <button
                id={id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm transition outline-none ${
                    hasError
                        ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                        : open
                          ? 'border-cyan-600 ring-2 ring-cyan-600/15'
                          : 'border-slate-200 hover:border-slate-300 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15'
                }`}
            >
                <span className={`truncate ${selected ? 'text-slate-900' : 'text-slate-400'}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                    {clearable && selected && (
                        <span
                            role="button"
                            tabIndex={0}
                            aria-label="Hapus pilihan"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.stopPropagation();
                                    onChange('');
                                }
                            }}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="size-3.5" />
                        </span>
                    )}
                    <ChevronDown
                        className={`size-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                </span>
            </button>

            {open && (
                <div className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    <div className="border-b border-slate-100 p-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/60 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-cyan-600 focus:bg-white"
                            />
                        </div>
                    </div>

                    <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
                        {clearable && (
                            <li>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange('');
                                        setOpen(false);
                                        setQuery('');
                                    }}
                                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-slate-500 hover:bg-slate-50"
                                >
                                    <span>Tanpa pilihan</span>
                                    {value === '' && <Check className="size-3.5 text-cyan-700" />}
                                </button>
                            </li>
                        )}
                        {filtered.map((item) => {
                            const isSelected = item.value === value;
                            return (
                                <li key={item.value}>
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => {
                                            onChange(item.value);
                                            setOpen(false);
                                            setQuery('');
                                        }}
                                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition ${
                                            isSelected ? 'bg-slate-50 text-[#10253f]' : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-medium text-[#10253f]">{item.label}</p>
                                            {item.sublabel && (
                                                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                                    {item.sublabel}
                                                </p>
                                            )}
                                        </div>
                                        {isSelected && <Check className="size-3.5 shrink-0 text-cyan-700" />}
                                    </button>
                                </li>
                            );
                        })}
                        {filtered.length === 0 && (
                            <li className="px-3 py-4 text-center text-xs text-slate-400">{emptyText}</li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}

function parseTimeToMinutes(timeStr: string): number | null {
    if (!/^\d{2}:\d{2}/.test(timeStr)) return null;
    const [h, m] = timeStr.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
}

function formatDuration(minutes: number): string {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0 && mins > 0) return `${hrs} jam ${mins} menit`;
    if (hrs > 0) return `${hrs} jam`;
    return `${mins} menit`;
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

    const roomOptions: SelectItem[] = useMemo(
        () =>
            rooms.map((r) => ({
                value: String(r.id),
                label: `${r.kode} — ${r.nama}`,
                sublabel: `${roomTypeLabel(r.tipe)} · ${r.lokasi} · Maks. ${r.kapasitas} orang`,
                searchText: `${r.kode} ${r.nama} ${r.lokasi} ${roomTypeLabel(r.tipe)}`,
            })),
        [rooms]
    );

    const dosenOptions: SelectItem[] = useMemo(
        () =>
            dosens.map((d) => ({
                value: String(d.id),
                label: d.name,
                sublabel: `NIP ${d.nrp_nip}`,
                searchText: `${d.name} ${d.nrp_nip}`,
            })),
        [dosens]
    );

    const selectedRoom = useMemo(
        () => rooms.find((r) => String(r.id) === String(form.data.room_id)) ?? null,
        [rooms, form.data.room_id]
    );

    // Kalkulasi durasi otomatis & validasi inline non-blocking (backend tetap penentu akhir)
    const startMin = parseTimeToMinutes(form.data.jam_mulai);
    const endMin = parseTimeToMinutes(form.data.jam_selesai);
    const durationMinutes = startMin !== null && endMin !== null ? endMin - startMin : null;
    const maxDurationMinutes = simaruPolicy.max_duration_hours * 60;

    const opStartMin = parseTimeToMinutes(simaruPolicy.operating_start);
    const opEndMin = parseTimeToMinutes(simaruPolicy.operating_end);

    const isTimeReversed = durationMinutes !== null && durationMinutes <= 0;
    const isTooShort = durationMinutes !== null && durationMinutes > 0 && durationMinutes < simaruPolicy.min_duration_minutes;
    const isTooLong = durationMinutes !== null && durationMinutes > maxDurationMinutes;
    const isOutsideOperating =
        startMin !== null &&
        endMin !== null &&
        opStartMin !== null &&
        opEndMin !== null &&
        (startMin < opStartMin || endMin > opEndMin);
    const isBeforeMinDate = Boolean(form.data.tanggal && form.data.tanggal < minDate);

    const participants = Number(form.data.jumlah_peserta) || 0;
    const capacity = selectedRoom?.kapasitas ?? 0;
    const isOverCapacity = capacity > 0 && participants > capacity;
    const capacityPct = capacity > 0 ? Math.round((participants / capacity) * 100) : 0;
    const barWidthPct = Math.min(100, Math.max(0, capacityPct));

    const durationLabel =
        durationMinutes !== null && durationMinutes > 0 ? formatDuration(durationMinutes) : '—';

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) return;
        form.post(route('user.bookings.store'));
    };

    const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700';
    const inputClass =
        'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <UserLayout title="Ajukan Peminjaman">
            <Head title="Ajukan Peminjaman" />

            <div className="space-y-4">
                {/* Header Halaman Compact */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold tracking-tight text-[#10253f]">Ajukan Peminjaman</h2>
                    <Link
                        href={route('user.rooms.index')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 transition hover:text-cyan-950"
                    >
                        <ArrowLeft className="size-3.5" />
                        Daftar Ruangan
                    </Link>
                </div>

                {/* Responsive Two-Column Layout (~65% Form / ~35% Summary & Policy) */}
                <div className="grid items-start gap-4 lg:grid-cols-12">
                    {/* Kolom Kiri (~65% = 8 kolom): Formulir Peminjaman */}
                    <section className="overflow-visible rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-8">
                        <form onSubmit={submit}>
                            <div className="space-y-4 p-5 sm:p-6">
                                <h3 className="text-sm font-semibold text-[#10253f]">Informasi Peminjaman</h3>

                                {/* Baris 1: Pilih Ruangan (Full Width, Searchable) */}
                                <div>
                                    <label htmlFor="room_id" className={labelClass}>
                                        Pilih Ruangan <span className="text-rose-500">*</span>
                                    </label>
                                    <SearchableSelect
                                        id="room_id"
                                        value={form.data.room_id}
                                        onChange={(val) => form.setData('room_id', val)}
                                        options={roomOptions}
                                        placeholder="Pilih ruangan..."
                                        searchPlaceholder="Cari kode, nama, atau lokasi ruangan..."
                                        emptyText="Ruangan tidak ditemukan"
                                        hasError={Boolean(form.errors.room_id)}
                                    />
                                    <InputError message={form.errors.room_id} className="mt-1 text-xs" />
                                </div>

                                {/* Baris 2: Tanggal, Jam Mulai, Jam Selesai */}
                                <div>
                                    <div className="grid gap-3.5 sm:grid-cols-3">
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
                                                className={`${inputClass} tabular-nums ${
                                                    form.errors.tanggal || isBeforeMinDate
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                                                        : ''
                                                }`}
                                            />
                                            <InputError message={form.errors.tanggal} className="mt-1 text-xs" />
                                            {!form.errors.tanggal && isBeforeMinDate && (
                                                <p className="mt-1 text-xs text-rose-600">
                                                    Minimal H-{simaruPolicy.min_lead_days} ({formatDate(minDate)}).
                                                </p>
                                            )}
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
                                                className={`${inputClass} tabular-nums ${
                                                    form.errors.jam_mulai || isOutsideOperating
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                                                        : ''
                                                }`}
                                            />
                                            <InputError message={form.errors.jam_mulai} className="mt-1 text-xs" />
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
                                                className={`${inputClass} tabular-nums ${
                                                    form.errors.jam_selesai || isTimeReversed || isTooShort || isTooLong
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                                                        : ''
                                                }`}
                                            />
                                            <InputError message={form.errors.jam_selesai} className="mt-1 text-xs" />
                                        </div>
                                    </div>

                                    {/* Info Durasi Otomatis & Peringatan Jam */}
                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                                        {isTimeReversed ? (
                                            <span className="text-rose-600">
                                                Jam selesai harus lebih lambat dari jam mulai.
                                            </span>
                                        ) : durationMinutes !== null ? (
                                            <span
                                                className={
                                                    isTooLong || isTooShort ? 'font-medium text-rose-600' : 'text-slate-500'
                                                }
                                            >
                                                Durasi: <span className="font-semibold text-[#10253f]">{durationLabel}</span>
                                                {isTooLong && ` (maks. ${simaruPolicy.max_duration_hours} jam)`}
                                                {isTooShort && ` (min. ${simaruPolicy.min_duration_minutes} menit)`}
                                            </span>
                                        ) : null}

                                        {!isTimeReversed && isOutsideOperating && (
                                            <span className="text-rose-600">
                                                Di luar jam operasional ({simaruPolicy.operating_start}–{simaruPolicy.operating_end}).
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Baris 3: Jumlah Peserta & Dosen Penanggung Jawab */}
                                <div className="grid gap-3.5 sm:grid-cols-12">
                                    <div className="sm:col-span-5">
                                        <label htmlFor="jumlah_peserta" className={labelClass}>
                                            Jumlah Peserta <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="jumlah_peserta"
                                                type="number"
                                                min={1}
                                                value={form.data.jumlah_peserta}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'jumlah_peserta',
                                                        e.target.value === '' ? ('' as unknown as number) : Number(e.target.value)
                                                    )
                                                }
                                                placeholder="0"
                                                className={`${inputClass} pr-20 tabular-nums ${
                                                    form.errors.jumlah_peserta || isOverCapacity
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                                                        : ''
                                                }`}
                                            />
                                            {selectedRoom && (
                                                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs tabular-nums text-slate-400">
                                                    Maks. {selectedRoom.kapasitas}
                                                </span>
                                            )}
                                        </div>
                                        <InputError message={form.errors.jumlah_peserta} className="mt-1 text-xs" />
                                        {!form.errors.jumlah_peserta && isOverCapacity && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                Melebihi kapasitas ruangan (maks. {capacity} orang).
                                            </p>
                                        )}
                                    </div>

                                    <div className="sm:col-span-7">
                                        <label htmlFor="dosen_pj_id" className={labelClass}>
                                            Dosen Penanggung Jawab{' '}
                                            {requiresDosenPj ? (
                                                <span className="text-rose-500">*</span>
                                            ) : (
                                                <span className="font-normal text-slate-400">(Opsional)</span>
                                            )}
                                        </label>
                                        <SearchableSelect
                                            id="dosen_pj_id"
                                            value={form.data.dosen_pj_id}
                                            onChange={(val) => form.setData('dosen_pj_id', val)}
                                            options={dosenOptions}
                                            placeholder="Pilih dosen penanggung jawab"
                                            searchPlaceholder="Cari nama atau NIP dosen..."
                                            emptyText="Dosen tidak ditemukan"
                                            clearable={!requiresDosenPj}
                                            hasError={Boolean(form.errors.dosen_pj_id)}
                                        />
                                        <InputError message={form.errors.dosen_pj_id} className="mt-1 text-xs" />
                                    </div>
                                </div>

                                {/* Baris 4: Keperluan / Nama Kegiatan (Full Width) */}
                                <div>
                                    <label htmlFor="keperluan" className={labelClass}>
                                        Keperluan / Nama Kegiatan <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        id="keperluan"
                                        rows={3}
                                        value={form.data.keperluan}
                                        onChange={(e) => form.setData('keperluan', e.target.value)}
                                        placeholder="Masukkan keperluan peminjaman..."
                                        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15 ${
                                            form.errors.keperluan
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                                                : 'border-slate-200'
                                        }`}
                                    />
                                    <InputError message={form.errors.keperluan} className="mt-1 text-xs" />
                                </div>
                            </div>

                            {/* Footer Tombol Tindakan */}
                            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
                                <Link
                                    href={route('user.bookings.index')}
                                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Batal
                                </Link>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#10253f] px-4 text-xs font-semibold text-white transition hover:bg-[#183858] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {form.processing ? (
                                        <>
                                            <Loader2 className="size-3.5 animate-spin" />
                                            Mengirim...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="size-3.5" />
                                            Kirim Pengajuan
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Kolom Kanan (~35% = 4 kolom): Ringkasan Peminjaman & Ketentuan */}
                    <div className="space-y-4 lg:col-span-4">
                        {/* Card 1: Ringkasan Peminjaman */}
                        <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <h3 className="text-sm font-semibold text-[#10253f]">Ringkasan Peminjaman</h3>

                            <div className="mt-3.5 flex items-start gap-3">
                                <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100/90 text-[#10253f]">
                                    <DoorOpen className="size-5" />
                                </div>
                                {selectedRoom ? (
                                    <div className="min-w-0">
                                        <p className="text-base font-bold leading-tight text-[#10253f]">
                                            {selectedRoom.kode}
                                        </p>
                                        <p className="mt-0.5 truncate text-xs font-medium text-slate-700">
                                            {selectedRoom.nama}
                                        </p>
                                        <p className="truncate text-[11px] text-slate-500">{selectedRoom.lokasi}</p>
                                    </div>
                                ) : (
                                    <div className="py-1">
                                        <p className="text-xs font-medium text-slate-500">Belum memilih ruangan</p>
                                    </div>
                                )}
                            </div>

                            <div className="my-3.5 border-t border-slate-100" />

                            <dl className="space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Tanggal</dt>
                                    <dd className="font-semibold tabular-nums text-[#10253f]">
                                        {form.data.tanggal ? formatDate(form.data.tanggal) : '—'}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Waktu</dt>
                                    <dd className="font-semibold tabular-nums text-[#10253f]">
                                        {form.data.jam_mulai && form.data.jam_selesai
                                            ? `${form.data.jam_mulai} – ${form.data.jam_selesai}`
                                            : '—'}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Durasi</dt>
                                    <dd
                                        className={`font-semibold tabular-nums ${
                                            isTimeReversed || isTooLong || isTooShort
                                                ? 'text-rose-600'
                                                : 'text-[#10253f]'
                                        }`}
                                    >
                                        {durationLabel}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Peserta</dt>
                                    <dd
                                        className={`font-semibold tabular-nums ${
                                            isOverCapacity ? 'text-rose-600' : 'text-[#10253f]'
                                        }`}
                                    >
                                        {participants}
                                        {capacity > 0 ? ` / ${capacity} orang` : ' orang'}
                                    </dd>
                                </div>
                            </dl>

                            {capacity > 0 && (
                                <div className="mt-2.5">
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`h-full rounded-full transition-all ${
                                                isOverCapacity ? 'bg-rose-500' : 'bg-cyan-600'
                                            }`}
                                            style={{ width: `${barWidthPct}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div
                                className={`mt-3.5 rounded-lg px-3 py-2 text-center text-[11px] font-medium ${
                                    form.errors.jam_mulai
                                        ? 'border border-rose-200 bg-rose-50 text-rose-700'
                                        : 'bg-slate-100/80 text-slate-600'
                                }`}
                            >
                                {form.errors.jam_mulai ? 'Jadwal bermasalah, periksa jam mulai' : 'Jadwal akan divalidasi saat dikirim'}
                            </div>
                        </section>

                        {/* Card 2: Ketentuan Peminjaman */}
                        <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <h3 className="text-sm font-semibold text-[#10253f]">Ketentuan Peminjaman</h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-cyan-700" />
                                    <span>
                                        Pengajuan minimal{' '}
                                        <span className="font-semibold text-[#10253f]">
                                            H-{simaruPolicy.min_lead_days}
                                        </span>{' '}
                                        (mulai {formatDate(minDate)})
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-cyan-700" />
                                    <span>
                                        Jam operasional{' '}
                                        <span className="font-semibold tabular-nums text-[#10253f]">
                                            {simaruPolicy.operating_start}–{simaruPolicy.operating_end}
                                        </span>
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-cyan-700" />
                                    <span>
                                        Durasi maksimal{' '}
                                        <span className="font-semibold text-[#10253f]">
                                            {simaruPolicy.max_duration_hours} jam
                                        </span>{' '}
                                        (min. {simaruPolicy.min_duration_minutes} menit)
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-cyan-700" />
                                    <span>
                                        {requiresDosenPj
                                            ? 'Wajib mencantumkan dosen penanggung jawab'
                                            : 'Dosen penanggung jawab bersifat opsional'}
                                    </span>
                                </li>
                            </ul>
                        </section>
                    </div>
                </div>
            </div>
        </UserLayout>
    );
}
