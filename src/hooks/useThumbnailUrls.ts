import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * As fotos ficam privadas. O servidor valida o acesso e assina todas as permitidas num só pedido;
 * enquanto não chegam (ou se falharem), a lista mostra o ícone.
 */
export function useThumbnailUrls(paths: (string | null | undefined)[]): Record<string, string> {
  const wanted = [...new Set(paths.filter((path): path is string => !!path))].sort();
  const { data } = useQuery({
    queryKey: ["thumbnail-urls", wanted],
    enabled: wanted.length > 0,
    staleTime: 50 * 60 * 1000,
    gcTime: 55 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("sign-training-thumbnails", {
        body: { paths: wanted },
      });
      if (error) throw error;
      return (data?.urls ?? {}) as Record<string, string>;
    },
  });
  return data ?? {};
}
