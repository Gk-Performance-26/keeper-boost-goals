import { useEffect, useRef } from "react";

/** Enquanto estiver aberto, o botão «voltar» do telemóvel fecha-o em vez de sair da página. */
export function useBackToClose(onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    let closedByBack = false;
    const handleBack = () => {
      closedByBack = true;
      close.current();
    };
    window.history.pushState({ ...window.history.state, overlay: true }, "");
    window.addEventListener("popstate", handleBack);

    return () => {
      window.removeEventListener("popstate", handleBack);
      // Tira a entrada que criou, menos se entretanto se mudou de página.
      if (!closedByBack && window.history.state?.overlay) window.history.back();
    };
  }, []);
}
