import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { getConnectionApiKey, getPaddleClient, type PaddleEnv } from "../_shared/paddle.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Content-Type": "application/json",
};

/**
 * Cancela já a subscrição do site (Paddle), esteja ela no ambiente real ou no de testes.
 * Só devolve false quando ela existe e não foi possível cancelá-la.
 */
async function cancelPaddleSubscription(subscriptionId: string): Promise<boolean> {
  let failed = false;
  for (const env of ["live", "sandbox"] as PaddleEnv[]) {
    if (!getConnectionApiKey(env)) continue;
    try {
      const paddle = getPaddleClient(env);
      const found = await paddle.subscriptions.get(subscriptionId);
      if (!found) continue;
      if (found.status !== "canceled") {
        await paddle.subscriptions.cancel(subscriptionId, { effectiveFrom: "immediately" });
      }
      return true;
    } catch (e: any) {
      const notFound = /not.?found/i.test(`${e?.code ?? ""} ${e?.type ?? ""} ${e?.detail ?? ""} ${e?.message ?? ""}`);
      if (notFound) continue;
      console.error(`delete-account: paddle cancel failed (${env}):`, e);
      failed = true;
    }
  }
  return !failed;
}

/** Apaga as fotos de perfil guardadas na pasta da pessoa. */
async function removeAvatars(admin: SupabaseClient<any, any, any>, userId: string) {
  const { data: files, error } = await admin.storage.from("avatars").list(userId, { limit: 1000 });
  if (error) return console.warn("delete-account: could not list avatars:", error.message);
  if (!files?.length) return;
  const { error: removeError } = await admin.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));
  if (removeError) console.warn("delete-account: could not remove avatars:", removeError.message);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), { status: 401, headers: corsHeaders });
    }

    // Client scoped to the requesting user (to identify them)
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    // Service-role client to perform privileged deletions
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 1) Cancel the website (Paddle) subscription first. If that fails we stop here:
    //    otherwise the person would keep paying for an account that no longer exists.
    //    App Store / Google Play subscriptions can only be cancelled by the person in
    //    the store — the app warns about that before calling this function.
    const { data: sub, error: subErr } = await admin
      .from("subscriptions")
      .select("paddle_subscription_id, status, provider")
      .eq("user_id", user.id)
      .maybeSingle();
    if (subErr) throw subErr;

    const paddleAlreadyOver = sub?.provider === "paddle" && sub.status === "canceled";
    if (sub?.paddle_subscription_id && !paddleAlreadyOver) {
      const cancelled = await cancelPaddleSubscription(sub.paddle_subscription_id);
      if (!cancelled) {
        return new Response(JSON.stringify({ error: "SUBSCRIPTION_CANCEL_FAILED" }), { status: 502, headers: corsHeaders });
      }
    }

    await removeAvatars(admin, user.id);

    // 2) Delete user-owned rows across tables (RLS bypassed via service role)
    const tables = [
      "feedback",
      "skill_scores",
      "completed_sessions",
      "user_challenge_progress",
      "user_goals",
      "goal_rewards",
      "usage_events",
      "user_badges",
      "user_roles",
      "subscriptions",
      "profiles",
    ];
    for (const table of tables) {
      const { error } = await admin.from(table).delete().eq("user_id", user.id);
      if (error) console.warn(`delete-account: failed to clean ${table}:`, error.message);
    }

    // 3) Delete the auth user (cascades any auth-side data)
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
    if (delErr) {
      console.error("delete-account: auth delete failed:", delErr);
      return new Response(JSON.stringify({ error: "Failed to delete account" }), { status: 500, headers: corsHeaders });
    }

    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
  } catch (e) {
    console.error("delete-account error:", e);
    return new Response(JSON.stringify({ error: "An internal error occurred" }), { status: 500, headers: corsHeaders });
  }
});
