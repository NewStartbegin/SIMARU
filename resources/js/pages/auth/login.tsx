import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, Building2, Eye, EyeOff, IdCard, LockKeyhole, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';

import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface LoginForm {
    nrp_nip: string;
    password: string;
    remember: boolean;
    [key: string]: string | boolean;
}

interface LoginProps {
    status?: string;
}

export default function Login({ status }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        nrp_nip: '',
        password: '',
        remember: true,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <>
            <Head title="Masuk SIMARU" />
            <main className="min-h-screen bg-[#f5f7fb] text-slate-900 lg:grid lg:grid-cols-[minmax(360px,0.95fr)_1.05fr]">
                <section className="relative hidden overflow-hidden bg-[#10253f] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
                    <div className="absolute -right-24 -top-24 size-96 rounded-full border border-white/10" />
                    <div className="absolute -bottom-36 -left-32 size-[28rem] rounded-full border border-white/10" />
                    <div className="relative flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-2xl bg-cyan-300 text-[#10253f] shadow-lg shadow-cyan-900/30">
                            <Building2 className="size-6" />
                        </div>
                        <div>
                            <p className="text-lg font-bold tracking-[0.18em]">SIMARU</p>
                            <p className="text-xs text-slate-300">Sistem Informasi Peminjaman Ruangan · Prodi Informatika</p>
                        </div>
                    </div>

                    <div className="relative max-w-xl py-12">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-cyan-100">
                            <ShieldCheck className="size-4" />
                            Program Studi Informatika
                        </div>
                        <h1 className="text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
                            Ruang yang tertata,
                            <span className="block text-cyan-300">kegiatan yang lancar.</span>
                        </h1>
                        <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
                            Cek ketersediaan ruang kelas, laboratorium, dan ruang rapat Prodi Informatika serta ajukan peminjaman dengan validasi jadwal otomatis.
                        </p>
                        <div className="mt-10 flex items-center gap-3 text-sm text-slate-300">
                            <span className="grid size-8 place-items-center rounded-full bg-white/10">
                                <LockKeyhole className="size-4" />
                            </span>
                            Akun dibuat dan dikelola penuh oleh Admin Prodi (tanpa registrasi mandiri)
                        </div>
                    </div>

                    <p className="relative text-xs text-slate-400">SIMARU · Sistem Informasi Peminjaman Ruangan Prodi Informatika</p>
                </section>

                <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
                    <div className="w-full max-w-md">
                        <div className="mb-10 flex items-center gap-3 lg:hidden">
                            <div className="grid size-11 place-items-center rounded-2xl bg-[#10253f] text-cyan-300">
                                <Building2 className="size-6" />
                            </div>
                            <div>
                                <p className="font-bold tracking-[0.18em]">SIMARU</p>
                                <p className="text-xs text-slate-500">Peminjaman Ruangan Prodi Informatika</p>
                            </div>
                        </div>

                        <div className="mb-8">
                            <p className="text-sm font-semibold tracking-[0.16em] text-cyan-700">SELAMAT DATANG</p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Masuk ke SIMARU</h2>
                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                Gunakan NRP / NIM / NIP dan password yang diberikan oleh Admin Prodi.
                            </p>
                        </div>

                        {status && (
                            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="nrp_nip" className="text-sm font-medium">
                                    NRP / NIM / NIP
                                </Label>
                                <div className="relative">
                                    <IdCard className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        id="nrp_nip"
                                        type="text"
                                        autoFocus
                                        autoComplete="username"
                                        placeholder="Contoh: 5025231001 atau ADMIN001"
                                        value={data.nrp_nip}
                                        onChange={(event) => setData('nrp_nip', event.target.value)}
                                        className="h-12 rounded-xl border-slate-200 bg-white pl-10 shadow-sm focus-visible:ring-cyan-600"
                                    />
                                </div>
                                <InputError message={errors.nrp_nip} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password" className="text-sm font-medium">
                                    Password
                                </Label>
                                <div className="relative">
                                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        placeholder="Masukkan password"
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        className="h-12 rounded-xl border-slate-200 bg-white pr-12 pl-10 shadow-sm focus-visible:ring-cyan-600"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((visible) => !visible)}
                                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                        className="absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                                    >
                                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                    </button>
                                </div>
                                <InputError message={errors.password} />
                            </div>

                            <label className="flex items-center gap-2.5 text-sm text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="size-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-600"
                                />
                                Ingat saya di perangkat ini
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10253f] px-4 font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#183858] disabled:cursor-wait disabled:opacity-70"
                            >
                                {processing ? 'Memproses...' : 'Masuk'}
                                {!processing && <ArrowRight className="size-4" />}
                                {processing && (
                                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                )}
                            </button>
                        </form>

                        <p className="mt-8 text-center text-xs leading-5 text-slate-400">
                            Lupa password atau belum memiliki akun? Hubungi Admin Prodi Informatika untuk pembuatan akun atau reset password.
                        </p>
                    </div>
                </section>
            </main>
        </>
    );
}
