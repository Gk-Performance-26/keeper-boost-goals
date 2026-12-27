import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TrainingCard } from "@/components/TrainingCard";
import { Button } from "@/components/ui/button";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useTranslatedTexts } from "@/hooks/useTranslatedTexts";
import { useLanguage } from "@/contexts/LanguageContext";

type GroupKey = "aquecimento" | "alongamento";

const GROUP_CONFIG = {
  aquecimento: {
    subTable: "warmup_subcategories",
    subFk: "warmup_subcategory_id",
    parents: ["geral", "gk"],
  },
  alongamento: {
    subTable: "stretching_subcategories",
    subFk: "stretching_subcategory_id",
    parents: ["alongamentos", "recuperacao"],
  },
} as const;

const TrainingGroupPage = () => {
  const { group } = useParams<{ group: GroupKey }>();
  if (!group || !(group in GROUP_CONFIG)) {
    return <Navigate to="/trainings" replace />;
  }
  return <TrainingGroup key={group} group={group} />;
};

const TrainingGroup = ({ group }: { group: GroupKey }) => {
  const { t } = useLanguage();
  const config = GROUP_CONFIG[group];
  const { data: catalog } = useTrainingCatalog();

  const { data: subs } = useQuery({
    queryKey: [config.subTable],
    queryFn: async () => {
      const { data } = await supabase.from(config.subTable).select("id, name, parent").order("sort_order");
      return data ?? [];
    },
  });
  const subNames = useTranslatedTexts((subs ?? []).map((s) => s.name));
  const trainings = (catalog ?? []).filter((tr) => tr.training_group === group);

  return (
    <div className="space-y-5 px-5 pt-16 pb-10">
      <header className="flex items-center gap-3">
        <Link to="/trainings">
          <Button size="icon" variant="ghost">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="font-display text-2xl">{t(`trainings.group.${group}`)}</h1>
      </header>

      <div className="space-y-6">
        {config.parents.map((parent) => (
          <section
            key={parent}
            className="rounded-2xl border-2 border-purple-500/70 bg-purple-500/5 p-4 space-y-4 shadow-[0_0_0_1px_hsl(var(--background))]"
          >
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-purple-400">
              {t(`group.${parent}`)}
            </h2>
            <div className="space-y-5">
              {(subs ?? []).map((sub, i) => {
                if (sub.parent !== parent) return null;
                const items = trainings.filter((tr) => tr[config.subFk] === sub.id);
                return (
                  <div key={sub.id} className="space-y-2">
                    <h3 className="font-display text-base font-bold text-foreground">{subNames[i] || sub.name}</h3>
                    {items.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border/60 bg-muted/20 py-3 text-center text-[11px] text-muted-foreground">
                        {t("trainings.emptyGroup")}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {items.map((tr) => (
                          <TrainingCard key={tr.id} training={tr} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default TrainingGroupPage;
