"use client";

import React, { useEffect, useState } from "react";
import { Send, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenChatPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConv, setSelectedConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setUserId(user.id);

      const { data } = await supabase
        .from("conversations")
        .select("*, conversation_members(user_id, profiles(full_name))")
        .order("last_message_at", { ascending: false });
      if (data) {
        setConversations(data);
        if (data[0]) selectConversation(data[0]);
      }
    };
    load();
  }, []);

  const selectConversation = async (conv: any) => {
    setSelectedConv(conv);
    const supabase = createClient();
    const { data } = await supabase
      .from("messages")
      .select("*, profiles(full_name)")
      .eq("conversation_id", conv.id)
      .order("created_at", { ascending: true });
    if (data) setMessages(data);
  };

  useEffect(() => {
    if (!selectedConv) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`admin-chat-${selectedConv.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selectedConv.id}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConv?.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedConv || !userId) return;
    const content = input.trim();
    setInput("");
    const supabase = createClient();
    const { error } = await supabase.from("messages").insert({
      conversation_id: selectedConv.id,
      sender_id: userId,
      content,
    });
    if (error) {
      showToast("Gagal mengirim pesan", "error");
      return;
    }
    await supabase
      .from("conversations")
      .update({
        last_message: content,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", selectedConv.id);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">
          Manajemen Chat Layanan
        </h1>
        <p className="text-sm text-[#64748B]">
          Balas pesan warga dan penjual secara langsung (real-time).
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[540px]">
        {/* Conversation List */}
        <div className="border-r border-[#E5E7EB] overflow-y-auto divide-y divide-[#E5E7EB]">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Belum ada percakapan masuk.
            </div>
          ) : (
            conversations.map((c) => {
              const memberName =
                c.conversation_members?.[0]?.profiles?.full_name || "Warga Desa";
              return (
                <button
                  key={c.id}
                  onClick={() => selectConversation(c)}
                  className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${
                    selectedConv?.id === c.id ? "bg-blue-50/50" : ""
                  }`}
                >
                  <p className="text-sm font-bold text-[#111827]">
                    {memberName}
                  </p>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">
                    {c.last_message || c.subject}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Message Area */}
        <div className="md:col-span-2 flex flex-col bg-[#F8FAFC]">
          {selectedConv ? (
            <>
              <div className="p-4 bg-white border-b border-[#E5E7EB]">
                <p className="text-sm font-bold text-[#111827]">
                  {selectedConv.conversation_members?.[0]?.profiles?.full_name ||
                    "Percakapan Warga"}
                </p>
                <p className="text-xs text-[#64748B]">{selectedConv.subject}</p>
              </div>
              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {messages.map((m) => {
                  const isMine = m.sender_id === userId;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                          isMine
                            ? "bg-[#122E53] text-white"
                            : "bg-white border border-[#E5E7EB] text-[#111827]"
                        }`}
                      >
                        {m.content}
                      </div>
                      <span className="text-[10px] text-[#64748B] mt-1">
                        {formatDateTime(m.created_at)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={handleSend}
                className="p-3 bg-white border-t border-[#E5E7EB] flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Tulis balasan untuk warga..."
                  className="flex-1 px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#122E53]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#122E53] text-white rounded-xl text-sm font-semibold flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Kirim
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#64748B]">
              <MessageCircle className="w-10 h-10 mb-2 text-slate-300" />
              <p className="text-sm">Pilih percakapan di sebelah kiri</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
