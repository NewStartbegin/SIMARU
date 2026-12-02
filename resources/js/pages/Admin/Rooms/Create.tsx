import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import RoomForm from '@/components/RoomForm';
import AdminLayout from '@/layouts/AdminLayout';

export default function AdminRoomsCreate() {
    return (
        <AdminLayout title="Tambah Ruangan">
            <Head title="Tambah Ruangan" />
            <div className="mx-auto max-w-3xl">
                <Link
                    href={route('admin.rooms.index')}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke daftar ruangan
                </Link>
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-7">
                        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">RUANGAN BARU</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Tambah Ruangan</h2>
                        <p className="mt-1.5 text-sm text-slate-500">
                            Lengkapi detail ruangan Prodi Informatika beserta kapasitas dan fasilitasnya.
                        </p>
                    </div>
                    <RoomForm mode="create" />
                </section>
            </div>
        </AdminLayout>
    );
}
