// Signs private training thumbnails only after authenticated, server-side checks.
// Regular users receive published-training images; admins can also preview new uploads.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const BUCKET = "training-thumbnails";
const SIGN_TTL_SECONDS = 60 * 60;
const MAX_PATHS = 200;

const requestSchema = z.object({
  paths: z.array(z.string().min(1).max(512)).min(1).max(MAX_PATHS),
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isSafePath(path: string): boolean {
  if (path.startsWith("/") || path.includes("\\") || path.includes("://")) return false;
  const segments = path.split("/");
  return segments.every((segment) => segment && segment !== "." && segment !== "..");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRole) {
      return jsonResponse({ error: "Service unavailable" }, 500);
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.toLowerCase().startsWith("bearer ")) {
      return jsonResponse({ error: "Missing Authorization" }, 401);
    }

    const token = authHeader.replace(/^[Bb]earer\s+/, "");
    const userClient = createClient(supabaseUrl, anonKey);
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user?.id) return jsonResponse({ error: "Unauthorized" }, 401);

    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success || parsed.data.paths.some((path) => !isSafePath(path))) {
      return jsonResponse({ error: "Invalid thumbnail paths" }, 400);
    }

    const paths = [...new Set(parsed.data.paths)];
    const admin = createClient(supabaseUrl, serviceRole);
    const { data: role, error: roleError } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) return jsonResponse({ error: "Could not validate access" }, 500);

    let allowedPaths: string[] = [];
    if (role) {
      // Admins may preview an uploaded image before attaching it to a training.
      allowedPaths = paths;
    } else {
      const { data: trainings, error: trainingsError } = await admin
        .from("trainings")
        .select("thumbnail_url")
        .eq("is_published", true)
        .in("thumbnail_url", paths);
      if (trainingsError) return jsonResponse({ error: "Could not validate access" }, 500);
      const published = new Set(
        (trainings ?? []).map((training) => training.thumbnail_url).filter(Boolean),
      );
      allowedPaths = paths.filter((path) => published.has(path));
    }

    if (allowedPaths.length === 0) return jsonResponse({ urls: {} });

    const { data: signed, error: signError } = await admin.storage
      .from(BUCKET)
      .createSignedUrls(allowedPaths, SIGN_TTL_SECONDS);
    if (signError) return jsonResponse({ error: "Could not sign thumbnails" }, 500);

    const urls = Object.fromEntries(
      (signed ?? []).flatMap((item) =>
        item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [],
      ),
    );
    return jsonResponse({ urls });
  } catch (error) {
    console.error("sign-training-thumbnails failed", error);
    return jsonResponse({ error: "Could not sign thumbnails" }, 500);
  }
});
