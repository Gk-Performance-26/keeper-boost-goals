import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import type { CatalogTraining } from "@/lib/catalog";

/**
 * Lista de treinos publicados, incluindo os premium bloqueados (com cadeado).
 * É o servidor que decide o que está bloqueado; a lista é pedida de novo quando o acesso muda.
 */
export function useTrainingCatalog() {
  const { user } = useAuth();
  const { isActive } = useSubscription();
  return useQuery({
    queryKey: ["training-catalog", user?.id, isActive],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_training_catalog");
      if (error) throw error;
      return (data ?? []) as CatalogTraining[];
    },
  });
}
