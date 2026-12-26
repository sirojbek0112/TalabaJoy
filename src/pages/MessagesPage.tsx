import { Ban, Image as ImageIcon, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { ConversationItem, MessageItem } from '../types';
import { api, fileToDataUrl, formatTimeShort, getInitials, pickText } from '../lib/api';
import { SmartImage } from '../components/ui/SmartImage';

export function MessagesPage() {
  const { lang, t, user, route, navigate, toast, refreshAuth } = useApp();
  const initialConv = new URLSearchParams(route.split('?')[1] || '').get('conv') || '';

  const [convs, setConvs] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState(initialConv);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api<{ items: ConversationItem[] }>('/api/conversations');
      setConvs(res.items);
      if (!activeId && res.items[0]) {
        setActiveId(res.items[0].id);
      }
    } catch {
      // ignore
    }
  }, [user, activeId]);

  const loadMessages = useCallback(async () => {
    if (!user || !activeId) return;
    try {
      const res = await api<{ items: MessageItem[] }>(`/api/conversations/${activeId}/messages`);
      setMessages(res.items);
    } catch {
      // ignore
    }
  }, [user, activeId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    loadMessages();
    if (!user || !activeId) return;
    const interval = window.setInterval(() => {
      loadMessages();
      loadConversations();
    }, 4500);
    return () => window.clearInterval(interval);
  }, [user, activeId, loadMessages, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeId]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <MessageSquare className="h-10 w-10 text-[#A78BFA] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">{t.messages.title}</h1>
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

  const activeConv = convs.find((c) => c.id === activeId) || null;

  const handleSend = async (e: React.FormEvent, imageUrl?: string) => {
    e.preventDefault();
    if (!activeId || (!text.trim() && !imageUrl)) return;
    setSending(true);
    try {
      const res = await api<{ message: MessageItem }>(`/api/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: text.trim(), imageUrl }),
      });
      setMessages((prev) => [...prev, res.message]);
      setText('');
      loadConversations();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const uploaded = await api<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      const res = await api<{ message: MessageItem }>(`/api/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: '', imageUrl: uploaded.url }),
      });
      setMessages((prev) => [...prev, res.message]);
      loadConversations();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleBlock = async () => {
    if (!activeConv?.otherUser) return;
    const id = activeConv.otherUser.id;
    try {
      if (activeConv.otherUser.isBlocked) {
        await api(`/api/users/${id}/block`, { method: 'DELETE' });
      } else {
        await api(`/api/users/${id}/block`, { method: 'POST' });
      }
      await refreshAuth();
      loadConversations();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-6">
        {t.messages.title}
      </h1>

      <div className="glass-card overflow-hidden rounded-3xl grid grid-cols-1 md:grid-cols-12 min-h-[600px]">
        {/* Sidebar */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-400/15 bg-[#0E1424]/70">
          {convs.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <MessageSquare className="h-8 w-8 text-[#64748B] mx-auto" />
              <div className="text-sm font-semibold text-white">{t.messages.noConversations}</div>
              <p className="text-xs text-[#94A3B8]">{t.messages.noConversationsDesc}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-400/10 max-h-[600px] overflow-y-auto">
              {convs.map((c) => {
                const selected = c.id === activeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`flex w-full items-start gap-3 p-4 text-left transition-colors ${
                      selected ? 'bg-[#8B5CF6]/18' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-xs font-bold text-white">
                      {getInitials(c.otherUser?.fullName || '?')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {c.otherUser?.fullName || 'User'}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                          {formatTimeShort(c.lastMessageAt)}
                        </span>
                      </div>
                      {c.listing && (
                        <div className="text-[11px] text-[#38BDF8] truncate mt-0.5">
                          {pickText(c.listing.title, lang)}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-xs text-[#94A3B8] truncate">{c.lastMessageText}</span>
                        {c.unreadCount > 0 && (
                          <span className="font-mono text-[11px] font-bold text-[#A78BFA] tabular-nums">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Thread */}
        <div className="md:col-span-8 flex flex-col max-h-[600px]">
          {activeConv ? (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-slate-400/15 px-5 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-xs font-bold text-white">
                    {getInitials(activeConv.otherUser?.fullName || '?')}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-white truncate">
                        {activeConv.otherUser?.fullName}
                      </span>
                      {activeConv.otherUser?.isVerified && (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </div>
                    {activeConv.listing && (
                      <button
                        type="button"
                        onClick={() => navigate(`/listings/${activeConv.listing!.id}`)}
                        className="text-xs text-[#38BDF8] hover:underline truncate"
                      >
                        {pickText(activeConv.listing.title, lang)}
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={toggleBlock}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeConv.otherUser?.isBlocked
                      ? 'border-emerald-400/30 text-emerald-300'
                      : 'border-slate-400/15 text-[#94A3B8] hover:text-rose-300'
                  }`}
                >
                  <Ban className="h-3.5 w-3.5" />
                  {activeConv.otherUser?.isBlocked ? t.admin.unban : t.roommates.blockUser}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.map((m) => {
                  const mine = m.senderId === user.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white'
                            : 'bg-[#182238] text-[#E2E8F0] border border-slate-400/10'
                        }`}
                      >
                        {m.imageUrl && (
                          <SmartImage
                            src={m.imageUrl}
                            alt="Attachment"
                            className="mb-2 max-h-60 rounded-xl object-cover"
                          />
                        )}
                        {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}
                        <div
                          className={`mt-1 font-mono text-[10px] ${
                            mine ? 'text-white/70 text-right' : 'text-[#64748B]'
                          }`}
                        >
                          {formatTimeShort(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-slate-400/15 p-4"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAttach}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  title={t.messages.attachImage}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-400/15 bg-[#0E1424] text-[#94A3B8] hover:text-white transition-colors"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t.messages.typePlaceholder}
                  disabled={activeConv.otherUser?.isBlocked}
                  className="h-11 flex-1 rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={sending || activeConv.otherUser?.isBlocked || !text.trim()}
                  className="btn-primary-gradient flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.messages.send}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-[#64748B]">
              {t.messages.noConversations}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
