import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBackToClose } from "@/hooks/useBackToClose";

const overlayOnTop = () => !!window.history.state?.overlay;

describe("botão voltar com o exercício aberto", () => {
  beforeEach(() => window.history.pushState(null, "", "/trainings/1"));

  it("fecha o exercício e fica na mesma página", async () => {
    const onClose = vi.fn();
    renderHook(() => useBackToClose(onClose));
    expect(overlayOnTop()).toBe(true);
    window.history.back();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(window.location.pathname).toBe("/trainings/1");
  });

  it("fechado de outra forma, não deixa nada para trás no histórico", async () => {
    const onClose = vi.fn();
    renderHook(() => useBackToClose(onClose)).unmount();
    await waitFor(() => expect(overlayOnTop()).toBe(false));
    expect(window.location.pathname).toBe("/trainings/1");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("se entretanto se mudou de página, não volta atrás", async () => {
    const { unmount } = renderHook(() => useBackToClose(vi.fn()));
    window.history.pushState(null, "", "/trainings/1/complete");
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(window.location.pathname).toBe("/trainings/1/complete");
  });
});
