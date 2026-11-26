import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import UserForm from '@/components/UserForm';
import AdminLayout from '@/layouts/AdminLayout';

export default function CreateUser() {
    return <AdminLayout title="Tambah Pengguna"><Head title="Tambah Pengguna" /><div className="mx-auto max-w-3xl">
        <Link href={route('admin.users.index')} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Kembali ke daftar pengguna</Link>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02] sm:p-8"><div className="mb-7"><p className="text-xs font-semibold tracking-[0.16em] text-cyan-700">AKUN BARU</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Tambah pengguna</h2><p className="mt-2 text-sm text-slate-500">Isi informasi untuk membuat akun SIMARU.</p></div><UserForm mode="create" /></section>
    </div></AdminLayout>;
}
