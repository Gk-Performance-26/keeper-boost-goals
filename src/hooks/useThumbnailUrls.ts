import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { THUMBNAILS_BUCKET } from "@/lib/thumbnails";

const DAY = 24 * 60 * 60;

/**
 * As fotos dos treinos estão numa pasta privada. Pede endereços temporários para todas de uma vez
 * e devolve-os por caminho; enquanto não chegam (ou se falharem), a lista mostra o ícone.
 */
export function useThumbnailUrls(paths: (string | null | undefined)[]): Record<string, string> {
  const wanted = [...new Set(paths.filter((path): path is string => !!path))].sort();
  const { data } = useQuery({
    queryKey: ["thumbnail-urls", wanted],
    enabled: wanted.length > 0,
    staleTime: 6 * DAY * 1000,
    gcTime: 6 * DAY * 1000,
    queryFn: async () => {
      const { data: signed, error } = await supabase.storage.from(THUMBNAILS_BUCKET).createSignedUrls(wanted, 7 * DAY);
      if (error) throw error;
      return Object.fromEntries(signed.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl]] : [])));
    },
  });
  return data ?? {};
}
