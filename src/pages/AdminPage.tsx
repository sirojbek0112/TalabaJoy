import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Flag, Shield, ShieldCheck, Star, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { DecoratedListing, SafeUser } from '../types';
import { api, formatUzs, pickText } from '../lib/api';

interface AdminOverview {
  stats: {
    totalUsers: number;
    studentAccounts: number;
    landlordAccounts: number;
    totalListings: number;
    pendingListings: number;
    verifiedListings: number;
    reportedListings: number;
    pendingVerifications: number;
  };
  byCity: { name: string; listings: number; verified: number }[];
  users: SafeUser[];
  listings: DecoratedListing[];
  reports: {
    id: string;
    reporterName: string;
    targetType: string;
    targetId: string;
    reason: string;
    details: string;
    status: string;
  }[];
  verifications: {
    id: string;
    userName: string;
    userEmail: string;
    targetType: string;
    targetId: string;
    documentType: string;
    note: string;
    status: string;
  }[];
  settings: {
    requireListingApproval: boolean;
    allowNewRegistrations: boolean;
    maintenanceBanner: string;
    supportPhone: string;
    supportEmail: string;
    supportTelegram: string;
  };
}

export function AdminPage() {
  const { lang, t, user, navigate, toast } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'overview' | 'listings' | 'users' | 'verifications' | 'reports' | 'settings'>('overview');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (user?.role !== 'admin') return;
    setLoading(true);
    try {
      const res = await api<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Admin load error', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <Shield className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">{t.admin.title}</h1>
        <p className="text-sm text-[#94A3B8]">{t.admin.restricted}</p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="btn-primary-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.login}
        </button>
      </div>
    );
  }

  const updateListing = async (id: string, body: Record<string, unknown>) => {
    await api(`/api/admin/listings/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    toast('Updated', 'success');
    load();
  };

  const deleteListing = async (id: string) => {
    await api(`/api/admin/listings/${id}`, { method: 'DELETE' });
    toast('Deleted', 'info');
    load();
  };

  const updateUser = async (id: string, body: Record<string, unknown>) => {
    await api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    toast('User updated', 'success');
    load();
  };

  const updateVerification = async (id: string, status: 'approved' | 'rejected') => {
    await api(`/api/admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast(`Verification ${status}`, 'success');
    load();
  };

  const updateReport = async (id: string, status: 'resolved' | 'dismissed') => {
    await api(`/api/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast(`Report ${status}`, 'success');
    load();
  };

  const updateSettings = async (patch: Partial<AdminOverview['settings']>) => {
    await api('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) });
    toast('Settings saved', 'success');
    load();
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{t.admin.title}</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-400/15 bg-[#121A2B] p-1">
          {[
            { key: 'overview' as const, label: t.admin.overview },
            { key: 'listings' as const, label: t.admin.listings },
            { key: 'users' as const, label: t.admin.users },
            { key: 'verifications' as const, label: t.admin.verifications },
            { key: 'reports' as const, label: t.admin.reports },
            { key: 'settings' as const, label: t.admin.settings },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.key ? 'bg-[#8B5CF6] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="glass-card h-72 rounded-3xl animate-pulse" />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  { label: 'Total Users', value: data.stats.totalUsers },
                  { label: 'Students', value: data.stats.studentAccounts },
                  { label: 'Landlords', value: data.stats.landlordAccounts },
                  { label: 'Total Listings', value: data.stats.totalListings },
                  { label: 'Pending Listings', value: data.stats.pendingListings },
                  { label: 'Verified Listings', value: data.stats.verifiedListings },
                  { label: 'Open Reports', value: data.stats.reportedListings },
                  { label: 'Pending Verifications', value: data.stats.pendingVerifications },
                ].map((k) => (
                  <div key={k.label} className="glass-card rounded-2xl p-5">
                    <div className="font-mono text-2xl font-bold text-white tabular-nums">{k.value}</div>
                    <div className="text-xs text-[#94A3B8] mt-1">{k.label}</div>
                  </div>
                ))}
              </div>

              <div className="glass-card rounded-3xl p-6">
                <h2 className="font-display text-lg font-semibold text-white mb-6">
                  Listings by City
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byCity}>
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: '#121A2B',
                          border: '1px solid rgba(148,163,184,0.2)',
                          borderRadius: 12,
                          color: '#F8FAFC',
                        }}
                      />
                      <Bar dataKey="listings" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="verified" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'listings' && (
            <div className="glass-card overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-400/15 text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3.5">Listing</th>
                    <th className="px-4 py-3.5">City</th>
                    <th className="px-4 py-3.5 text-right">Price</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {data.listings.map((l) => (
                    <tr key={l.id} className="hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5 font-medium text-white max-w-xs truncate">
                        {pickText(l.title, lang)}
                      </td>
                      <td className="px-4 py-3.5 text-[#94A3B8]">{pickText(l.cityName, lang)}</td>
                      <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                        {formatUzs(l.priceMonthlyUzs, lang)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={l.status === 'active' ? 'text-emerald-400' : l.status === 'pending' ? 'text-amber-300' : 'text-rose-300'}>
                          {l.status}
                        </span>
                        {l.isVerified && <span className="ml-2 text-[#38BDF8]">✓</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => updateListing(l.id, { status: 'active' })} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/25">{t.admin.approve}</button>
                          <button type="button" onClick={() => updateListing(l.id, { isVerified: !l.isVerified })} className="rounded-lg bg-[#38BDF8]/15 p-1.5 text-[#38BDF8]" title={t.admin.verify}><ShieldCheck className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => updateListing(l.id, { isFeatured: !l.isFeatured })} className="rounded-lg bg-amber-500/15 p-1.5 text-amber-300" title={t.admin.feature}><Star className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => deleteListing(l.id)} className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'users' && (
            <div className="glass-card overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-400/15 text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">State</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {data.users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5 font-medium text-white flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-[#A78BFA]" />
                        {u.fullName}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#94A3B8]">{u.email}</td>
                      <td className="px-4 py-3.5 text-[#CBD5E1]">{u.role}</td>
                      <td className="px-4 py-3.5">
                        {u.isBanned ? <span className="text-rose-300">Banned</span> : u.isVerified ? <span className="text-emerald-400">Verified</span> : <span className="text-[#94A3B8]">Active</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button type="button" onClick={() => updateUser(u.id, { isVerified: !u.isVerified })} className="rounded-lg border border-slate-400/15 px-2.5 py-1 text-[#38BDF8]">
                          {t.admin.verify}
                        </button>
                        {u.id !== user.id && (
                          <button type="button" onClick={() => updateUser(u.id, { isBanned: !u.isBanned })} className="rounded-lg border border-rose-400/25 px-2.5 py-1 text-rose-300">
                            {u.isBanned ? t.admin.unban : t.admin.ban}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'verifications' && (
            <div className="space-y-4">
              {data.verifications.map((v) => (
                <div key={v.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-white">{v.userName} · <span className="text-xs text-[#94A3B8]">{v.documentType}</span></div>
                    <p className="text-xs text-[#CBD5E1] mt-1">{v.note}</p>
                    <div className="text-[11px] text-[#38BDF8] mt-1">{v.status}</div>
                  </div>
                  {v.status === 'pending' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => updateVerification(v.id, 'approved')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> {t.admin.approve}
                      </button>
                      <button type="button" onClick={() => updateVerification(v.id, 'rejected')} className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300">
                        {t.dashboard.reject}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-4">
              {data.reports.map((r) => (
                <div key={r.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Flag className="h-4 w-4 text-rose-400" />
                      <span>{r.targetType}: {r.targetId}</span>
                      <span className="text-xs font-normal text-[#94A3B8]">· {r.reason}</span>
                    </div>
                    <p className="text-xs text-[#CBD5E1]">{r.details}</p>
                    <div className="text-[11px] text-[#94A3B8]">By {r.reporterName} · {r.status}</div>
                  </div>
                  {r.status === 'open' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => updateReport(r.id, 'resolved')} className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300">{t.admin.resolve}</button>
                      <button type="button" onClick={() => updateReport(r.id, 'dismissed')} className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-[#CBD5E1]">{t.admin.dismiss}</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-5 max-w-2xl">
              <label className="flex items-center justify-between gap-4 text-sm text-white">
                <span>Require admin approval for new listings</span>
                <input
                  type="checkbox"
                  checked={data.settings.requireListingApproval}
                  onChange={(e) => updateSettings({ requireListingApproval: e.target.checked })}
                  className="h-4 w-4 accent-[#8B5CF6]"
                />
              </label>
              <label className="flex items-center justify-between gap-4 text-sm text-white">
                <span>Allow new user registrations</span>
                <input
                  type="checkbox"
                  checked={data.settings.allowNewRegistrations}
                  onChange={(e) => updateSettings({ allowNewRegistrations: e.target.checked })}
                  className="h-4 w-4 accent-[#8B5CF6]"
                />
              </label>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">Support Phone</label>
                <input
                  defaultValue={data.settings.supportPhone}
                  onBlur={(e) => updateSettings({ supportPhone: e.target.value })}
                  className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">Support Email</label>
                <input
                  defaultValue={data.settings.supportEmail}
                  onBlur={(e) => updateSettings({ supportEmail: e.target.value })}
                  className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white"
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
