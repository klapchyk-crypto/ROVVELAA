import { getPgAdmin } from "./pg-admin";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "./supabase-admin";

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushDispatchResult {
  delivered: boolean;
  pushStatus: "sent" | "unconfigured" | "not_applicable" | "failed";
  sentCount: number;
  removedStale: number;
  note: string;
}

export function getVapidConfig(): {
  configured: boolean;
  publicKey: string | null;
  privateKey: string | null;
  subject: string;
} {
  const publicKey =
    process.env["VAPID_PUBLIC_KEY"]?.trim() ||
    process.env["VITE_VAPID_PUBLIC_KEY"]?.trim() ||
    null;
  const privateKey = process.env["VAPID_PRIVATE_KEY"]?.trim() || null;
  const subject = process.env["VAPID_SUBJECT"]?.trim() || "mailto:noreply@rovvela.com";
  return {
    configured: Boolean(publicKey && privateKey),
    publicKey,
    privateKey,
    subject,
  };
}

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);

const ALLOWED_PUSH_SUFFIXES = [
  ".push.apple.com",
  ".notify.windows.com",
  ".wns.windows.com",
  ".push.services.mozilla.com",
  ".push.samsungosp.com",
  ".push.opera.com",
];

function isAllowedWebPushHost(host: string): boolean {
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;
  return ALLOWED_PUSH_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

export function validatePushEndpoint(endpoint: string): string | null {
  const trimmed = String(endpoint ?? "").trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== "443") return null;
    const host = parsed.hostname.toLowerCase();
    // Block IP literals (IPv4/IPv6), loopback, private, CGNAT, link-local, and local hostnames
    if (
      !host ||
      host.includes(":") ||
      host.startsWith("[") ||
      /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^127\./.test(host) ||
      /^0\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)
    ) {
      return null;
    }
    if (!isAllowedWebPushHost(host)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeRelativePushUrl(rawUrl: string | undefined): string {
  const clean = String(rawUrl ?? "").trim();
  if (!clean || !clean.startsWith("/") || clean.startsWith("//") || /[\r\n]/.test(clean)) {
    return "/account/notifications";
  }
  return clean.slice(0, 300);
}

export async function savePushSubscription(params: {
  userAuthUid: string;
  userId: string;
  subscription: PushSubscriptionPayload;
  userAgent?: string;
}): Promise<{ ok: boolean; persisted: boolean; error?: string }> {
  const validEndpoint = validatePushEndpoint(params.subscription.endpoint);
  const p256dh = String(params.subscription.keys?.p256dh ?? "").trim();
  const auth = String(params.subscription.keys?.auth ?? "").trim();
  if (!validEndpoint || p256dh.length < 16 || auth.length < 8) {
    return { ok: false, persisted: false, error: "Некоректні параметри підписки Web Push" };
  }

  const ua = String(params.userAgent ?? "").slice(0, 300);

  try {
    if (isSupabaseServerConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("push_subscriptions").upsert(
          {
            user_auth_uid: params.userAuthUid,
            user_id: params.userId,
            endpoint: validEndpoint,
            p256dh,
            auth,
            user_agent: ua,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "endpoint" },
        );
        if (error) {
          if (/does not exist|schema cache|relation/i.test(error.message)) {
            return { ok: true, persisted: false };
          }
          return { ok: false, persisted: false, error: error.message };
        }
        return { ok: true, persisted: true };
      }
    }

    const sql = getPgAdmin();
    if (sql) {
      await sql`
        insert into public.push_subscriptions (user_auth_uid, user_id, endpoint, p256dh, auth, user_agent, updated_at)
        values (${params.userAuthUid}::uuid, ${params.userId}, ${validEndpoint}, ${p256dh}, ${auth}, ${ua}, now())
        on conflict (endpoint) do update set
          user_auth_uid = excluded.user_auth_uid,
          user_id = excluded.user_id,
          p256dh = excluded.p256dh,
          auth = excluded.auth,
          user_agent = excluded.user_agent,
          updated_at = now()
      `;
      return { ok: true, persisted: true };
    }

    return { ok: true, persisted: false };
  } catch (err) {
    return {
      ok: false,
      persisted: false,
      error: err instanceof Error ? err.message : "Помилка збереження push-підписки",
    };
  }
}

