import { Link, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { Dices, Eye, EyeOff } from 'lucide-react';
import InputError from '@/components/input-error';
import { generateRandomPassword } from '@/lib/password';
import { User, UserKategori, UserRole } from '@/types';

type FormData = {
    name: string;
    nrp_nip: string;
    email: string;
    password: string;
    password_confirmation: string;
    role: UserRole;
    kategori: UserKategori | '';
    no_hp: string;
    is_active: boolean;
};

interface Props {
    mode: 'create' | 'edit';
    user?: Pick<User, 'id' | 'name' | 'nrp_nip' | 'email' | 'role' | 'kategori' | 'no_hp' | 'is_active'>;
    onSuccess?: (password: string, name: string, nrpNip: string) => void;
    onSaved?: () => void;
    onCancel?: () => void;
}

export default function UserForm({ mode, user, onSuccess, onSaved, onCancel }: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const initialPassword = '';
    const form = useForm<FormData>({
        name: user?.name ?? '',
        nrp_nip: user?.nrp_nip ?? '',
        email: user?.email ?? '',
        password: initialPassword,
        password_confirmation: initialPassword,
        role: user?.role ?? 'user',
        kategori: user?.kategori ?? 'mahasiswa',
        no_hp: user?.no_hp ?? '',
        is_active: user?.is_active ?? true,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mode === 'create') {
            form.post(route('admin.users.store'), {
                onSuccess: () => onSuccess?.(form.data.password, form.data.name, form.data.nrp_nip),
            });
        } else if (user) {
            form.put(route('admin.users.update', user.id), {
                preserveScroll: true,
                onSuccess: () => onSaved?.(),
            });
        }
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <label htmlFor="name" className={labelClass}>
                        Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id="name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        className={fieldClass}
                        autoFocus
                        placeholder="Nama lengkap sesuai identitas"
                    />
                    <InputError message={form.errors.name} />
                </div>

                <div>
                    <label htmlFor="nrp_nip" className={labelClass}>
                        NRP / NIM / NIP <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id="nrp_nip"
                        value={form.data.nrp_nip}
                        onChange={(e) => form.setData('nrp_nip', e.target.value)}
                        className={fieldClass}
                        placeholder="Contoh: 5025231001 atau 19850101..."
                    />
                    <InputError message={form.errors.nrp_nip} />
                </div>

                <div>
                    <label htmlFor="email" className={labelClass}>
                        Email (Opsional)
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        className={fieldClass}
                        placeholder="nama@simaru.ac.id"
                    />
                    <InputError message={form.errors.email} />
                </div>

                <div>
                    <label htmlFor="no_hp" className={labelClass}>
                        No. HP / WhatsApp
                    </label>
                    <input
                        id="no_hp"
                        value={form.data.no_hp}
                        onChange={(e) => form.setData('no_hp', e.target.value)}
                        className={fieldClass}
                        placeholder="08xxxxxxxxxx"
                    />
                    <InputError message={form.errors.no_hp} />
                </div>

                <div>
                    <label htmlFor="role" className={labelClass}>
                        Role Sistem <span className="text-rose-500">*</span>
                    </label>
                    <select
                        id="role"
                        value={form.data.role}
                        onChange={(e) => form.setData('role', e.target.value as UserRole)}
                        className={fieldClass}
                    >
                        <option value="user">User (Peminjam)</option>
                        <option value="admin">Admin</option>
                    </select>
                    <InputError message={form.errors.role} />
                </div>

                <div>
                    <label htmlFor="kategori" className={labelClass}>
                        Kategori Pengguna {form.data.role === 'user' && <span className="text-rose-500">*</span>}
                    </label>
                    <select
                        id="kategori"
                        value={form.data.kategori}
                        onChange={(e) => form.setData('kategori', e.target.value as UserKategori | '')}
                        className={fieldClass}
                    >
                        {form.data.role === 'admin' && <option value="">— Tidak ada —</option>}
                        <option value="mahasiswa">Mahasiswa</option>
                        <option value="dosen">Dosen</option>
                        <option value="tendik">Tendik</option>
                        <option value="organisasi">Organisasi (HIMA / UKM)</option>
                    </select>
                    <InputError message={form.errors.kategori} />
                </div>

                <div>
                    <label htmlFor="password" className={labelClass}>
                        {mode === 'create' ? 'Password Awal *' : 'Password Baru (Opsional)'}
                    </label>
                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={form.data.password}
                                onChange={(e) => {
                                    const password = e.target.value;
                                    form.setData((data) => ({ ...data, password, password_confirmation: '' }));
                                }}
                                className={`${fieldClass} pr-11`}
                                autoComplete="new-password"
                                placeholder={mode === 'edit' ? 'Kosongkan jika tidak diganti' : 'Min. 8 karakter (A-Z, a-z, 0-9)'}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((visible) => !visible)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                            >
                                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                        </div>
                        {mode === 'create' && (
                            <button
                                type="button"
                                title="Buat password acak"
                                onClick={() => {
                                    const password = generateRandomPassword();
                                    form.setData((data) => ({ ...data, password, password_confirmation: password }));
                                }}
                                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            >
                                <Dices className="size-4" />
                            </button>
                        )}
                    </div>
                    <InputError message={form.errors.password} />
                    {mode === 'edit' && (
                        <p className="mt-1.5 text-xs text-slate-500">
                            Password saat ini tidak dapat ditampilkan. Isi password baru di sini jika ingin menggantinya.
                        </p>
                    )}
                </div>

                <div>
                    <label htmlFor="password_confirmation" className={labelClass}>
                        Konfirmasi Password
                    </label>
                    <input
                        id="password_confirmation"
                        type={showPassword ? 'text' : 'password'}
                        value={form.data.password_confirmation}
                        onChange={(e) => form.setData('password_confirmation', e.target.value)}
                        className={fieldClass}
                        autoComplete="new-password"
                    />
                    <InputError message={form.errors.password_confirmation} />
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                {mode === 'edit' && (
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="size-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-600"
                        />
                        <div>
                            <p className="font-medium text-slate-800">Akun Aktif</p>
                            <p className="text-xs text-slate-500">Nonaktifkan jika pengguna tidak lagi berhak masuk.</p>
                        </div>
                    </label>
                )}
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-5 text-blue-950">
                Password minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka. Akun berkategori <strong>Dosen</strong> dapat dipilih sebagai Dosen Penanggung Jawab oleh Mahasiswa/Organisasi.
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                {onCancel ? (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Batal
                    </button>
                ) : (
                    <Link
                        href={route('admin.users.index')}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Batal
                    </Link>
                )}
                <button
                    type="submit"
                    disabled={form.processing}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                >
                    {form.processing ? 'Menyimpan...' : mode === 'create' ? 'Buat Akun' : 'Simpan Perubahan'}
                </button>
            </div>
        </form>
    );
}
