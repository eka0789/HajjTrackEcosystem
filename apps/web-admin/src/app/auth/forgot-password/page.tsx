import Link from 'next/link';
import ForgotPasswordForm from './ForgotPasswordForm';

export const metadata = {
  title: 'Lupa Kata Sandi — HajjTrack',
};

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-surface">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-2xl">lock_reset</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface text-center">
            Lupa Kata Sandi?
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant text-center max-w-sm">
            Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru.
            Tautan hanya berlaku terbatas waktu.
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl shadow-md p-6 sm:p-8">
          <ForgotPasswordForm presetError={searchParams.error} />
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/auth/login"
            className="text-label-md font-label-md text-primary hover:text-primary-container hover:underline"
          >
            ← Kembali ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
