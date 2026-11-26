import { ReactNode } from 'react';
import DashboardLayout, { DashboardNavItem } from '@/layouts/DashboardLayout';

const navItems: DashboardNavItem[] = [
    { label: 'Dashboard', href: route('admin.dashboard'), active: route().current('admin.dashboard') ?? false },
    { label: 'Manajemen Pengguna', href: route('admin.users.index'), active: route().current('admin.users.*') ?? false },
];

export default function AdminLayout({ title, children }: { title: string; children: ReactNode }) {
    return <DashboardLayout title={title} section="Admin" navItems={navItems}>{children}</DashboardLayout>;
}
