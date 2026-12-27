import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string | null;
  target_count: number;
  current_count: number;
  xp_bonus: number;
  completed: boolean;
}

export function useWeeklyChallenge() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["weekly-challenge", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_weekly_challenge");
      if (error) throw error;
      return data as unknown as WeeklyChallenge | null;
    },
  });
}
