import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  computeNextChatPollDelayMs,
  parseSafeChatSegments,
} from "@/lib/chat-utils";

describe("Hybrid Chat utilities & anti-XSS rendering (TC136, TC142)", () => {
  it("TC136: extracts whitelisted internal routes safely while treating HTML/script tags as literal plain text", () => {
    const raw =
      'Bạn xem sản phẩm tại /products/son-kem-li-peach-butter-matte hoặc <script>alert("xss")</script> và /promotions nhé!';
    const segments = parseSafeChatSegments(raw);

    expect(segments.some((s) => s.type === "internal_link" && s.value === "/products/son-kem-li-peach-butter-matte")).toBe(true);
    expect(segments.some((s) => s.type === "internal_link" && s.value === "/promotions")).toBe(true);

    const { container } = render(
      <p>
        {segments.map((s, idx) =>
          s.type === "internal_link" ? (
            <a key={idx} href={s.value}>
              {s.value}
            </a>
          ) : (
            <React.Fragment key={idx}>{s.value}</React.Fragment>
          )
        )}
      </p>
    );

    // Zero <script> elements injected into DOM; rendered literally as text
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText(/<script>alert\("xss"\)<\/script>/)).toBeInTheDocument();
  });

  it("TC142: adaptive polling uses 4s open, 30s closed, pauses on hidden tab, and applies exponential backoff", () => {
    expect(
      computeNextChatPollDelayMs({
        isOpen: true,
        isHidden: false,
        consecutiveErrors: 0,
        hasActiveConversation: true,
      })
    ).toBe(4000);

    expect(
      computeNextChatPollDelayMs({
        isOpen: false,
        isHidden: false,
        consecutiveErrors: 0,
        hasActiveConversation: true,
      })
    ).toBe(30_000);

    expect(
      computeNextChatPollDelayMs({
        isOpen: true,
        isHidden: true,
        consecutiveErrors: 0,
        hasActiveConversation: true,
      })
    ).toBeNull();

    expect(
      computeNextChatPollDelayMs({
        isOpen: true,
        isHidden: false,
        consecutiveErrors: 2,
        hasActiveConversation: true,
      })
    ).toBe(8000);

    expect(
      computeNextChatPollDelayMs({
        isOpen: true,
        isHidden: false,
        consecutiveErrors: 5,
        hasActiveConversation: true,
      })
    ).toBeNull();
  });
});