export async function removePushSubscription(params: {
  userAuthUid: string;
  endpoint: string;
}): Promise<{ ok: boolean }> {
  const validEndpoint = validatePushEndpoint(params.endpoint);
  if (!validEndpoint) return { ok: true };
  try {
    if (isSupabaseServerConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb
          .from("push_subscriptions")
          .delete()
          .eq("user_auth_uid", params.userAuthUid)
          .eq("endpoint", validEndpoint);
        return { ok: true };
      }
    }
    const sql = getPgAdmin();
    if (sql) {
      await sql`
        delete from public.push_subscriptions
        where user_auth_uid = ${params.userAuthUid}::uuid and endpoint = ${validEndpoint}
      `;
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

async function listUserPushSubscriptions(
  targetUserId: string,
  targetUserUid?: string,
): Promise<Array<{ id?: string; endpoint: string; p256dh: string; auth: string }>> {
  const cleanUserId = SAFE_ID_RE.test(targetUserId) ? targetUserId : "";
  const cleanUserUid = targetUserUid && SAFE_ID_RE.test(targetUserUid) ? targetUserUid : undefined;
  if (!cleanUserId && !cleanUserUid) return [];

  try {
    if (isSupabaseServerConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const query = sb
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth");
        const { data, error } =
          cleanUserId && cleanUserUid
            ? await query.or(`user_id.eq.${cleanUserId},user_auth_uid.eq.${cleanUserUid}`)
            : cleanUserId
              ? await query.eq("user_id", cleanUserId)
              : await query.eq("user_auth_uid", cleanUserUid!);
        if (error || !data) return [];
        return data.map((row) => ({
          id: String(row["id"] ?? ""),
          endpoint: String(row["endpoint"] ?? ""),
          p256dh: String(row["p256dh"] ?? ""),
          auth: String(row["auth"] ?? ""),
        }));
      }
    }

    const sql = getPgAdmin();
    if (sql) {
      const rows = targetUserUid
        ? await sql<Array<{ id: string; endpoint: string; p256dh: string; auth: string }>>`
            select id::text, endpoint, p256dh, auth
            from public.push_subscriptions
            where user_id = ${targetUserId} or user_auth_uid::text = ${targetUserUid}
          `
        : await sql<Array<{ id: string; endpoint: string; p256dh: string; auth: string }>>`
            select id::text, endpoint, p256dh, auth
            from public.push_subscriptions
            where user_id = ${targetUserId}
          `;
      return rows;
    }
  } catch {
    return [];
  }
  return [];
}

async function deleteStaleEndpoints(endpoints: string[]): Promise<void> {
  if (endpoints.length === 0) return;
  try {
    if (isSupabaseServerConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb.from("push_subscriptions").delete().in("endpoint", endpoints);
        return;
      }
    }
    const sql = getPgAdmin();
    if (sql) {
      await sql`delete from public.push_subscriptions where endpoint = any(${endpoints}::text[])`;
    }
  } catch {
    // non-fatal cleanup
  }
}

export async function dispatchWebPushNotification(params: {
  targetUserId: string;
  targetUserUid?: string;
  title: string;
  body: string;
  url: string;
  tag?: string;
  bookingId?: string;
}): Promise<PushDispatchResult> {
  const vapid = getVapidConfig();
  if (!vapid.configured || !vapid.publicKey || !vapid.privateKey) {
    return {
      delivered: false,
      pushStatus: "unconfigured",
      sentCount: 0,
      removedStale: 0,
      note: "Серверні VAPID-ключі не налаштовані (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY).",
    };
  }

  const subs = await listUserPushSubscriptions(params.targetUserId, params.targetUserUid);
  if (subs.length === 0) {
    return {
      delivered: false,
      pushStatus: "not_applicable",
      sentCount: 0,
      removedStale: 0,
      note: "Користувач не має активних Web Push підписок.",
    };
  }

  try {
    const webpushMod = await import("web-push");
    const webpush = webpushMod.default ?? webpushMod;
    webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

    const payload = JSON.stringify({
      title: params.title.slice(0, 140),
      body: params.body.slice(0, 400),
      url: sanitizeRelativePushUrl(params.url),
      tag: (params.tag || `rovvela-${params.bookingId || "notice"}`).slice(0, 120),
      bookingId: params.bookingId ?? null,
    });

    let sentCount = 0;
    const staleEndpoints: string[] = [];

    await Promise.all(
      subs.map(async (sub) => {
        const validEndpoint = validatePushEndpoint(sub.endpoint);
        if (!validEndpoint) return;
        try {
          await webpush.sendNotification(
            {
              endpoint: validEndpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
            { TTL: 86_400 },
          );
          sentCount += 1;
        } catch (err) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: unknown }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            staleEndpoints.push(validEndpoint);
          }
        }
      }),
    );

    if (staleEndpoints.length > 0) {
      await deleteStaleEndpoints(staleEndpoints);
    }

    return {
      delivered: sentCount > 0,
      pushStatus: sentCount > 0 ? "sent" : "failed",
      sentCount,
      removedStale: staleEndpoints.length,
      note:
        sentCount > 0
          ? `Web Push надіслано на ${sentCount} пристр.`
          : "Не вдалося доставити Web Push на активні підписки.",
    };
  } catch (err) {
    return {
      delivered: false,
      pushStatus: "failed",
      sentCount: 0,
      removedStale: 0,
      note: err instanceof Error ? err.message : "Помилка відправки Web Push",
    };
  }
}

