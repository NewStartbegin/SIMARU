import { ReactNode } from 'react';
import DashboardLayout, { DashboardNavItem } from '@/layouts/DashboardLayout';

const navItems: DashboardNavItem[] = [
    { label: 'Dashboard', href: route('user.dashboard'), active: route().current('user.dashboard') ?? false },
];

export default function UserLayout({ title, children }: { title: string; children: ReactNode }) {
    return <DashboardLayout title={title} section="Akun Saya" navItems={navItems}>{children}</DashboardLayout>;
}
