"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  HelpCircle,
  MessageCircle,
  Minimize2,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useUiOverlay } from "@/store/ui-overlay-context";
import {
  ApiError,
  closeChatConversation,
  createChatConversation,
  fetchChatFaqs,
  fetchChatMessages,
  fetchCustomerConversations,
  markChatRead,
  sendChatMessage,
} from "@/lib/api-client";
import {
  clearGuestChatSession,
  computeNextChatPollDelayMs,
  parseSafeChatSegments,
  readGuestChatSession,
  saveGuestChatSession,
} from "@/lib/chat-utils";
import { formatViDateTime } from "@/lib/formatters";
import type {
  ChatConversationSummary,
  ChatFAQItem,
  ChatMessageItem,
} from "@/types/api";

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

type WidgetTab = "faq" | "live";

export function ChatWidget() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isOverlayOpen } = useUiOverlay();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WidgetTab>("faq");
  const [faqs, setFaqs] = useState<ChatFAQItem[]>([]);
  const [selectedFaq, setSelectedFaq] = useState<ChatFAQItem | null>(null);

  const [conversation, setConversation] = useState<ChatConversationSummary | null>(null);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // New conversation creation inputs
  const [subject, setSubject] = useState("Hỗ trợ mua hàng LEMONADE.");
  const [guestDisplayName, setGuestDisplayName] = useState("");
  const [draftText, setDraftText] = useState("");
  const [sending, setSending] = useState(false);
  const [tokenLostNotice, setTokenLostNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  const pollTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);

  const isMobilePdp =
    Boolean(pathname?.startsWith("/products/")) && !pathname?.startsWith("/products/category/");
  const isCheckoutPage = pathname === "/checkout";

  useEffect(() => {
    if (!isOpen || faqs.length > 0) return;
    fetchChatFaqs()
      .then((res) => setFaqs(res.items ?? []))
      .catch(() => {});
  }, [isOpen, faqs.length]);

  const loadConversationHistory = useCallback(
    async (convId: string, token: string | null, cursor?: string | null) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const res = await fetchChatMessages(convId, {
          afterCursor: cursor,
          limit: 40,
          chatToken: token,
        });
        setConversation(res.conversation);
        setUnreadCount(res.unreadCount);
        setConsecutiveErrors(0);
        setMessages((prev) => {
          if (!cursor) return res.messages;
          const existingIds = new Set(prev.map((m) => m.id));
          const fresh = res.messages.filter((m) => !existingIds.has(m.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
        if (res.nextCursor) {
          setNextCursor(res.nextCursor);
        }
        if (isOpen && res.unreadCount > 0) {
          const lastId = res.messages[res.messages.length - 1]?.id;
          markChatRead(convId, lastId, token)
            .then(() => setUnreadCount(0))
            .catch(() => {});
        }
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearGuestChatSession();
          setGuestToken(null);
          setConversation(null);
          setMessages([]);
          setTokenLostNotice(
            "Phiên hỗ trợ trước đó đã hết hạn hoặc không còn khóa xác thực trên tab này. Bạn có thể tạo hội thoại mới an toàn bên dưới."
          );
        } else {
          setConsecutiveErrors((c) => c + 1);
        }
      } finally {
        inFlightRef.current = false;
      }
    },
    [isOpen]
  );

  // Restore active conversation on mount / auth change
  useEffect(() => {
    setTokenLostNotice(null);
    setErrorMsg(null);
    if (user) {
      fetchCustomerConversations()
        .then((res) => {
          const latest = res.items?.[0];
          if (latest) {
            setConversation(latest);
            setGuestToken(null);
            setUnreadCount(latest.unreadCount ?? 0);
            loadConversationHistory(latest.id, null, null);
          }
        })
        .catch(() => {});
      return;
    }

    const storedGuest = readGuestChatSession();
    if (storedGuest) {
      setGuestToken(storedGuest.guestChatToken);
      loadConversationHistory(storedGuest.conversationId, storedGuest.guestChatToken, null);
    } else {
      setConversation(null);
      setGuestToken(null);
      setMessages([]);
      setNextCursor(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Adaptive sequential polling (4s open, 30s closed, paused on hidden tab or 5 consecutive errors)
  useEffect(() => {
    const scheduleNext = () => {
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      const isHidden =
        typeof document !== "undefined" && document.visibilityState === "hidden";
      const delay = computeNextChatPollDelayMs({
        isOpen,
        isHidden,
        consecutiveErrors,
        hasActiveConversation: Boolean(conversation?.id),
      });
      if (delay === null || !conversation?.id) return;

      pollTimerRef.current = window.setTimeout(async () => {
        await loadConversationHistory(conversation.id, guestToken, nextCursor);
        scheduleNext();
      }, delay);
    };

    scheduleNext();
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && conversation?.id) {
        loadConversationHistory(conversation.id, guestToken, nextCursor).finally(scheduleNext);
      } else {
        scheduleNext();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isOpen, consecutiveErrors, conversation?.id, guestToken, nextCursor, loadConversationHistory]);

  useEffect(() => {
    if (isOpen && activeTab === "live") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, activeTab, messages.length]);

  // Hide widget when drawers/modals open or on checkout submit to avoid covering CTAs (TC142)
  if (isOverlayOpen || isCheckoutPage) {
    return null;
  }

  const handleStartOrSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftText.trim();
    if (!text || sending) return;

    setSending(true);
    setErrorMsg(null);
    const clientMessageId = uuidV4();

    if (!conversation) {
      try {
        const res = await createChatConversation({
          subject: subject.trim() || "Hỗ trợ LEMONADE.",
          initialMessage: text,
          clientMessageId,
          guestDisplayName: !user ? guestDisplayName.trim() || "Khách ghé thăm" : undefined,
        });
        setConversation(res.conversation);
        if (res.guestChatToken) {
          setGuestToken(res.guestChatToken);
          saveGuestChatSession(res.conversation.id, res.guestChatToken);
        }
        setMessages([{ ...res.initialMessage, localStatus: "sent" }]);
        setNextCursor(`${res.initialMessage.createdAt}_${res.initialMessage.id}`);
        setDraftText("");
        setTokenLostNotice(null);
      } catch (err) {
        setErrorMsg(
          err instanceof ApiError ? err.message : "Không thể tạo hội thoại lúc này."
        );
      } finally {
        setSending(false);
      }
      return;
    }

    const optimisticMsg: ChatMessageItem = {
      id: `temp-${clientMessageId}`,
      conversationId: conversation.id,
      senderType: user ? "CUSTOMER" : "GUEST",
      content: text,
      clientMessageId,
      createdAt: new Date().toISOString(),
      localStatus: "sending",
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setDraftText("");

    try {
      const res = await sendChatMessage(
        conversation.id,
        { content: text, clientMessageId },
        guestToken
      );
      setConversation(res.conversation);
      setMessages((prev) =>
        prev.map((m) =>
          m.clientMessageId === clientMessageId
            ? { ...res.message, localStatus: "sent" }
            : m
        )
      );
      setNextCursor(`${res.message.createdAt}_${res.message.id}`);
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.clientMessageId === clientMessageId ? { ...m, localStatus: "failed" } : m
        )
      );
      setErrorMsg(
        err instanceof ApiError ? err.message : "Gửi tin nhắn thất bại. Vui lòng thử lại."
      );
    } finally {
      setSending(false);
    }
  };

  const handleRetryFailedMsg = async (msg: ChatMessageItem) => {
    if (!conversation) return;
    try {
      const res = await sendChatMessage(
        conversation.id,
        { content: msg.content, clientMessageId: msg.clientMessageId },
        guestToken
      );
      setConversation(res.conversation);
      setMessages((prev) =>
        prev.map((m) =>
          m.clientMessageId === msg.clientMessageId
            ? { ...res.message, localStatus: "sent" }
            : m
        )
      );
      setErrorMsg(null);
    } catch {
      setErrorMsg("Chưa thể gửi lại tin nhắn.");
    }
  };

  const handleCloseConversation = async () => {
    if (!conversation) return;
    try {
      const res = await closeChatConversation(conversation.id, guestToken);
      setConversation(res.conversation);
      await loadConversationHistory(conversation.id, guestToken, null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Không thể đóng hội thoại.");
    }
  };

  const renderMessageContent = (raw: string) => {
    const segments = parseSafeChatSegments(raw);
    return segments.map((seg, idx) =>
      seg.type === "internal_link" ? (
        <Link
          key={idx}
          href={seg.value}
          onClick={() => setIsOpen(false)}
          className="underline font-semibold text-[#9A5138] hover:text-[#362720] break-all"
        >
          {seg.value}
        </Link>
      ) : (
        <React.Fragment key={idx}>{seg.value}</React.Fragment>
      )
    );
  };

  return (
    <div
      className={`fixed right-4 sm:right-5 z-45 ${
        isMobilePdp ? "bottom-24 md:bottom-5" : "bottom-5"
      }`}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở hộp hỗ trợ LEMONADE. Care"
          className="min-h-[48px] px-4 rounded-full bg-[#362720] text-[#FFF8EF] shadow-[0_8px_24px_rgba(54,39,32,0.22)] hover:bg-[#4A362C] border border-[#F5D78E]/50 flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-transform hover:scale-[1.02]"
        >
          <MessageCircle className="w-4 h-4 text-[#F5D78E]" aria-hidden="true" />
          <span>LEMONADE. Care</span>
          {unreadCount > 0 ? (
            <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#F5D78E] text-[#362720] text-[11px] font-bold tabular-nums">
              {unreadCount}
            </span>
          ) : null}
        </button>
      ) : (
        <section
          role="dialog"
          aria-label="Hỗ trợ trực tuyến LEMONADE. Care"
          className="w-[min(92vw,390px)] h-[min(78vh,560px)] rounded-2xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_18px_42px_rgba(54,39,32,0.2)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#362720] text-[#FFF8EF] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F5D78E]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold tracking-tight">LEMONADE. Care</h2>
              </div>
              <p className="text-[11px] text-[#EBDCCB] truncate">
                Phản hồi theo ca trực (FAQ 24/7 + Nhân viên hỗ trợ)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Thu gọn cửa sổ chat"
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#4A362C] cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-[#E8D9C8] bg-[#FFFFFF] shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("faq")}
              className={`min-h-[42px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                activeTab === "faq"
                  ? "border-[#362720] text-[#362720]"
                  : "border-transparent text-[#5F4B41]"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hỏi đáp nhanh (FAQ)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("live");
                if (conversation?.id && unreadCount > 0) {
                  markChatRead(conversation.id, undefined, guestToken)
                    .then(() => setUnreadCount(0))
                    .catch(() => {});
                }
              }}
              className={`min-h-[42px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                activeTab === "live"
                  ? "border-[#362720] text-[#362720]"
                  : "border-transparent text-[#5F4B41]"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Nhân viên hỗ trợ</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-[#C98064] text-[#FFF8EF] px-1.5 text-[10px] font-bold">
                  {unreadCount}
                </span>
              ) : null}
            </button>
          </div>

          {/* Body */}
          {activeTab === "faq" ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-3 text-xs text-[#362720]">
                Xin chào! Chọn một chủ đề bên dưới để xem câu trả lời ngay (không tạo yêu cầu chờ khi chưa cần).
              </div>

              <div className="flex flex-wrap gap-1.5">
                {faqs.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFaq(f)}
                    className={`px-3 py-1.5 rounded-full border text-left text-xs font-medium cursor-pointer transition-colors ${
                      selectedFaq?.id === f.id
                        ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                        : "bg-[#FFFFFF] text-[#362720] border-[#D8C3AE] hover:bg-[#FAF1E4]"
                    }`}
                  >
                    {f.question}
                  </button>
                ))}
              </div>

              {selectedFaq ? (
                <div className="rounded-xl bg-[#FFFFFF] border border-[#C98064] p-4 space-y-2.5 shadow-sm">
                  <p className="text-xs font-bold text-[#9A5138]">{selectedFaq.question}</p>
                  <p className="text-xs sm:text-sm text-[#362720] leading-relaxed">
                    {selectedFaq.answer}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedFaq.suggestedRoute ? (
                      <Link
                        href={selectedFaq.suggestedRoute}
                        onClick={() => setIsOpen(false)}
                        className="min-h-[34px] px-3 rounded-lg bg-[#F5D78E] text-[#362720] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <span>Mở trang liên quan</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setActiveTab("live")}
                      className="min-h-[34px] px-3 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold cursor-pointer"
                    >
                      Gặp nhân viên hỗ trợ
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {tokenLostNotice ? (
                <div className="mx-3 mt-3 rounded-lg bg-[#FDF3DF] border border-[#E9C47A] p-2.5 text-[11px] text-[#8C530A]">
                  {tokenLostNotice}
                </div>
              ) : null}

              {conversation ? (
                <div className="px-3.5 py-2 bg-[#FAF1E4] border-b border-[#E8D9C8] flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#362720] truncate">
                    {conversation.conversationCode} • {conversation.status}
                  </span>
                  {conversation.status !== "CLOSED" ? (
                    <button
                      type="button"
                      onClick={handleCloseConversation}
                      className="text-[#A62B2B] font-semibold hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                      <span>Đóng chat</span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {!conversation ? (
                  <div className="space-y-3 bg-[#FFFFFF] rounded-xl border border-[#E8D9C8] p-4 text-xs">
                    <p className="font-semibold text-[#362720]">
                      Bắt đầu cuộc trò chuyện với nhân viên LEMONADE. Care
                    </p>
                    <p className="text-[#5F4B41]">
                      Vui lòng không chia sẻ mật khẩu, OTP hoặc thông tin thẻ ngân hàng qua khung chat.
                    </p>
                    {!user ? (
                      <input
                        type="text"
                        value={guestDisplayName}
                        onChange={(e) => setGuestDisplayName(e.target.value)}
                        placeholder="Tên của bạn (tùy chọn)"
                        maxLength={80}
                        className="w-full h-10 rounded-lg px-3 text-xs border border-[#D8C3AE] bg-[#FFF8EF]"
                      />
                    ) : null}
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Chủ đề cần hỗ trợ"
                      maxLength={160}
                      className="w-full h-10 rounded-lg px-3 text-xs border border-[#D8C3AE] bg-[#FFF8EF]"
                    />
                  </div>
                ) : (
                  messages.map((m) => {
                    const isCustomerSide =
                      m.senderType === "CUSTOMER" || m.senderType === "GUEST";
                    const isSystem = m.senderType === "SYSTEM";

                    if (isSystem) {
                      return (
                        <p
                          key={m.id}
                          className="text-center text-[11px] text-[#5F4B41] italic py-1"
                        >
                          {m.content}
                        </p>
                      );
                    }

                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          isCustomerSide ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed break-words ${
                            isCustomerSide
                              ? "bg-[#362720] text-[#FFF8EF] rounded-br-sm"
                              : "bg-[#FFFFFF] border border-[#E8D9C8] text-[#362720] rounded-bl-sm"
                          }`}
                        >
                          {renderMessageContent(m.content)}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[#5F4B41]">
                          <span>{formatViDateTime(m.createdAt)}</span>
                          {m.localStatus === "sending" ? <span>• Đang gửi...</span> : null}
                          {m.localStatus === "failed" ? (
                            <button
                              type="button"
                              onClick={() => handleRetryFailedMsg(m)}
                              className="text-[#A62B2B] font-semibold underline cursor-pointer"
                            >
                              • Gửi lại
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}

                {consecutiveErrors >= 5 && conversation ? (
                  <div className="rounded-lg bg-[#FCECEC] border border-[#E8ACAC] p-2.5 text-center text-xs text-[#A62B2B]">
                    <p>Mất kết nối tạm thời với máy chủ chat.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setConsecutiveErrors(0);
                        loadConversationHistory(conversation.id, guestToken, nextCursor);
                      }}
                      className="mt-1 inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      <span>Thử kết nối lại</span>
                    </button>
                  </div>
                ) : null}

                <div ref={messagesEndRef} />
              </div>

              {errorMsg ? (
                <p className="px-3.5 pb-1 text-[11px] text-[#A62B2B] font-medium">{errorMsg}</p>
              ) : null}

              {/* Message Input */}
              <form
                onSubmit={handleStartOrSend}
                className="p-3 border-t border-[#E8D9C8] bg-[#FFFFFF] flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={
                    conversation?.status === "CLOSED"
                      ? "Gửi tin mới để mở lại hội thoại..."
                      : "Nhập nội dung cần hỗ trợ..."
                  }
                  maxLength={1000}
                  aria-label="Nhập tin nhắn hỗ trợ"
                  className="flex-1 min-w-0 h-10 rounded-lg px-3 text-xs sm:text-sm bg-[#FFF8EF] border border-[#D8C3AE]"
                />
                <button
                  type="submit"
                  disabled={sending || !draftText.trim()}
                  aria-label="Gửi tin nhắn"
                  className="w-10 h-10 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
