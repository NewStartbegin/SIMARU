import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Building2, KeyRound, LogOut, ShieldAlert } from 'lucide-react';
import { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { SharedData } from '@/types';

export default function ForceChangePassword() {
    const { auth, flash } = usePage<SharedData>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post(route('password.force.update'), {
            onFinish: () => reset('current_password', 'password', 'password_confirmation'),
        });
    };

    const fieldClass =
        'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15';

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10 text-slate-900">
            <Head title="Wajib Ganti Password" />
            <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
                <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-2xl bg-[#10253f] text-cyan-300">
                            <Building2 className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm font-bold tracking-[0.16em] text-[#10253f]">SIMARU</p>
                            <p className="text-xs text-slate-500">Keamanan Akun Pengguna</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post(route('logout'))}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                        <LogOut className="size-3.5" />
                        Keluar
                    </button>
                </div>

                <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="flex items-start gap-3">
                        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
                        <div>
                            <p className="font-semibold">Wajib Ganti Password Awal</p>
                            <p className="mt-1 text-xs leading-5 text-amber-800">
                                Halo <strong>{auth.user.name}</strong> ({auth.user.nrp_nip}). Demi keamanan akun, Anda harus mengganti password sementara sebelum dapat mengakses fitur SIMARU.
                            </p>
                        </div>
                    </div>
                </div>

                {flash.status && (
                    <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800">
                        {flash.status}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="current_password" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Password Saat Ini (Password Awal)
                        </label>
                        <input
                            id="current_password"
                            type="password"
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            className={fieldClass}
                            autoFocus
                            autoComplete="current-password"
                        />
                        <InputError message={errors.current_password} />
                    </div>

                    <div>
                        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Password Baru
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className={fieldClass}
                            autoComplete="new-password"
                            placeholder="Minimal 8 karakter (huruf besar, kecil, angka)"
                        />
                        <InputError message={errors.password} />
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Konfirmasi Password Baru
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className={fieldClass}
                            autoComplete="new-password"
                        />
                        <InputError message={errors.password_confirmation} />
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-600">
                        Syarat password baru: minimal 8 karakter, mengandung huruf besar, huruf kecil, angka, serta berbeda dari password sebelumnya.
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 text-sm font-semibold text-white transition hover:bg-[#183858] disabled:opacity-60"
                    >
                        <KeyRound className="size-4" />
                        {processing ? 'Menyimpan...' : 'Simpan Password Baru & Lanjutkan'}
                    </button>
                </form>
            </div>
        </main>
    );
}
