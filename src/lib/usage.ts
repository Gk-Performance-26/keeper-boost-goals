import { supabase } from "@/integrations/supabase/client";

export type UsageEvent = "training_open" | "drill_start" | "drill_done" | "training_done" | "paywall_open";

const sent = new Set<string>();

/**
 * Regista um passo do uso da app (quem abre, começa e acaba treinos).
 * Cada passo conta uma vez por treino enquanto a app está aberta. Nunca bloqueia nada.
 */
export function logUsage(event: UsageEvent, trainingId?: string) {
  const key = `${event}:${trainingId ?? ""}`;
  if (sent.has(key)) return;
  sent.add(key);
  void supabase
    .from("usage_events")
    .insert({ event, training_id: trainingId ?? null })
    .then(({ error }) => {
      if (error) sent.delete(key);
    });
}
