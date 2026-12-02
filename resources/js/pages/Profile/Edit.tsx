import { Head, useForm, usePage } from '@inertiajs/react';
import { KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import AdminLayout from '@/layouts/AdminLayout';
import UserLayout from '@/layouts/UserLayout';
import { formatDate, kategoriLabel } from '@/lib/simaru';
import { SharedData } from '@/types';

interface ProfileData {
    id: number;
    name: string;
    nrp_nip: string;
    email: string | null;
    role: 'admin' | 'user';
    kategori: string | null;
    no_hp: string | null;
    created_at: string;
}

export default function ProfileEdit({ profile }: { profile: ProfileData }) {
    const { auth } = usePage<SharedData>().props;
    const Layout = auth.user.role === 'admin' ? AdminLayout : UserLayout;

    const profileForm = useForm({
        name: profile.name ?? '',
        email: profile.email ?? '',
        no_hp: profile.no_hp ?? '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitProfile = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        profileForm.put(route('profile.update'));
    };

    const submitPassword = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        passwordForm.put(route('profile.password'), {
            onSuccess: () => passwordForm.reset(),
            onError: () => passwordForm.reset('current_password', 'password', 'password_confirmation'),
        });
    };

    const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <Layout title="Profil & Password">
            <Head title="Profil & Password" />
            <div className="mx-auto max-w-4xl space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-xl bg-cyan-50 text-cyan-800">
                            <UserRound className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">Informasi Profil</h2>
                            <p className="text-sm text-slate-500">Perbarui nama, email, dan nomor HP Anda.</p>
                        </div>
                    </div>

                    <div className="mb-6 grid gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-sm sm:grid-cols-3">
                        <div>
                            <p className="text-xs text-slate-500">NRP / NIM / NIP</p>
                            <p className="mt-0.5 font-semibold text-slate-900">{profile.nrp_nip}</p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">Role & Kategori</p>
                            <p className="mt-0.5 font-semibold text-slate-900">
                                {profile.role === 'admin' ? 'Administrator' : 'User'} · {kategoriLabel(profile.kategori)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">Terdaftar Sejak</p>
                            <p className="mt-0.5 font-semibold text-slate-900">{formatDate(profile.created_at)}</p>
                        </div>
                    </div>

                    <form onSubmit={submitProfile} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="name" className={labelClass}>
                                    Nama Lengkap
                                </label>
                                <input
                                    id="name"
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    className={fieldClass}
                                />
                                <InputError message={profileForm.errors.name} />
                            </div>
                            <div>
                                <label htmlFor="email" className={labelClass}>
                                    Email (Opsional)
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    className={fieldClass}
                                    placeholder="nama@simaru.ac.id"
                                />
                                <InputError message={profileForm.errors.email} />
                            </div>
                            <div>
                                <label htmlFor="no_hp" className={labelClass}>
                                    No. HP / WhatsApp
                                </label>
                                <input
                                    id="no_hp"
                                    value={profileForm.data.no_hp}
                                    onChange={(e) => profileForm.setData('no_hp', e.target.value)}
                                    className={fieldClass}
                                    placeholder="08xxxxxxxxxx"
                                />
                                <InputError message={profileForm.errors.no_hp} />
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <button
                                type="submit"
                                disabled={profileForm.processing}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                            >
                                <Save className="size-4" />
                                {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-700">
                            <KeyRound className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">Ubah Password</h2>
                            <p className="text-sm text-slate-500">Gunakan password yang kuat untuk melindungi akun Anda.</p>
                        </div>
                    </div>

                    <form onSubmit={submitPassword} className="space-y-4">
                        <div>
                            <label htmlFor="current_password" className={labelClass}>
                                Password Saat Ini
                            </label>
                            <input
                                id="current_password"
                                type="password"
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className={fieldClass}
                                autoComplete="current-password"
                            />
                            <InputError message={passwordForm.errors.current_password} />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="new_password" className={labelClass}>
                                    Password Baru
                                </label>
                                <input
                                    id="new_password"
                                    type="password"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    className={fieldClass}
                                    autoComplete="new-password"
                                    placeholder="Min. 8 karakter (A-Z, a-z, 0-9)"
                                />
                                <InputError message={passwordForm.errors.password} />
                            </div>
                            <div>
                                <label htmlFor="password_confirmation" className={labelClass}>
                                    Konfirmasi Password Baru
                                </label>
                                <input
                                    id="password_confirmation"
                                    type="password"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    className={fieldClass}
                                    autoComplete="new-password"
                                />
                                <InputError message={passwordForm.errors.password_confirmation} />
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                            <p className="flex items-center gap-2 text-xs text-slate-500">
                                <ShieldCheck className="size-4 text-emerald-600" />
                                Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.
                            </p>
                            <button
                                type="submit"
                                disabled={passwordForm.processing}
                                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#10253f] px-5 text-sm font-semibold text-white hover:bg-[#183858] disabled:opacity-60"
                            >
                                <KeyRound className="size-4" />
                                {passwordForm.processing ? 'Memproses...' : 'Perbarui Password'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </Layout>
    );
}
