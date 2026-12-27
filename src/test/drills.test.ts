import { describe, expect, it } from "vitest";
import { drillPrescription, timersTotalSeconds } from "@/lib/drills";

const t = (key: string, vars: Record<string, string | number> = {}) => `${key}:${Object.values(vars).join("/")}`;

describe("exercícios", () => {
  it("mostra as repetições escritas", () => {
    expect(drillPrescription({ title: "a", reps: "3x 30s 15s descanso" }, t)).toBe("3x 30s 15s descanso");
    expect(drillPrescription({ title: "a", reps: "12" }, t)).toBe("drill.reps:12");
    expect(drillPrescription({ title: "a", reps: "8-12" }, t)).toBe("drill.reps:8-12");
  });

  it("sem repetições, diz o que o temporizador faz", () => {
    expect(drillPrescription({ title: "a", reps: "", duration_seconds: 20, sets: 2, rest_seconds: 15 }, t)).toBe("drill.timing:2/20/15");
    expect(drillPrescription({ title: "a", duration_seconds: 20, sets: 2, rest_seconds: 0 }, t)).toBe("drill.timingNoRest:2/20");
    expect(drillPrescription({ title: "a", reps: " " }, t)).toBe("drill.timingOne:20");
  });

  it("soma contagens, séries e descansos", () => {
    // 5 s de contagem + 3 × 30 s + 2 × 15 s
    expect(timersTotalSeconds([{ title: "a", duration_seconds: 30, sets: 3, rest_seconds: 15 }])).toBe(125);
    expect(timersTotalSeconds([])).toBe(0);
  });
});
