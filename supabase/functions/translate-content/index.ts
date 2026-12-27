// Edge function: translate an array of short texts using Lovable AI Gateway.
// Auto-detects each text's source language and translates to the requested target.
//
// Each translation is stored once in `content_translations`, so the AI is only
// called the first time a text is needed — not once per phone.

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LANG_NAMES: Record<string, string> = {
  pt: "European Portuguese (pt-PT)",
  en: "English",
};

// Input size limits to prevent AI credit exhaustion abuse.
const MAX_TEXTS = 50;
const MAX_TEXT_LEN = 500;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Pede as traduções à IA. Devolve null se não for possível (sem créditos, limite, erro). */
async function translateWithAi(texts: string[], target: string): Promise<{ translations: string[] | null; status: number }> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

  const targetName = LANG_NAMES[target];
  const systemPrompt = `You are a professional translator for a goalkeeper training app.
For each input string:
1. Auto-detect its source language.
2. If it is ALREADY in ${targetName}, return it unchanged.
3. Otherwise translate it INTO ${targetName}.

Rules:
- Preserve emojis and proper nouns (e.g. "GK Performance Hub").
- Keep numbers, units, and reps formatting (e.g. "3x10", "30s") unchanged.
- Keep the same tone (motivational, concise).
- Do NOT add explanations or quotes around translations.
- Return ONLY a JSON array of strings, in the SAME order as the input, with the same length.`;

  const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(texts) },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "return_translations",
            description: "Return an ordered array of translated strings.",
            parameters: {
              type: "object",
              properties: { translations: { type: "array", items: { type: "string" } } },
              required: ["translations"],
              additionalProperties: false,
            },
          },
        },
      ],
      tool_choice: { type: "function", function: { name: "return_translations" } },
    }),
  });

  if (!aiRes.ok) {
    console.error("AI gateway error:", aiRes.status, await aiRes.text());
    return { translations: null, status: aiRes.status };
  }

  const data = await aiRes.json();
  const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  try {
    const translations = JSON.parse(args ?? "{}").translations;
    if (Array.isArray(translations) && translations.length === texts.length) {
      return { translations, status: 200 };
    }
    console.warn("Translation count mismatch");
  } catch (e) {
    console.error("Failed to parse tool arguments:", e);
  }
  return { translations: null, status: 500 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Require an authenticated caller — prevents anonymous abuse of AI credits.
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimsData, error: authError } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
    if (authError || !claimsData?.claims) {
      return json({ error: "Unauthorized" }, 401);
    }

    const { texts, target } = await req.json();
    if (!Array.isArray(texts) || texts.length === 0) return json({ translations: [] });
    if (typeof target !== "string" || !LANG_NAMES[target]) return json({ error: "Invalid target language" }, 400);
    if (texts.length > MAX_TEXTS) return json({ error: `Too many texts (max ${MAX_TEXTS})` }, 400);
    if (texts.some((t) => typeof t !== "string" || t.length > MAX_TEXT_LEN)) {
      return json({ error: `Each text must be a string up to ${MAX_TEXT_LEN} chars` }, 400);
    }

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // 1) What we already know
    const hashes = await Promise.all((texts as string[]).map(sha256));
    const known = new Map<string, string>();
    const { data: stored, error: readError } = await admin
      .from("content_translations")
      .select("source_hash, translated_text")
      .eq("target_lang", target)
      .in("source_hash", Array.from(new Set(hashes)));
    if (readError) console.error("content_translations read failed:", readError.message);
    for (const row of stored ?? []) known.set(row.source_hash, row.translated_text);

    // 2) Only the new texts go to the AI
    const missing = new Map<string, string>();
    (texts as string[]).forEach((text, i) => {
      if (text.trim() && !known.has(hashes[i])) missing.set(hashes[i], text);
    });

    let aiStatus = 200;
    if (missing.size > 0) {
      const keys = Array.from(missing.keys());
      const result = await translateWithAi(keys.map((k) => missing.get(k)!), target);
      aiStatus = result.status;
      if (result.translations) {
        keys.forEach((k, i) => known.set(k, result.translations![i]));
        const { error: saveError } = await admin.from("content_translations").upsert(
          keys.map((k, i) => ({
            target_lang: target,
            source_hash: k,
            source_text: missing.get(k)!,
            translated_text: result.translations![i],
          })),
          { onConflict: "target_lang,source_hash", ignoreDuplicates: true },
        );
        if (saveError) console.error("content_translations save failed:", saveError.message);
      }
    }

    // Nothing to show at all: report the AI problem, as before.
    if (aiStatus !== 200 && known.size === 0) {
      if (aiStatus === 429) return json({ error: "Rate limit exceeded, try again later." }, 429);
      if (aiStatus === 402) return json({ error: "AI credits exhausted." }, 402);
      return json({ error: "AI gateway error" }, 500);
    }

    // null = not translated yet; the app keeps the original text and asks again next time.
    return json({ translations: hashes.map((h, i) => known.get(h) ?? ((texts[i] as string).trim() ? null : texts[i])) });
  } catch (e) {
    console.error("translate-content error:", e);
    return json({ error: "An internal error occurred" }, 500);
  }
});
