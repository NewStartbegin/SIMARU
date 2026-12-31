import { usePage } from '@inertiajs/react';
import {
    Bell,
    CalendarDays,
    ClipboardList,
    DoorOpen,
    LayoutDashboard,
    PlusCircle,
    UserCog,
} from 'lucide-react';
import { ReactNode } from 'react';
import DashboardLayout, { DashboardNavItem } from '@/layouts/DashboardLayout';
import { SharedData } from '@/types';

export default function UserLayout({ title, children }: { title: string; children: ReactNode }) {
    const { notifications } = usePage<SharedData>().props;

    const navItems: DashboardNavItem[] = [
        { label: 'Dashboard', href: route('user.dashboard'), active: route().current('user.dashboard') ?? false, icon: LayoutDashboard },
        { label: 'Daftar Ruangan', href: route('user.rooms.index'), active: route().current('user.rooms.*') ?? false, icon: DoorOpen },
        { label: 'Kalender Ruangan', href: route('calendar.index'), active: route().current('calendar.*') ?? false, icon: CalendarDays },
        { label: 'Ajukan Peminjaman', href: route('user.bookings.create'), active: route().current('user.bookings.create') ?? false, icon: PlusCircle },
        {
            label: 'Riwayat Peminjaman',
            href: route('user.bookings.index'),
            active: (route().current('user.bookings.index') || route().current('user.bookings.edit')) ?? false,
            icon: ClipboardList,
        },
        {
            label: 'Notifikasi',
            href: route('notifications.index'),
            active: route().current('notifications.*') ?? false,
            icon: Bell,
            badge: notifications?.unread_count ?? 0,
        },
        { label: 'Profil & Password', href: route('profile.edit'), active: route().current('profile.*') ?? false, icon: UserCog },
    ];

    return (
        <DashboardLayout title={title} section="Peminjam" navItems={navItems} navigationStyle="topbar">
            {children}
        </DashboardLayout>
    );
}
