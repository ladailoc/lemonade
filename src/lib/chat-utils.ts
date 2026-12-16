export interface ParsedChatSegment {
  type: "text" | "internal_link";
  value: string;
}

const INTERNAL_ROUTE_REGEX = /(\/(?:products(?:\/category)?\/[a-z0-9-]+|promotions|track-order|cart|contact|policies\/[a-z-]+))/g;

/**
 * Safely splits plain-text chat content into literal text segments and whitelisted
 * internal storefront routes without ever evaluating raw HTML (TC136).
 */
export function parseSafeChatSegments(raw: string): ParsedChatSegment[] {
  const segments: ParsedChatSegment[] = [];
  let lastIdx = 0;

  for (const match of raw.matchAll(INTERNAL_ROUTE_REGEX)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIdx) {
      segments.push({ type: "text", value: raw.slice(lastIdx, matchIndex) });
    }
    segments.push({ type: "internal_link", value: match[0] });
    lastIdx = matchIndex + match[0].length;
  }

  if (lastIdx < raw.length) {
    segments.push({ type: "text", value: raw.slice(lastIdx) });
  }
  return segments;
}

const GUEST_CHAT_ID_KEY = "lemonade_guest_chat_id";
const GUEST_CHAT_TOKEN_KEY = "lemonade_guest_chat_token";

export function readGuestChatSession(): {
  conversationId: string;
  guestChatToken: string;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const conversationId = window.sessionStorage.getItem(GUEST_CHAT_ID_KEY)?.trim() || "";
    const guestChatToken = window.sessionStorage.getItem(GUEST_CHAT_TOKEN_KEY)?.trim() || "";
    if (!conversationId || !guestChatToken) return null;
    return { conversationId, guestChatToken };
  } catch {
    return null;
  }
}

export function saveGuestChatSession(conversationId: string, guestChatToken: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(GUEST_CHAT_ID_KEY, conversationId);
    window.sessionStorage.setItem(GUEST_CHAT_TOKEN_KEY, guestChatToken);
  } catch {
    // Ignore storage errors gracefully
  }
}

export function clearGuestChatSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(GUEST_CHAT_ID_KEY);
    window.sessionStorage.removeItem(GUEST_CHAT_TOKEN_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

export function computeNextChatPollDelayMs(params: {
  isOpen: boolean;
  isHidden: boolean;
  consecutiveErrors: number;
  hasActiveConversation: boolean;
}): number | null {
  if (params.isHidden || !params.hasActiveConversation) {
    return null;
  }
  if (params.consecutiveErrors >= 5) {
    return null;
  }
  if (params.consecutiveErrors > 0) {
    return Math.min(30_000, 4000 * 2 ** (params.consecutiveErrors - 1));
  }
  return params.isOpen ? 4000 : 30_000;
}
