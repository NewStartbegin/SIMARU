import { LucideIcon } from 'lucide-react';

export type UserRole = 'admin' | 'user';
export type UserKategori = 'mahasiswa' | 'dosen' | 'tendik' | 'organisasi';
export type RoomTipe = 'kelas' | 'lab' | 'ruang_rapat';
export type RoomStatus = 'tersedia' | 'maintenance';
export type BookingStatus = 'menunggu' | 'disetujui' | 'ditolak' | 'dibatalkan' | 'selesai' | 'kedaluwarsa';

export interface User {
    id: number;
    name: string;
    nrp_nip: string;
    email: string | null;
    role: UserRole;
    kategori: UserKategori | null;
    no_hp: string | null;
    is_active: boolean;
    last_login_at?: string | null;
    has_booking_history?: boolean;
    requires_dosen_pj?: boolean;
    avatar?: string;
    created_at?: string;
    updated_at?: string;
}

export interface Room {
    id: number;
    kode: string;
    nama: string;
    tipe: RoomTipe;
    lokasi: string;
    kapasitas: number;
    fasilitas: string[] | null;
    foto: string | null;
    foto_url: string | null;
    status: RoomStatus;
    deskripsi: string | null;
    approved_bookings_count?: number;
    slot_available?: boolean;
    has_conflict_in_slot?: boolean;
    created_at?: string;
}

export interface Booking {
    id: number;
    user_id: number;
    room_id: number;
    dosen_pj_id: number | null;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    jam_mulai_short?: string;
    jam_selesai_short?: string;
    keperluan: string;
    jumlah_peserta: number;
    status: BookingStatus;
    catatan_admin: string | null;
    approved_by: number | null;
    approved_at: string | null;
    created_at: string;
    can_edit?: boolean;
    can_cancel?: boolean;
    user?: Pick<User, 'id' | 'name' | 'nrp_nip' | 'kategori'> & { email?: string | null; no_hp?: string | null };
    room?: Pick<Room, 'id' | 'kode' | 'nama' | 'tipe'> & Partial<Room>;
    dosen_pj?: Pick<User, 'id' | 'name' | 'nrp_nip'> & { email?: string | null; no_hp?: string | null } | null;
    approver?: Pick<User, 'id' | 'name'> & { nrp_nip?: string } | null;
}

export interface AppNotification {
    id: number;
    user_id: number;
    booking_id: number | null;
    judul: string;
    pesan: string;
    is_read: boolean;
    created_at: string;
    booking?: {
        id: number;
        tanggal: string;
        status: BookingStatus;
        room?: { id: number; kode: string; nama: string };
    } | null;
}

export interface ActivityLogItem {
    id: number;
    user_id: number | null;
    aksi: string;
    keterangan: string;
    ip_address: string | null;
    created_at: string;
    user?: Pick<User, 'id' | 'name' | 'nrp_nip' | 'role'> | null;
}

export interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: PageLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
}

export interface Auth {
    user: User;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    status?: string | null;
}

export interface SharedNotifications {
    unread_count: number;
    recent: AppNotification[];
}

export interface SimaruPolicy {
    min_lead_days: number;
    min_duration_minutes: number;
    max_duration_hours: number;
    operating_start: string;
    operating_end: string;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    auth: Auth;
    notifications: SharedNotifications;
    simaruPolicy: SimaruPolicy;
    flash: FlashMessages;
    [key: string]: unknown;
}
