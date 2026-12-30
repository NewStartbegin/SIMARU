import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { BookingDetailView } from '@/components/AdminBookingDetailModal';
import AdminLayout from '@/layouts/AdminLayout';
import { Booking } from '@/types';

interface Props {
    booking: Booking;
    conflicts: Booking[];
}

export default function AdminBookingsShow({ booking, conflicts }: Props) {
    return (
        <AdminLayout title={`Detail Peminjaman #${booking.id}`}>
            <Head title={`Peminjaman #${booking.id}`} />

            <div className="mx-auto max-w-4xl space-y-4">
                <Link
                    href={route('admin.bookings.index')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
                >
                    <ArrowLeft className="size-3.5" />
                    Kembali ke Manajemen Peminjaman
                </Link>

                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                        <h2 className="text-base font-semibold leading-tight text-[#10253f]">Detail Peminjaman</h2>
                        <p className="mt-0.5 text-xs tabular-nums text-slate-500">ID Peminjaman #{booking.id}</p>
                    </div>
                    <BookingDetailView
                        booking={booking}
                        conflicts={conflicts}
                        showHeader={false}
                        closeLabel="Kembali"
                        onClose={() => router.visit(route('admin.bookings.index'))}
                    />
                </section>
            </div>
        </AdminLayout>
    );
}
