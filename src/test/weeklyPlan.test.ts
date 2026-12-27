import { describe, expect, it } from "vitest";
import { buildWeeklyPlan, PLAN_BY_LEVEL } from "@/lib/weeklyPlan";
import type { ExperienceLevel } from "@/lib/gamification";
import { realCatalog } from "./fixtures";

const LEVELS: ExperienceLevel[] = ["beginner", "intermediate", "advanced", "pro"];
const wednesday = new Date(2026, 11, 30, 15);

describe("plano da semana", () => {
  it.each(LEVELS)("tem 7 dias, de segunda a domingo, e treinos em todos os dias de treino (%s)", (level) => {
    const days = buildWeeklyPlan(realCatalog(false), level, wednesday);
    expect(days).toHaveLength(7);
    expect(days[0].date.getDay()).toBe(1);
    expect(days[6].date.getDay()).toBe(0);
    days.forEach((day, i) => {
      expect(day.focus).toBe(PLAN_BY_LEVEL[level][i]);
      if (day.focus) expect(day.trainings.length).toBeGreaterThanOrEqual(2);
      else expect(day.trainings).toHaveLength(0);
    });
  });

  it.each(LEVELS)("sem premium nunca põe treinos bloqueados quando há abertos (%s)", (level) => {
    const all = buildWeeklyPlan(realCatalog(false), level, wednesday).flatMap((d) => d.trainings);
    expect(all.some((tr) => tr.locked)).toBe(false);
  });

  it("com premium usa treinos do nível da pessoa", () => {
    const technical = buildWeeklyPlan(realCatalog(true), "pro", wednesday)[1].trainings[1];
    expect(technical.training_group).toBe("tecnico");
    expect(["advanced", "pro"]).toContain(technical.level);
  });

  it("não repete um treino no mesmo dia nem na semana quando há outros", () => {
    const days = buildWeeklyPlan(realCatalog(true), "beginner", wednesday);
    days.forEach((d) => expect(new Set(d.trainings.map((tr) => tr.id)).size).toBe(d.trainings.length));
    const warmups = days.flatMap((d) => d.trainings).filter((tr) => tr.training_group === "aquecimento");
    expect(new Set(warmups.map((tr) => tr.id)).size).toBe(warmups.length);
  });

  it("é igual durante a semana e muda na semana seguinte", () => {
    const catalog = realCatalog(true);
    const ids = (date: Date) => buildWeeklyPlan(catalog, "beginner", date).flatMap((d) => d.trainings.map((tr) => tr.id));
    expect(ids(new Date(2026, 11, 28))).toEqual(ids(new Date(2027, 0, 3, 23, 59)));
    expect(ids(new Date(2026, 11, 28))).not.toEqual(ids(new Date(2027, 0, 4)));
  });

  it("não falha sem treinos", () => {
    expect(buildWeeklyPlan([], "beginner", wednesday).every((d) => d.trainings.length === 0)).toBe(true);
  });
});
