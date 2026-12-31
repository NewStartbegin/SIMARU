import { usePage } from '@inertiajs/react';
import {
    Activity,
    Bell,
    CalendarDays,
    ClipboardCheck,
    DoorOpen,
    FileSpreadsheet,
    LayoutDashboard,
    UserCog,
    Users,
} from 'lucide-react';
import { ReactNode } from 'react';
import DashboardLayout, { DashboardNavItem } from '@/layouts/DashboardLayout';
import { SharedData } from '@/types';

export default function AdminLayout({ title, children }: { title: string; children: ReactNode }) {
    const { notifications } = usePage<SharedData>().props;

    const navItems: DashboardNavItem[] = [
        { label: 'Dashboard', href: route('admin.dashboard'), active: route().current('admin.dashboard') ?? false, icon: LayoutDashboard },
        { label: 'Data Peminjaman', href: route('admin.bookings.index'), active: route().current('admin.bookings.*') ?? false, icon: ClipboardCheck },
        { label: 'Data Ruangan', href: route('admin.rooms.index'), active: route().current('admin.rooms.*') ?? false, icon: DoorOpen, group: 'Ruangan' },
        { label: 'Kalender Ruangan', href: route('calendar.index'), active: route().current('calendar.*') ?? false, icon: CalendarDays, group: 'Ruangan' },
        { label: 'Data Pengguna', href: route('admin.users.index'), active: route().current('admin.users.*') ?? false, icon: Users },
        { label: 'Laporan & Ekspor', href: route('admin.reports.index'), active: route().current('admin.reports.*') ?? false, icon: FileSpreadsheet, group: 'Laporan & Aktivitas' },
        { label: 'Log Aktivitas', href: route('admin.activity-logs.index'), active: route().current('admin.activity-logs.*') ?? false, icon: Activity, group: 'Laporan & Aktivitas' },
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
        <DashboardLayout title={title} section="Admin" navItems={navItems}>
            {children}
        </DashboardLayout>
    );
}
