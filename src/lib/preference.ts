/** Uma escolha de ligado ou desligado, guardada no telemóvel. */
export function preference(key: string, byDefault: boolean) {
  return {
    isOn(): boolean {
      try {
        const saved = localStorage.getItem(key);
        return saved === null ? byDefault : saved === "on";
      } catch {
        return byDefault;
      }
    },
    set(on: boolean) {
      try {
        localStorage.setItem(key, on ? "on" : "off");
      } catch {
        /* sem armazenamento: vale só até fechar a app */
      }
    },
  };
}
