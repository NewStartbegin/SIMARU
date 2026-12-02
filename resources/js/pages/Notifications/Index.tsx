import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import UserLayout from '@/layouts/UserLayout';
import { formatDateTime } from '@/lib/simaru';
import { AppNotification, Paginated, SharedData } from '@/types';

export default function NotificationsIndex({ items }: { items: Paginated<AppNotification> }) {
    const { auth, notifications } = usePage<SharedData>().props;
    const isAdmin = auth.user.role === 'admin';
    const Layout = isAdmin ? AdminLayout : UserLayout;

    const markRead = (id: number) => {
        router.patch(route('notifications.read', id), {}, { preserveScroll: true });
    };

    const markAllRead = () => {
        router.post(route('notifications.read-all'), {}, { preserveScroll: true });
    };

    return (
        <Layout title="Notifikasi">
            <Head title="Notifikasi" />
            <div className="mx-auto max-w-4xl">
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-sm font-medium text-cyan-700">PUSAT INFORMASI</p>
                        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Notifikasi</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Pembaruan status pengajuan peminjaman ruangan dan keamanan akun.
                        </p>
                    </div>
                    {(notifications?.unread_count ?? 0) > 0 && (
                        <button
                            type="button"
                            onClick={markAllRead}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <CheckCheck className="size-4 text-cyan-700" />
                            Tandai semua dibaca
                        </button>
                    )}
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="divide-y divide-slate-100">
                        {items.data.map((notif) => (
                            <div
                                key={notif.id}
                                className={`flex flex-col gap-3 p-5 transition sm:flex-row sm:items-start sm:justify-between ${
                                    notif.is_read ? 'bg-white' : 'bg-cyan-50/40'
                                }`}
                            >
                                <div className="flex items-start gap-3.5">
                                    <div
                                        className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${
                                            notif.is_read
                                                ? 'bg-slate-100 text-slate-500'
                                                : 'bg-cyan-100 text-cyan-800'
                                        }`}
                                    >
                                        <Bell className="size-4" />
                                    </div>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-semibold text-slate-900">{notif.judul}</p>
                                            {!notif.is_read && (
                                                <span className="rounded-full bg-cyan-700 px-2 py-0.5 text-[10px] font-bold text-white">
                                                    BARU
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-sm leading-6 text-slate-600">{notif.pesan}</p>
                                        <p className="mt-1.5 text-xs text-slate-400">{formatDateTime(notif.created_at)}</p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                                    {notif.booking_id && (
                                        <Link
                                            href={
                                                isAdmin
                                                    ? route('admin.bookings.show', notif.booking_id)
                                                    : route('user.bookings.index')
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                            Detail
                                            <ExternalLink className="size-3.5" />
                                        </Link>
                                    )}
                                    {!notif.is_read && (
                                        <button
                                            type="button"
                                            onClick={() => markRead(notif.id)}
                                            className="rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
                                        >
                                            Tandai dibaca
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}

                        {items.data.length === 0 && (
                            <div className="p-14 text-center text-sm text-slate-500">
                                Belum ada notifikasi untuk akun Anda.
                            </div>
                        )}
                    </div>

                    {items.last_page > 1 && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-slate-500">
                                Menampilkan {items.from ?? 0}–{items.to ?? 0} dari {items.total} notifikasi
                            </p>
                            <div className="flex flex-wrap gap-1">
                                {items.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url ?? '#'}
                                        preserveScroll
                                        className={`min-w-9 rounded-lg px-3 py-2 text-center text-xs font-medium ${
                                            link.active
                                                ? 'bg-[#10253f] text-white'
                                                : link.url
                                                  ? 'text-slate-600 hover:bg-slate-100'
                                                  : 'pointer-events-none text-slate-300'
                                        }`}
                                    >
                                        {link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}
