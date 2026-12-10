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
