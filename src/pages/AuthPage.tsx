import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Shield,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { SafeUser } from '../types';
import { api } from '../lib/api';

type Mode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthPage() {
  const { t, route, navigate, loginWithToken, toast } = useApp();
  const initialMode = new URLSearchParams(route.split('?')[1] || '').get('mode');
  const [mode, setMode] = useState<Mode>(initialMode === 'register' ? 'register' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [role, setRole] = useState<'student' | 'landlord'>('student');
  const [resetCode, setResetCode] = useState('');
  const [demoResetPreview, setDemoResetPreview] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const fail = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await api<{ token: string; user: SafeUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await loginWithToken(res.token, res.user);
        toast(`${t.dashboard.welcome}, ${res.user.fullName}!`, 'success');
        navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
      } else if (mode === 'register') {
        const res = await api<{ token: string; user: SafeUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, fullName, phone, role }),
        });
        await loginWithToken(res.token, res.user);
        toast(`${t.dashboard.welcome}, ${res.user.fullName}!`, 'success');
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const res = await api<{ demoResetCode?: string; message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        if (res.demoResetCode) {
          setDemoResetPreview(res.demoResetCode);
          setResetCode(res.demoResetCode);
        }
        toast(res.message, 'info');
        setMode('reset');
      } else if (mode === 'reset') {
        await api('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode, newPassword: password }),
        });
        toast('Password updated! Please sign in.', 'success');
        setPassword('');
        setMode('login');
      }
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPwd: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPwd);
    setError('');
  };

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <motion.div
          key={`${mode}-${shakeKey}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, x: shakeKey > 0 && error ? [0, -6, 6, -4, 4, 0] : 0 }}
          transition={{ duration: 0.32 }}
          className="lg:col-span-7 glass-card rounded-3xl p-7 sm:p-10"
        >
          <div className="mb-8">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {mode === 'login'
                ? t.auth.loginTitle
                : mode === 'register'
                ? t.auth.registerTitle
                : mode === 'forgot'
                ? t.auth.forgotTitle
                : t.auth.resetTitle}
            </h1>
            <p className="mt-1.5 text-sm text-[#94A3B8]">{t.brandTagline}</p>
          </div>

          <AnimatePresence mode="wait">
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    {[
                      { key: 'student' as const, label: t.auth.roleStudent, icon: GraduationCap },
                      { key: 'landlord' as const, label: t.auth.roleLandlord, icon: Building2 },
                    ].map(({ key, label, icon: Icon }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRole(key)}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-all ${
                          role === key
                            ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-white'
                            : 'border-slate-400/15 bg-[#0E1424] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.fullName}</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.phone}</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm font-mono text-white focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.email}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              {mode === 'reset' && (
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.resetCode}</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm font-mono text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                  {demoResetPreview && (
                    <p className="mt-1.5 text-[11px] text-[#38BDF8]">
                      Demo reset code: <span className="font-mono">{demoResetPreview}</span>
                    </p>
                  )}
                </div>
              )}

              {mode !== 'forgot' && (
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">
                    {mode === 'reset' ? t.auth.newPassword : t.auth.password}
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 pl-4 pr-11 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white"
                      aria-label="Toggle password"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-gradient w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? t.labels.loading
                    : mode === 'login'
                    ? t.auth.loginBtn
                    : mode === 'register'
                    ? t.auth.registerBtn
                    : mode === 'forgot'
                    ? t.auth.sendResetBtn
                    : t.auth.resetSubmitBtn}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-[#94A3B8]">
                {mode === 'login' ? (
                  <>
                    <button type="button" onClick={() => setMode('forgot')} className="hover:text-white">
                      {t.auth.forgotLink}
                    </button>
                    <button type="button" onClick={() => setMode('register')} className="text-[#A78BFA] hover:text-white font-semibold">
                      {t.auth.noAccount} {t.auth.registerBtn}
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setMode('login')} className="text-[#A78BFA] hover:text-white font-semibold">
                    {t.auth.haveAccount} {t.auth.loginBtn}
                  </button>
                )}
              </div>
            </form>
          </AnimatePresence>
        </motion.div>

        {/* Demo Accounts Helper */}
        <aside className="lg:col-span-5 glass-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">{t.auth.demoAccounts}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{t.auth.demoHint}</p>
          </div>
          <div className="space-y-3">
            {[
              {
                role: t.auth.roleStudent,
                email: 'student@talabajoy.uz',
                pwd: 'Talaba2026!',
                icon: GraduationCap,
              },
              {
                role: t.auth.roleLandlord,
                email: 'landlord@talabajoy.uz',
                pwd: 'Uyega2026!',
                icon: Building2,
              },
              {
                role: t.nav.admin,
                email: 'admin@talabajoy.uz',
                pwd: 'AdminTalaba2026!',
                icon: Shield,
              },
            ].map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email, acc.pwd)}
                  className="w-full rounded-xl border border-slate-400/15 bg-[#0E1424] p-4 text-left hover:border-[#8B5CF6]/55 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <Icon className="h-4 w-4 text-[#A78BFA]" />
                      {acc.role}
                    </span>
                    <span className="text-[11px] text-[#38BDF8]">{t.labels.demo}</span>
                  </div>
                  <div className="font-mono text-xs text-[#94A3B8]">{acc.email}</div>
                  <div className="font-mono text-[11px] text-[#64748B] mt-0.5">{acc.pwd}</div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
