import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Session {
  training_id: string;
  completed_at: string;
  xp_earned: number;
  duration_minutes: number;
}

/** Treinos que a pessoa já terminou, do mais recente para o mais antigo. */
export function useSessions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["sessions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("completed_sessions")
        .select("training_id, completed_at, xp_earned, duration_minutes")
        .eq("user_id", user!.id)
        .order("completed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Session[];
    },
  });
}
