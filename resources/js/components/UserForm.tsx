import { useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { User } from '@/types';

type FormData = { name: string; email: string; password: string; password_confirmation: string; role: 'admin' | 'user'; is_active: boolean; };
interface Props { mode: 'create' | 'edit'; user?: Pick<User, 'id' | 'name' | 'email' | 'role' | 'is_active'>; }

export default function UserForm({ mode, user }: Props) {
    const form = useForm<FormData>({ name: user?.name ?? '', email: user?.email ?? '', password: '', password_confirmation: '', role: user?.role ?? 'user', is_active: user?.is_active ?? true });
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mode === 'create') form.post(route('admin.users.store'));
        else if (user) form.put(route('admin.users.update', user.id));
    };
    const labelClass = 'mb-2 block text-sm font-medium text-slate-700';
    const fieldClass = 'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
                <div><label htmlFor="name" className={labelClass}>Nama lengkap</label><input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} className={fieldClass} autoFocus /><InputError message={form.errors.name} /></div>
                <div><label htmlFor="email" className={labelClass}>Email</label><input id="email" type="email" value={form.data.email} onChange={(event) => form.setData('email', event.target.value)} className={fieldClass} autoComplete="email" /><InputError message={form.errors.email} /></div>
                <div><label htmlFor="password" className={labelClass}>{mode === 'create' ? 'Password' : 'Password baru (opsional)'}</label><input id="password" type="password" value={form.data.password} onChange={(event) => form.setData('password', event.target.value)} className={fieldClass} autoComplete="new-password" placeholder={mode === 'edit' ? 'Kosongkan jika tidak diganti' : 'Minimal 10 karakter'} /><InputError message={form.errors.password} /></div>
                <div><label htmlFor="password_confirmation" className={labelClass}>Konfirmasi password</label><input id="password_confirmation" type="password" value={form.data.password_confirmation} onChange={(event) => form.setData('password_confirmation', event.target.value)} className={fieldClass} autoComplete="new-password" /><InputError message={form.errors.password_confirmation} /></div>
                <div><label htmlFor="role" className={labelClass}>Role</label><select id="role" value={form.data.role} onChange={(event) => form.setData('role', event.target.value as 'admin' | 'user')} className={fieldClass}><option value="user">User</option><option value="admin">Admin</option></select><InputError message={form.errors.role} /></div>
                {mode === 'edit' && <div className="flex items-end"><label className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm"><input type="checkbox" checked={form.data.is_active} onChange={(event) => form.setData('is_active', event.target.checked)} className="size-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-600" />Akun aktif</label><InputError message={form.errors.is_active} /></div>}
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm leading-6 text-blue-950">Gunakan password minimal 10 karakter yang berisi huruf besar, huruf kecil, dan angka.</div>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><a href={route('admin.users.index')} className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</a><button type="submit" disabled={form.processing} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60">{form.processing ? 'Menyimpan...' : mode === 'create' ? 'Buat pengguna' : 'Simpan perubahan'}</button></div>
        </form>
    );
}
