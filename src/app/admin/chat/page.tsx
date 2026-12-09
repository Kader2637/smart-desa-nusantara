"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

type RelatedProfile =
  | { full_name: string | null }
  | { full_name: string | null }[]
  | null;

interface ConversationMember {
  user_id: string;
  profiles: RelatedProfile;
}

interface ChatConversation {
  id: string;
  type: string;
  subject: string | null;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  conversation_members: ConversationMember[];
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Kesalahan tidak diketahui";
}

function getConversationName(
  conversation: ChatConversation,
  currentUserId: string | null
) {
  const member =
    conversation.conversation_members.find(
      (item) => item.user_id !== currentUserId
    ) ?? conversation.conversation_members[0];
  const profile = Array.isArray(member?.profiles)
    ? member.profiles[0]
    : member?.profiles;
  return profile?.full_name || "Warga Desa";
}

export default function ManajemenChatPage() {
  const showToast = useUIStore((state) => state.showToast);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const loadConversations = async () => {
      setLoadingConversations(true);
      setLoadError(null);
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error("Silakan masuk ke portal admin terlebih dahulu.");
        if (cancelled) return;
        setUserId(user.id);

        const { data, error } = await supabase
          .from("conversations")
          .select(
            "id, type, subject, last_message, last_message_at, created_at, conversation_members(user_id, profiles(full_name))"
          )
          .order("last_message_at", { ascending: false });
        if (error) throw error;
        if (cancelled) return;

        const loadedConversations: ChatConversation[] = (data ?? []).map(
          (conversation) => ({
            ...conversation,
            conversation_members: conversation.conversation_members ?? [],
          })
        );
        setConversations(loadedConversations);
        if (loadedConversations.length === 0) setLoadingMessages(false);
        setSelectedConversation((current) =>
          loadedConversations.find((item) => item.id === current?.id) ??
          loadedConversations[0] ??
          null
        );
      } catch (error) {
        if (!cancelled) {
          const detail = getErrorMessage(error);
          setLoadError("Percakapan belum dapat dimuat. Periksa akses chat admin.");
          showToast(`Gagal memuat percakapan: ${detail}`, "error");
        }
      } finally {
        if (!cancelled) setLoadingConversations(false);
      }
    };

    void loadConversations();
    return () => {
      cancelled = true;
    };
  }, [retryCount, showToast]);

  const selectedConversationId = selectedConversation?.id;

  useEffect(() => {
    if (!selectedConversationId) return;

    let cancelled = false;
    const supabase = createClient();

    const loadMessages = async () => {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select("id, conversation_id, sender_id, content, created_at")
          .eq("conversation_id", selectedConversationId)
          .order("created_at", { ascending: true });
        if (error) throw error;
        if (!cancelled) setMessages(data ?? []);
      } catch (error) {
        if (!cancelled) {
          showToast(`Gagal memuat pesan: ${getErrorMessage(error)}`, "error");
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    };

    void loadMessages();

    const channel = supabase
      .channel(`admin-chat-${selectedConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selectedConversationId}`,
        },
        (payload) => {
          const incomingMessage = payload.new as ChatMessage;
          setMessages((current) =>
            current.some((message) => message.id === incomingMessage.id)
              ? current
              : [...current, incomingMessage]
          );
          setConversations((current) =>
            current
              .map((conversation) =>
                conversation.id === incomingMessage.conversation_id
                  ? {
                      ...conversation,
                      last_message: incomingMessage.content,
                      last_message_at: incomingMessage.created_at,
                    }
                  : conversation
              )
              .sort(
                (a, b) =>
                  new Date(b.last_message_at ?? b.created_at).getTime() -
                  new Date(a.last_message_at ?? a.created_at).getTime()
              )
          );
        }
      )
      .subscribe((status) => {
        if (
          !cancelled &&
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        ) {
          showToast("Koneksi chat real-time terputus.", "error");
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [selectedConversationId, showToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || !selectedConversation || !userId) return;

    setSending(true);
    const supabase = createClient();
    try {
      const { data: sentMessage, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: selectedConversation.id,
          sender_id: userId,
          content,
        })
        .select("id, conversation_id, sender_id, content, created_at")
        .single();
      if (error) throw error;
      if (!sentMessage) throw new Error("Pesan tidak menerima konfirmasi.");

      setMessages((current) =>
        current.some((message) => message.id === sentMessage.id)
          ? current
          : [...current, sentMessage]
      );
      setInput("");
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === selectedConversation.id
            ? {
                ...conversation,
                last_message: content,
                last_message_at: sentMessage.created_at,
              }
            : conversation
        )
      );

      try {
        const { error: conversationError } = await supabase
          .from("conversations")
          .update({
            last_message: content,
            last_message_at: new Date().toISOString(),
          })
          .eq("id", selectedConversation.id);
        if (conversationError) {
          showToast(
            "Pesan terkirim, tetapi ringkasan percakapan gagal diperbarui.",
            "info"
          );
        }
      } catch {
        showToast(
          "Pesan terkirim, tetapi ringkasan percakapan gagal diperbarui.",
          "info"
        );
      }
    } catch (error) {
      showToast(`Pesan gagal dikirim: ${getErrorMessage(error)}`, "error");
      setInput(content);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Manajemen Chat Layanan
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Balas pesan warga secara langsung.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
          disabled={loadingConversations}
          aria-label="Muat ulang percakapan"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#475569] transition hover:bg-slate-50 disabled:opacity-50"
        >
          {loadingConversations ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="grid h-[600px] min-h-0 grid-cols-1 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm md:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col border-b border-[#E5E7EB] md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
            <h2 className="text-sm font-bold text-[#111827]">Percakapan</h2>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E4E8C]">
              {conversations.length}
            </span>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-[#F1F5F9] overflow-y-auto">
            {loadingConversations ? (
              <div className="flex h-full items-center justify-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat percakapan...
              </div>
            ) : loadError ? (
              <div className="p-5 text-center">
                <p className="text-xs text-[#64748B]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-3 text-xs font-semibold text-[#1E4E8C]"
                >
                  Coba lagi
                </button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                <MessageCircle className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-[#475569]">
                  Belum ada percakapan masuk
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                  Chat warga akan muncul di sini setelah mereka mengirim pesan.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => {
                const memberName = getConversationName(conversation, userId);
                const selected = selectedConversation?.id === conversation.id;
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setLoadingMessages(true);
                      setSelectedConversation(conversation);
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                      selected
                        ? "bg-blue-50/80"
                        : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-sm font-bold text-[#1E4E8C]">
                      {memberName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {memberName}
                        </p>
                        {conversation.last_message_at && (
                          <span className="shrink-0 text-[9px] text-[#94A3B8]">
                            {formatDateTime(conversation.last_message_at)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-[#64748B]">
                        {conversation.last_message ||
                          conversation.subject ||
                          "Mulai percakapan"}
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-0 flex-col bg-[#F8FAFC]">
          {selectedConversation ? (
            <>
              <div className="flex shrink-0 items-center gap-3 border-b border-[#E5E7EB] bg-white px-4 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-[#1E4E8C]">
                  {getConversationName(selectedConversation, userId)
                    .charAt(0)
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#111827]">
                    {getConversationName(selectedConversation, userId)}
                  </p>
                  <p className="truncate text-[11px] text-[#64748B]">
                    {selectedConversation.subject || "Chat warga"}
                  </p>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                {loadingMessages ? (
                  <div className="flex h-full items-center justify-center gap-2 text-xs text-[#64748B]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat pesan...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <MessageCircle className="h-9 w-9 text-slate-300" />
                    <p className="mt-2 text-xs font-semibold text-[#475569]">
                      Belum ada pesan
                    </p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      Balas percakapan ini untuk membantu warga.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => {
                      const isMine = message.sender_id === userId;
                      return (
                        <div
                          key={message.id}
                          className={`flex flex-col ${
                            isMine ? "items-end" : "items-start"
                          }`}
                        >
                          <span className="mb-1 px-1 text-[10px] font-medium text-[#94A3B8]">
                            {isMine ? "Admin" : "Warga"}
                          </span>
                          <div
                            className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? "rounded-br-md bg-[#122E53] text-white"
                                : "rounded-bl-md border border-[#E2E8F0] bg-white text-[#111827]"
                            }`}
                          >
                            {message.content}
                          </div>
                          <span className="mt-1 px-1 text-[10px] text-[#94A3B8]">
                            {formatDateTime(message.created_at)}
                          </span>
                        </div>
                      );
                    })}
                    <div ref={endRef} />
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="flex shrink-0 items-center gap-2 border-t border-[#E5E7EB] bg-white p-3"
              >
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Tulis balasan untuk warga..."
                  className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#122E53] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#122E53] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1B3D68] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Kirim
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center text-[#64748B]">
              <MessageCircle className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-[#475569]">
                Pilih percakapan
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Pilih pesan warga dari daftar untuk mulai membalas.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
