type ConversationRequestResult<T> = { ok: true; value: T } | { ok: false };

// Supabase usually returns RPC errors, but transport failures can also reject.
// Normalize only thrown failures; callers still handle returned RPC errors.
export async function settleConversationRequest<T>(
  request: () => PromiseLike<T>,
): Promise<ConversationRequestResult<T>> {
  try {
    return { ok: true, value: await request() };
  } catch {
    return { ok: false };
  }
}

type ConversationAccessError = { code?: string; message?: string };

// The conversation RPCs explicitly reject revoked access. Do not treat a
// network error or a rate limit as evidence that a member lost access.
export function isConversationAccessDenied(error: ConversationAccessError | null | undefined): boolean {
  if (!error) return false;
  const message = error.message?.trim().toLowerCase();
  return (
    error.code === "42501" ||
    error.code === "PGRST301" ||
    error.code === "PGRST303" ||
    message === "authentication required" ||
    message === "conversation unavailable" ||
    message === "introduction unavailable" ||
    message === "introduction preview unavailable"
  );
}
