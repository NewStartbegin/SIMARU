import { BookingStatus, RoomStatus, RoomTipe, UserKategori } from '@/types';

export function formatDate(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(d);
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export function shortTime(value: string | null | undefined): string {
    if (!value) return '-';
    return value.slice(0, 5);
}

export function roomTypeLabel(tipe: RoomTipe | string): string {
    switch (tipe) {
        case 'kelas':
            return 'Ruang Kelas';
        case 'lab':
            return 'Laboratorium';
        case 'ruang_rapat':
            return 'Ruang Rapat';
        default:
            return tipe;
    }
}

export function roomFloorLabel(location: string): string {
    const floor = location.match(/\b(?:lantai|lt\.?)\s*([1-4])\b/i)?.[1];
    return floor ? `Lantai ${floor}` : 'Lantai tidak diketahui';
}

export function kategoriLabel(kategori: UserKategori | string | null | undefined): string {
    switch (kategori) {
        case 'mahasiswa':
            return 'Mahasiswa';
        case 'dosen':
            return 'Dosen';
        case 'tendik':
            return 'Tendik';
        case 'organisasi':
            return 'Organisasi';
        default:
            return '-';
    }
}

export function bookingStatusMeta(status: BookingStatus | string): { label: string; className: string } {
    switch (status) {
        case 'menunggu':
            return { label: 'Menunggu', className: 'bg-amber-50 text-amber-800 border border-amber-200' };
        case 'disetujui':
            return { label: 'Disetujui', className: 'bg-emerald-50 text-emerald-800 border border-emerald-200' };
        case 'ditolak':
            return { label: 'Ditolak', className: 'bg-rose-50 text-rose-800 border border-rose-200' };
        case 'dibatalkan':
            return { label: 'Dibatalkan', className: 'bg-slate-100 text-slate-700 border border-slate-200' };
        case 'selesai':
            return { label: 'Selesai', className: 'bg-sky-50 text-sky-800 border border-sky-200' };
        case 'kedaluwarsa':
            return { label: 'Kedaluwarsa', className: 'bg-zinc-100 text-zinc-600 border border-zinc-200' };
        default:
            return { label: status, className: 'bg-slate-100 text-slate-700' };
    }
}

export function roomStatusMeta(status: RoomStatus | string): { label: string; className: string; dot: string } {
    if (status === 'maintenance') {
        return {
            label: 'Maintenance',
            className: 'bg-amber-50 text-amber-800 border border-amber-200',
            dot: 'bg-amber-500',
        };
    }

    return {
        label: 'Tersedia',
        className: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
        dot: 'bg-emerald-500',
    };
}
