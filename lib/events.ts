import type { EventCategory } from "./events-catalogue";

// Fire-and-forget analytics emit. Never throws: telemetry must not break the
// user action that triggered it (log_event also swallows DB errors server-side).
type RpcClient = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<unknown> };

export async function logEvent(
  db: RpcClient,
  category: EventCategory,
  event: string,
  subject?: string | null,
  props?: Record<string, unknown>,
): Promise<void> {
  try {
    await db.rpc("log_event", {
      p_category: category,
      p_event: event,
      p_subject: subject ?? null,
      p_props: props ?? {},
    });
  } catch {
    // ignore
  }
}
