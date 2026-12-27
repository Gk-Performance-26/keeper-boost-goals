import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

interface Summary {
  signups: number;
  opened: number;
  started: number;
  drill_done: number;
  finished: number;
  paywall: number;
  top: { title: string; opened: number; finished: number }[];
}

/** Onde é que as pessoas ficam pelo caminho: abrir, começar, acabar. Só para admins. */
export function UsageCard() {
  const { t } = useLanguage();
  const { data } = useQuery({
    queryKey: ["usage-summary"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_usage_summary", { _days: 30 });
      if (error) throw error;
      return data as unknown as Summary;
    },
  });
  if (!data) return null;

  const steps: [string, number][] = [
    ["admin.usageSignups", data.signups],
    ["admin.usageOpened", data.opened],
    ["admin.usageStarted", data.started],
    ["admin.usageDrillDone", data.drill_done],
    ["admin.usageFinished", data.finished],
    ["admin.usagePaywall", data.paywall],
  ];
  const max = Math.max(1, ...steps.map(([, value]) => value));

  return (
    <Card className="gradient-card border-border/60">
      <CardContent className="space-y-4 p-4">
        <h2 className="font-display text-base">{t("admin.usageTitle")}</h2>
        <dl className="space-y-2.5">
          {steps.map(([key, value]) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between gap-3 text-sm">
                <dt className="text-muted-foreground">{t(key)}</dt>
                <dd className="font-display font-bold tabular-nums">{value}</dd>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(value / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </dl>
        {data.top.length > 0 && (
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-muted-foreground">{t("admin.usageTop")}</h3>
            <ul className="space-y-1 text-sm">
              {data.top.map((row) => (
                <li key={row.title} className="flex justify-between gap-3">
                  <span className="truncate">{row.title}</span>
                  <span className="flex-shrink-0 text-xs text-muted-foreground">
                    {t("admin.usageTopRow", { opened: row.opened, finished: row.finished })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-muted-foreground">{t("admin.usageNote")}</p>
      </CardContent>
    </Card>
  );
}
