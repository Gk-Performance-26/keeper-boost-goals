import { describe, expect, it } from "vitest";
import { recommendTrainings } from "@/lib/recommend";
import { realCatalog, training } from "./fixtures";

const day = (n: number) => new Date(2026, 11, n, 10);
const person = { id: "a", level: "beginner" as const };

describe("sugestões para hoje", () => {
  it("dá uma sessão completa: aquecer, treinar, alongar", () => {
    const groups = recommendTrainings(realCatalog(false), person, [], day(28)).map((tr) => tr.training_group);
    expect(groups[0]).toBe("aquecimento");
    expect(["fisico", "tecnico"]).toContain(groups[1]);
    expect(groups[2]).toBe("alongamento");
  });

  it("não sugere treinos bloqueados quando há abertos", () => {
    for (let d = 1; d <= 28; d++) {
      expect(recommendTrainings(realCatalog(false), { id: "x", level: "pro" }, [], day(d)).some((tr) => tr.locked)).toBe(false);
    }
  });

  it("mantém-se no mesmo dia e varia ao longo do mês", () => {
    const catalog = realCatalog(true);
    const ids = (d: Date) => recommendTrainings(catalog, person, [], d).map((tr) => tr.id).join();
    expect(ids(day(28))).toBe(ids(new Date(2026, 11, 28, 22)));
    expect(new Set(Array.from({ length: 28 }, (_, i) => ids(day(i + 1)))).size).toBeGreaterThan(5);
  });

  it("não repete o que foi feito ontem", () => {
    const catalog = realCatalog(true);
    const [first] = recommendTrainings(catalog, person, [], day(28));
    const after = recommendTrainings(catalog, person, [{ training_id: first.id, completed_at: day(27).toISOString() }], day(28));
    expect(after[0].id).not.toBe(first.id);
  });

  it("conta o estilo de jogo e o objetivo", () => {
    const reflexes = training({ training_group: "aquecimento", category_slug: "reflexes" });
    const others = Array.from({ length: 4 }, () => training({ training_group: "aquecimento" }));
    const wins = (extra: object) =>
      Array.from({ length: 28 }, (_, i) => recommendTrainings([...others, reflexes], { ...person, ...extra }, [], day(i + 1))[0]).filter(
        (tr) => tr.id === reflexes.id,
      ).length;
    expect(wins({ styles: ["quick_reflexes"] })).toBeGreaterThan(wins({}) + 5);
    expect(wins({ goal: "Quero melhorar os reflexos" })).toBeGreaterThan(wins({}) + 5);
  });
});
