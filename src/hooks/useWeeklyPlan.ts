import { useMemo } from "react";
import { isSameDay } from "date-fns";
import { useProfile } from "@/hooks/useProfile";
import { useSessions } from "@/hooks/useSessions";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { buildWeeklyPlan, weekStartOf, type PlanDay } from "@/lib/weeklyPlan";

export interface PlanDayWithProgress extends PlanDay {
  isToday: boolean;
  /** Treinos deste dia já feitos nesta semana. */
  doneIds: Set<string>;
}

/** Plano da semana da pessoa, com o que já foi feito. */
export function useWeeklyPlan() {
  const { data: profile } = useProfile();
  const { data: catalog } = useTrainingCatalog();
  const { data: sessions } = useSessions();
  const level = profile?.experience_level;

  return useMemo(() => {
    if (!catalog || !level) return null;
    const now = new Date();
    const monday = weekStartOf(now);
    // Em quantos dias desta semana foi feito cada treino (o mesmo pode aparecer em dois dias do plano).
    const timesDone = new Map<string, number>();
    new Set(
      (sessions ?? [])
        .filter((s) => new Date(s.completed_at) >= monday)
        .map((s) => `${s.training_id}|${new Date(s.completed_at).toDateString()}`),
    ).forEach((key) => {
      const id = key.split("|")[0];
      timesDone.set(id, (timesDone.get(id) ?? 0) + 1);
    });
    const days: PlanDayWithProgress[] = buildWeeklyPlan(catalog, level, now).map((day) => {
      const doneIds = new Set<string>();
      day.trainings.forEach((tr) => {
        const left = timesDone.get(tr.id) ?? 0;
        if (left === 0) return;
        doneIds.add(tr.id);
        timesDone.set(tr.id, left - 1);
      });
      return { ...day, isToday: isSameDay(day.date, now), doneIds };
    });
    return { days, today: days.find((d) => d.isToday)! };
  }, [catalog, level, sessions]);
}