const AUTOMATION_PUSH_EVENTS = [
  "checkin_day_prompt",
  "checkin_reminder",
  "stay_confirmation_request",
  "stay_confirmation_reminder",
  "stay_needs_review",
  "commission_overdue",
  "commission_due_reminder",
] as const;

/**
 * Dispatches real Web Push notifications for newly created automation rows
 * (invoked right after run_stay_and_commission_automation in Vercel Cron / admin trigger).
 */
export async function dispatchPendingAutomationPushNotifications(sinceIso: string): Promise<{
  attempted: number;
  sent: number;
  unconfigured: boolean;
}> {
  const vapid = getVapidConfig();
  if (!vapid.configured) {
    return { attempted: 0, sent: 0, unconfigured: true };
  }

  type PendingNotifRow = {
    id: string;
    user_id: string;
    user_auth_uid: string | null;
    title: string;
    body: string;
    link: string | null;
    booking_id: string | null;
    dedupe_key: string | null;
  };

  let rows: PendingNotifRow[] = [];
  try {
    if (isSupabaseServerConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("notifications")
          .select("id, user_id, user_auth_uid, title, body, link, booking_id, dedupe_key")
          .eq("push_status", "not_applicable")
          .in("event", [...AUTOMATION_PUSH_EVENTS])
          .gte("created_at", sinceIso)
          .limit(100);
        rows = (data ?? []) as PendingNotifRow[];
      }
    } else {
      const sql = getPgAdmin();
      if (sql) {
        rows = await sql<PendingNotifRow[]>`
          select id, user_id, user_auth_uid::text as user_auth_uid, title, body, link, booking_id, dedupe_key
          from public.notifications
          where push_status = 'not_applicable'
            and event = any(${[...AUTOMATION_PUSH_EVENTS]}::text[])
            and created_at >= ${sinceIso}::timestamptz
          limit 100
        `;
      }
    }
  } catch {
    return { attempted: 0, sent: 0, unconfigured: false };
  }

  let sent = 0;
  for (const row of rows) {
    const res = await dispatchWebPushNotification({
      targetUserId: row.user_id,
      ...(row.user_auth_uid ? { targetUserUid: row.user_auth_uid } : {}),
      title: row.title,
      body: row.body,
      url: sanitizeRelativePushUrl(row.link ?? undefined),
      ...(row.dedupe_key ? { tag: row.dedupe_key } : {}),
      ...(row.booking_id ? { bookingId: row.booking_id } : {}),
    });
    if (res.delivered) sent += 1;
    try {
      if (isSupabaseServerConfigured()) {
        const sb = getSupabaseAdmin();
        if (sb) {
          await sb
            .from("notifications")
            .update({ push_status: res.pushStatus })
            .eq("id", row.id);
        }
      } else {
        const sql = getPgAdmin();
        if (sql) {
          await sql`
            update public.notifications
            set push_status = ${res.pushStatus}
            where id = ${row.id}
          `;
        }
      }
    } catch {
      // non-fatal status sync
    }
  }

  return { attempted: rows.length, sent, unconfigured: false };
}
