"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, MessageCircle, Plus, Send, Trash2, X } from "lucide-react";
import {
  ApiError,
  createAdminQuickReply,
  deleteAdminQuickReply,
  fetchAdminChatConversations,
  fetchAdminChatMessages,
  fetchAdminQuickReplies,
  markAdminChatRead,
  replyAdminChat,
  updateAdminChatStatus,
} from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import type {
  ChatConversationSummary,
  ChatMessageItem,
  ConversationStatus,
  QuickReplyItem,
} from "@/types/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

function uuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function AdminSupportPanel() {
  const [statusFilter, setStatusFilter] = useState<ConversationStatus | "">("");
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [activeConv, setActiveConv] = useState<ChatConversationSummary | null>(null);
  const [customerOrders, setCustomerOrders] = useState<
    Array<{
      orderCode: string;
      orderStatus: string;
      paymentStatus: string;
      totalAmount: number;
      createdAt: string;
    }>
  >([]);
  const [quickReplies, setQuickReplies] = useState<QuickReplyItem[]>([]);

  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [qrTitle, setQrTitle] = useState("");
  const [qrContent, setQrContent] = useState("");
  const [showQrForm, setShowQrForm] = useState(false);

  const loadInbox = useCallback(async () => {
    try {
      const [cRes, qRes] = await Promise.all([
        fetchAdminChatConversations({ status: statusFilter }),
        fetchAdminQuickReplies(),
      ]);
      setConversations(cRes.items ?? []);
      setQuickReplies(qRes.items ?? []);
    } catch {
      // Handled gracefully
    }
  }, [statusFilter]);

  const loadThread = useCallback(async (convId: string) => {
    try {
      const res = await fetchAdminChatMessages(convId);
      setActiveConv(res.conversation);
      setMessages(res.messages ?? []);
      setCustomerOrders(res.customerOrders ?? []);
      await markAdminChatRead(convId);
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không tải được tin nhắn hội thoại.",
      });
    }
  }, []);

  useEffect(() => {
    loadInbox();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadInbox();
        if (selectedId) loadThread(selectedId);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [loadInbox, loadThread, selectedId]);

  const handleSelectConv = async (id: string) => {
    setSelectedId(id);
    setMsg(null);
    await loadThread(id);
    await loadInbox();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim() || sending) return;
    setSending(true);
    setMsg(null);
    try {
      await replyAdminChat(selectedId, {
        content: replyText.trim(),
        clientMessageId: uuidV4(),
      });
      setReplyText("");
      await Promise.all([loadThread(selectedId), loadInbox()]);
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không gửi được phản hồi.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (status: "OPEN" | "RESOLVED" | "CLOSED") => {
    if (!selectedId) return;
    setMsg(null);
    try {
      await updateAdminChatStatus(selectedId, status);
      setMsg({ tone: "success", text: `Đã cập nhật trạng thái hội thoại sang ${status}.` });
      await Promise.all([loadThread(selectedId), loadInbox()]);
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không đổi được trạng thái.",
      });
    }
  };

  const handleCreateQuickReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrTitle.trim() || !qrContent.trim()) return;
    try {
      await createAdminQuickReply({ title: qrTitle.trim(), content: qrContent.trim() });
      setQrTitle("");
      setQrContent("");
      setShowQrForm(false);
      await loadInbox();
    } catch {
      setMsg({ tone: "error", text: "Không thêm được câu trả lời nhanh." });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#362720]">
            Hỗ trợ khách hàng (LEMONADE. Care)
          </h2>
          <p className="text-xs text-[#5F4B41]">
            Phản hồi hội thoại của Khách vãng lai &amp; Thành viên, sử dụng câu trả lời nhanh và xem đơn liên quan.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ConversationStatus | "")}
          aria-label="Lọc trạng thái hội thoại"
          className="h-10 rounded-lg px-3 text-xs font-semibold bg-[#FFFFFF] border border-[#D8C3AE]"
        >
          <option value="">Tất cả hội thoại</option>
          <option value="WAITING_SUPPORT">Chờ hỗ trợ</option>
          <option value="OPEN">Đang trao đổi</option>
          <option value="RESOLVED">Đã xử lý</option>
          <option value="CLOSED">Đã đóng</option>
        </select>
      </div>

      {msg ? <StatusBanner tone={msg.tone} message={msg.text} /> : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[460px]">
        {/* Left Inbox List */}
        <div className="lg:col-span-4 rounded-xl border border-[#E8D9C8] bg-[#FAF1E4]/50 divide-y divide-[#E8D9C8] overflow-y-auto max-h-[540px]">
          {conversations.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#5F4B41]">Chưa có hội thoại nào.</p>
          ) : (
            conversations.map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectConv(c.id)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                    active ? "bg-[#FFFFFF] border-l-4 border-[#362720]" : "hover:bg-[#FFFFFF]/75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#362720] truncate">
                      {c.customerName} {c.isGuest ? "(Khách)" : ""}
                    </span>
                    {(c.unreadAdminCount ?? 0) > 0 ? (
                      <span className="rounded-full bg-[#C98064] text-[#FFF8EF] px-2 py-0.5 text-[10px] font-bold">
                        {c.unreadAdminCount}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] font-semibold text-[#9A5138] mt-0.5 truncate">
                    {c.subject} • {c.status}
                  </p>
                  <p className="text-xs text-[#5F4B41] line-clamp-1 mt-1">
                    {c.lastMessagePreview}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Right Conversation Detail */}
        <div className="lg:col-span-8 rounded-xl border border-[#E8D9C8] bg-[#FFFFFF] flex flex-col overflow-hidden">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#5F4B41]">
              <MessageCircle className="w-8 h-8 text-[#9A5138] mb-2" aria-hidden="true" />
              <p className="text-sm font-medium">Chọn một hội thoại bên trái để xem và phản hồi.</p>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-[#E8D9C8] bg-[#FAF1E4] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#362720]">
                    {activeConv.customerName} — {activeConv.conversationCode}
                  </p>
                  <p className="text-xs text-[#5F4B41]">
                    {activeConv.subject} • Trạng thái: <strong>{activeConv.status}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeConv.status !== "RESOLVED" && activeConv.status !== "CLOSED" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("RESOLVED")}
                      className="min-h-[34px] px-3 rounded-lg bg-[#1E6B47] text-[#FFF8EF] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đã xử lý</span>
                    </button>
                  ) : null}
                  {activeConv.status !== "CLOSED" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("CLOSED")}
                      className="min-h-[34px] px-3 rounded-lg border border-[#A62B2B] text-[#A62B2B] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đóng</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("OPEN")}
                      className="min-h-[34px] px-3 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold cursor-pointer"
                    >
                      Mở lại hội thoại
                    </button>
                  )}
                </div>
              </div>

              {customerOrders.length > 0 ? (
                <div className="px-4 py-2 bg-[#FFF8EF] border-b border-[#E8D9C8] flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[#9A5138]">Đơn hàng gần nhất:</span>
                  {customerOrders.map((o) => (
                    <span
                      key={o.orderCode}
                      className="rounded bg-[#FFFFFF] border border-[#D8C3AE] px-2 py-0.5 font-mono"
                    >
                      {o.orderCode} ({o.orderStatus} • {formatVnd(o.totalAmount)})
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[320px]">
                {messages.map((m) => {
                  const isAdmin = m.senderType === "ADMIN";
                  const isSystem = m.senderType === "SYSTEM";
                  if (isSystem) {
                    return (
                      <p key={m.id} className="text-center text-[11px] text-[#5F4B41] italic">
                        {m.content}
                      </p>
                    );
                  }
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                          isAdmin
                            ? "bg-[#362720] text-[#FFF8EF]"
                            : "bg-[#FAF1E4] text-[#362720] border border-[#E8D9C8]"
                        }`}
                      >
                        {m.content}
                      </div>
                      <span className="text-[10px] text-[#5F4B41] mt-0.5">
                        {m.senderType} • {formatViDateTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Quick Replies Strip */}
              <div className="px-4 py-2 border-t border-[#E8D9C8] bg-[#FAF1E4]/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#9A5138]">Mẫu trả lời nhanh:</span>
                  <button
                    type="button"
                    onClick={() => setShowQrForm((v) => !v)}
                    className="text-[11px] font-semibold text-[#362720] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Thêm mẫu</span>
                  </button>
                </div>

                {showQrForm ? (
                  <form onSubmit={handleCreateQuickReply} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      value={qrTitle}
                      onChange={(e) => setQrTitle(e.target.value)}
                      placeholder="Tên mẫu"
                      className="h-9 px-2.5 rounded border border-[#D8C3AE] text-xs bg-[#FFFFFF]"
                    />
                    <input
                      type="text"
                      required
                      value={qrContent}
                      onChange={(e) => setQrContent(e.target.value)}
                      placeholder="Nội dung mẫu..."
                      className="flex-1 h-9 px-2.5 rounded border border-[#D8C3AE] text-xs bg-[#FFFFFF]"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3 rounded bg-[#362720] text-[#FFF8EF] text-xs font-semibold cursor-pointer"
                    >
                      Lưu
                    </button>
                  </form>
                ) : null}

                <div className="flex flex-wrap gap-1.5">
                  {quickReplies.map((qr) => (
                    <div
                      key={qr.id}
                      className="inline-flex items-center rounded-full bg-[#FFFFFF] border border-[#D8C3AE] text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => setReplyText(qr.content)}
                        className="px-2.5 py-1 font-medium text-[#362720] hover:text-[#9A5138] cursor-pointer"
                      >
                        {qr.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAdminQuickReply(qr.id).then(loadInbox)}
                        aria-label={`Xóa mẫu ${qr.title}`}
                        className="pr-2 text-[#5F4B41] hover:text-[#A62B2B] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSendReply} className="p-3 border-t border-[#E8D9C8] flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  disabled={activeConv.status === "CLOSED" || sending}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    activeConv.status === "CLOSED"
                      ? "Hội thoại đã đóng — bấm Mở lại để trả lời"
                      : "Nhập nội dung phản hồi khách hàng..."
                  }
                  maxLength={1000}
                  className="flex-1 h-10 rounded-lg px-3 text-xs sm:text-sm bg-[#FFF8EF] border border-[#D8C3AE]"
                />
                <button
                  type="submit"
                  disabled={activeConv.status === "CLOSED" || sending || !replyText.trim()}
                  className="min-h-[40px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gửi</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
