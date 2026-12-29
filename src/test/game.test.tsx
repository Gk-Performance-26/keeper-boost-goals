import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider, translations } from "@/contexts/LanguageContext";
import { GOAL_TYPES, MATCH_CHECKS, SITUATIONS, loadMatchDay, saveMatchDay, trainingFor } from "@/lib/game";
import GameMatchDay from "@/pages/GameMatchDay";
import GameSituation from "@/pages/GameSituation";
import GameSituations from "@/pages/GameSituations";
import { training } from "./fixtures";

const access = vi.hoisted(() => ({ isActive: false, isLoading: false }));
const catalog = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => access }));
vi.mock("@/hooks/useTrainingCatalog", () => ({ useTrainingCatalog: () => catalog }));
vi.mock("@/hooks/useProfile", () => ({ useProfile: () => ({ data: { experience_level: "beginner" } }) }));

const Where = () => <output>{useLocation().pathname}</output>;
const open = (path: string) =>
  render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <Where />
        <Routes>
          <Route path="/game/situations" element={<GameSituations />} />
          <Route path="/game/situations/:id" element={<GameSituation />} />
          <Route path="/game/match-day" element={<GameMatchDay />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
const path = () => screen.getByRole("status").textContent;
const link = (name: string | RegExp) => screen.getByRole("link", { name }).getAttribute("href");

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gk-lang", "pt");
  Object.assign(access, { isActive: false, isLoading: false });
  catalog.data = [];
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("textos do separador Jogo", () => {
  it("existem todos nas duas línguas", () => {
    const keys = [
      ...SITUATIONS.flatMap(({ id }) => ["title", "1", "2", "3"].map((part) => `game.${id}.${part}`)),
      ...MATCH_CHECKS.map((id) => `game.check.${id}`),
      ...GOAL_TYPES.flatMap((id) => [`game.goal.${id}`, `game.week.${id}`]),
    ];
    const missing = keys.filter((key) => !translations.pt[key] || !translations.en[key]);
    expect(missing).toEqual([]);
  });
});

describe("situações de jogo", () => {
  it("sem Premium, as fechadas levam à subscrição e as grátis abrem", () => {
    open("/game/situations");
    expect(link("1 contra 1")).toBe("/game/situations/onev1");
    expect(link("Cruzamentos")).toBe("/game/situations/crosses");
    expect(link(/^Cantos/)).toBe("/subscription");
    expect(screen.getAllByRole("img", { name: "Premium" })).toHaveLength(4);
  });

  it("com Premium, abrem todas e não há cadeados", () => {
    access.isActive = true;
    open("/game/situations");
    expect(link("Cantos")).toBe("/game/situations/corners");
    expect(screen.queryByRole("img", { name: "Premium" })).toBeNull();
  });

  it("o endereço direto de uma situação fechada também leva à subscrição", () => {
    open("/game/situations/penalties");
    expect(path()).toBe("/subscription");
  });

  it("enquanto não se sabe se há acesso, espera sem sair da página", () => {
    access.isLoading = true;
    open("/game/situations/penalties");
    expect(path()).toBe("/game/situations/penalties");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("um endereço que não existe volta à lista", () => {
    open("/game/situations/nada");
    expect(path()).toBe("/game/situations");
  });

  it("o botão só diz “Treinar isto” quando há um treino dessa categoria", () => {
    open("/game/situations/onev1");
    expect(link("Ver treinos")).toBe("/trainings");
    cleanup();
    catalog.data = [training({ id: "um", training_group: "tecnico", category_slug: "onev1" })];
    open("/game/situations/onev1");
    expect(link("Treinar isto")).toBe("/trainings/um");
  });

  it("escolhe o treino técnico aberto mais perto do nível", () => {
    const technical = { training_group: "tecnico", category_slug: "highballs" } as const;
    const list = [
      training({ ...technical, id: "pro", level: "pro" }),
      training({ ...technical, id: "medio", level: "intermediate" }),
      training({ ...technical, id: "fechado", level: "beginner", locked: true }),
      training({ ...technical, id: "aquecer", level: "beginner", training_group: "aquecimento" }),
    ];
    expect(trainingFor("highballs", list, "beginner")?.id).toBe("medio");
    expect(trainingFor("onev1", list, "beginner")).toBeNull();
  });
});

describe("dia de jogo", () => {
  it("guarda o que se marca e mostra o que treinar", () => {
    open("/game/match-day");
    expect(screen.queryByText(/Esta semana/)).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Saco pronto" }));
    fireEvent.click(screen.getByRole("button", { name: "Cruzamento" }));
    expect(screen.getByText("Esta semana, treina cruzamentos")).toBeInTheDocument();
    expect(loadMatchDay()).toEqual({ done: ["bag"], goal: "cross" });

    cleanup();
    open("/game/match-day");
    expect(screen.getByRole("checkbox", { name: "Saco pronto" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Saco pronto" }));
    fireEvent.click(screen.getByRole("button", { name: "Cruzamento" }));
    expect(loadMatchDay()).toEqual({ done: [], goal: null });
  });

  it("no dia seguinte começa do zero", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 29, 20));
    saveMatchDay({ done: ["bag"], goal: "long" });
    expect(loadMatchDay().done).toEqual(["bag"]);
    vi.setSystemTime(new Date(2026, 11, 30, 9));
    expect(loadMatchDay()).toEqual({ done: [], goal: null });
  });

  it("aguenta dados estragados no telemóvel", () => {
    localStorage.setItem("gk-match-day", "{estragado");
    expect(loadMatchDay()).toEqual({ done: [], goal: null });
  });
});
