"use client";

import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";

export interface SyncEventPayload {
  resource:
    | "chat"
    | "maintenance"
    | "pass"
    | "booking"
    | "service"
    | "invoice"
    | "file"
    | "workOrder"
    | "general";
  summary?: string;
  actorId?: string;
  buildingId?: string;
  sentAt: number;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let clientSingleton: SupabaseClient | null = null;
let sharedChannel: RealtimeChannel | null = null;
let channelSubscribed = false;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!clientSingleton) {
    clientSingleton = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    });
  }
  return clientSingleton;
}

export function subscribeRealtimeSync(
  onEvent: (payload: SyncEventPayload) => void,
  onStatus?: (connected: boolean) => void
): () => void {
  const client = getSupabaseBrowserClient();
  if (!client) {
    onStatus?.(false);
    return () => {};
  }

  const channel = client.channel("sora-bms-live", {
    config: { broadcast: { self: false } },
  });

  sharedChannel = channel;

  channel
    .on("broadcast", { event: "sync" }, ({ payload }) => {
      if (payload && typeof payload === "object") {
        onEvent(payload as SyncEventPayload);
      }
    })
    .subscribe((status) => {
      const connected = status === "SUBSCRIBED";
      channelSubscribed = connected;
      onStatus?.(connected);
    });

  return () => {
    if (sharedChannel === channel) {
      sharedChannel = null;
      channelSubscribed = false;
    }
    void client.removeChannel(channel);
  };
}

export async function broadcastSyncEvent(
  event: Omit<SyncEventPayload, "sentAt">
): Promise<void> {
  if (!sharedChannel || !channelSubscribed) return;
  try {
    await sharedChannel.send({
      type: "broadcast",
      event: "sync",
      payload: { ...event, sentAt: Date.now() } satisfies SyncEventPayload,
    });
  } catch {
    // Non-fatal: DB write already succeeded; fallback polling covers disconnected peers
  }
}
