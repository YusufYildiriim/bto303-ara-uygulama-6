'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Database, Lock, Mail, ArrowRight, Loader2, UserCheck, ShieldCheck } from 'lucide-react';
import { loginUser } from '@/lib/actions/auth';
import { toast } from 'sonner';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('email', email);
    formData.append('password', password);

    const result = await loginUser(formData);
    setLoading(false);

    if (result.success) {
      toast.success(result.message);
      router.push('/drive');
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    toast.info(`${demoEmail} bilgileri forma aktarıldı. 'Giriş Yap' butonuna basabilirsiniz.`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-blue-50/40 to-indigo-100/30 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/20 font-sans">
      <div className="w-full max-w-md">
        {/* Brand Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/80 dark:border-slate-800 p-8">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25 mb-4">
              <Database className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
              Mini Drive
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              BTÖ-303 Ara Uygulama 6 — Güvenli Bulut Dosya Yönetimi
            </p>
          </div>

          {/* Demo Accounts Box */}
          <div className="mb-6 p-4 rounded-2xl border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider">
                Değerlendirme Demo Hesapları
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
              Örnek veriler ve test işlemleri için aşağıdaki hazır hesapları tek tıkla deneyebilirsiniz:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('a@demo.com', 'Demo1234')}
                className="flex flex-col items-start p-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-all text-left cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Hesap A (Sahip)
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
                  a@demo.com
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-1">
                  Şifre: Demo1234
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('b@demo.com', 'Demo1234')}
                className="flex flex-col items-start p-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-all text-left cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Hesap B (Paylaşılan)
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
                  b@demo.com
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-1">
                  Şifre: Demo1234
                </span>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@demo.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-blue-500 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-blue-500 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Giriş Yap</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Hesabınız yok mu?{' '}
            <Link
              href="/register"
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Yeni Hesap Oluştur
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
