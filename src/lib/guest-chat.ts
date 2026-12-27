"use client";

/**
 * Client-side guest chat persistence.
 *
 * Guest conversations are stored in localStorage under a key that includes the
 * guest session id, so two different guest sessions on the same browser can
 * never read each other's conversations. The matching httpOnly cookie lets the
 * server verify ownership of the session on protected requests.
 */

export interface GuestMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface GuestConversation {
  id: string;
  characterId: string;
  guestSessionId: string;
  messages: GuestMessage[];
  startedAt: string;
  updatedAt: string;
}

const SESSION_KEY = "fable.guest.session";
const CHATS_PREFIX = "fable.guest.chats.";

const HIDDEN_CHARACTERS_PREFIX = "fable.hidden.characters.";

function hiddenCharactersKey(scope: string): string {
  return `${HIDDEN_CHARACTERS_PREFIX}${scope}`;
}

/** Load hidden character IDs for a guest session or authenticated browser. */
export function listHiddenCharacterIds(scope: string): string[] {
  if (typeof window === "undefined" || !scope) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(hiddenCharactersKey(scope));

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return Array.from(
      new Set(parsed.filter((id): id is string => typeof id === "string")),
    );
  } catch {
    return [];
  }
}

/** Persist hidden character IDs without modifying any conversations. */
export function saveHiddenCharacterIds(
  scope: string,
  characterIds: string[],
): void {
  if (typeof window === "undefined" || !scope) {
    return;
  }

  try {
    window.localStorage.setItem(
      hiddenCharactersKey(scope),
      JSON.stringify(Array.from(new Set(characterIds))),
    );
  } catch {
    // Storage may be unavailable (private mode / quota).
  }
}

const cookiePromises = new Map<string, Promise<boolean>>();

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function isValidSessionId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 8 &&
    value.length <= 80 &&
    /^[A-Za-z0-9._-]+$/.test(value)
  );
}

/** Read the guest session id from localStorage, creating one if needed. */
export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  try {
    const existing = window.localStorage.getItem(SESSION_KEY);

    if (isValidSessionId(existing)) {
      return existing;
    }

    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    window.localStorage.setItem(SESSION_KEY, created);

    return created;
  } catch {
    return "";
  }
}

/**
 * Ensure the httpOnly guest cookie matches the localStorage session id.
 * Cached per session so it is only requested once per session.
 */
export function ensureGuestCookie(sessionId: string): Promise<boolean> {
  if (!sessionId || typeof window === "undefined") {
    return Promise.resolve(false);
  }

  const cached = cookiePromises.get(sessionId);

  if (cached) {
    return cached;
  }

  const promise = (async () => {
    try {
      const response = await fetch("/api/guest/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      return response.ok;
    } catch {
      return false;
    }
  })();

  cookiePromises.set(sessionId, promise);

  return promise;
}

function chatsKey(sessionId: string): string {
  return `${CHATS_PREFIX}${sessionId}`;
}

function isConversation(
  value: unknown,
  sessionId: string,
): value is GuestConversation {
  if (!value || typeof value !== "object") {
    return false;
  }

  const conv = value as Partial<GuestConversation>;

  return (
    typeof conv.id === "string" &&
    typeof conv.characterId === "string" &&
    conv.guestSessionId === sessionId &&
    Array.isArray(conv.messages)
  );
}

/** List all guest conversations that belong to this session. */
export function listGuestConversations(
  sessionId: string,
): GuestConversation[] {
  if (typeof window === "undefined" || !sessionId) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(chatsKey(sessionId));

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is GuestConversation =>
        isConversation(item, sessionId),
    );
  } catch {
    return [];
  }
}

/** Get one guest conversation by id, only if owned by this session. */
export function getGuestConversation(
  sessionId: string,
  conversationId: string,
): GuestConversation | null {
  return (
    listGuestConversations(sessionId).find(
      (conv) => conv.id === conversationId,
    ) ?? null
  );
}

function persistAll(
  sessionId: string,
  conversations: GuestConversation[],
): void {
  if (typeof window === "undefined" || !sessionId) {
    return;
  }

  try {
    window.localStorage.setItem(
      chatsKey(sessionId),
      JSON.stringify(conversations),
    );
  } catch {
    // Storage may be unavailable (private mode / quota); chat continues in memory.
  }
}

/** Insert or replace a guest conversation. */
export function saveGuestConversation(
  sessionId: string,
  conversation: GuestConversation,
): void {
  if (!sessionId || conversation.guestSessionId !== sessionId) {
    return;
  }

  const conversations = listGuestConversations(sessionId).filter(
    (conv) => conv.id !== conversation.id,
  );

  conversations.unshift(conversation);
  persistAll(sessionId, conversations);
}

/** Create a fresh, empty guest conversation for a character. */
export function createGuestConversation(
  sessionId: string,
  characterId: string,
): GuestConversation {
  const now = new Date().toISOString();

  const conversation: GuestConversation = {
    id: createId("chat"),
    characterId,
    guestSessionId: sessionId,
    messages: [],
    startedAt: now,
    updatedAt: now,
  };

  saveGuestConversation(sessionId, conversation);

  return conversation;
}

/**
 * Replace the opening assistant greeting in a guest conversation.
 *
 * This is used when the AI generates a replacement greeting. It never
 * creates a user message and never adds a second opening greeting.
 */
export function replaceGuestOpeningGreeting(
  sessionId: string,
  conversationId: string,
  greeting: GuestMessage,
): GuestConversation | null {
  if (
    greeting.role !== "assistant" ||
    !greeting.content.trim()
  ) {
    return null;
  }

  const conversation = getGuestConversation(
    sessionId,
    conversationId,
  );

  if (!conversation) {
    return null;
  }

  const firstUserIndex = conversation.messages.findIndex(
    (message) => message.role === "user",
  );

  const beforeFirstUser =
    firstUserIndex === -1
      ? conversation.messages
      : conversation.messages.slice(0, firstUserIndex);

  const existingGreetingIndex = beforeFirstUser.findIndex(
    (message) => message.role === "assistant",
  );

  let nextMessages: GuestMessage[];

  if (existingGreetingIndex >= 0) {
    nextMessages = [...conversation.messages];

    nextMessages[existingGreetingIndex] = greeting;
  } else {
    nextMessages = [greeting, ...conversation.messages];
  }

  const updatedConversation: GuestConversation = {
    ...conversation,
    messages: nextMessages,
    updatedAt: new Date().toISOString(),
  };

  saveGuestConversation(sessionId, updatedConversation);

  return updatedConversation;
}

/** Delete a guest conversation owned by this session. */
export function deleteGuestConversation(
  sessionId: string,
  conversationId: string,
): void {
  persistAll(
    sessionId,
    listGuestConversations(sessionId).filter(
      (conv) => conv.id !== conversationId,
    ),
  );
}

/** Remove all local guest chat data (used after a successful migration). */
export function clearGuestChatData(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const sessionId = window.localStorage.getItem(SESSION_KEY);

    if (sessionId) {
      window.localStorage.removeItem(chatsKey(sessionId));
    }
  } catch {
    // Ignore storage failures.
  }
}