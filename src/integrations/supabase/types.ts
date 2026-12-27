export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      badges: {
        Row: {
          color_token: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          requirement_type: string
          requirement_value: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
          requirement_type: string
          requirement_value?: number
          slug: string
        }
        Update: {
          color_token?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          requirement_type?: string
          requirement_value?: number
          slug?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color_token: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          color_token?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      completed_sessions: {
        Row: {
          completed_at: string
          duration_minutes: number
          id: string
          notes: string | null
          rating: number | null
          training_id: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          rating?: number | null
          training_id: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          completed_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          rating?: number | null
          training_id?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "completed_sessions_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
        ]
      }
      content_translations: {
        Row: {
          created_at: string
          source_hash: string
          source_text: string
          target_lang: string
          translated_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          source_hash: string
          source_text: string
          target_lang: string
          translated_text: string
        }
        Update: {
          created_at?: string
          source_hash?: string
          source_text?: string
          target_lang?: string
          translated_text?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          category: string
          created_at: string
          id: string
          message: string
          rating: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          message: string
          rating?: number | null
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          message?: string
          rating?: number | null
          user_id?: string
        }
        Relationships: []
      }
      goal_rewards: {
        Row: {
          last_rewarded_at: string
          template_id: string
          times: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_rewarded_at?: string
          template_id: string
          times?: number
          user_id: string
        }
        Update: {
          last_rewarded_at?: string
          template_id?: string
          times?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_rewards_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "goal_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_templates: {
        Row: {
          color_token: string
          created_at: string
          created_by: string | null
          description: string | null
          icon: string
          id: string
          is_active: boolean
          metric_type: string
          period: string
          sort_order: number
          target_value: number
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          metric_type?: string
          period?: string
          sort_order?: number
          target_value?: number
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          color_token?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          metric_type?: string
          period?: string
          sort_order?: number
          target_value?: number
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age_group: string | null
          avatar_url: string | null
          bio: string
          created_at: string
          current_level: number
          current_streak: number
          daily_xp_goal: number
          display_name: string | null
          dominant_hand: Database["public"]["Enums"]["dominant_hand"] | null
          experience_level: Database["public"]["Enums"]["experience_level"]
          freeze_tokens: number
          id: string
          last_training_date: string | null
          longest_streak: number
          onboarded: boolean
          playing_styles: string[]
          total_xp: number
          training_goal: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          avatar_url?: string | null
          bio?: string
          created_at?: string
          current_level?: number
          current_streak?: number
          daily_xp_goal?: number
          display_name?: string | null
          dominant_hand?: Database["public"]["Enums"]["dominant_hand"] | null
          experience_level?: Database["public"]["Enums"]["experience_level"]
          freeze_tokens?: number
          id?: string
          last_training_date?: string | null
          longest_streak?: number
          onboarded?: boolean
          playing_styles?: string[]
          total_xp?: number
          training_goal?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age_group?: string | null
          avatar_url?: string | null
          bio?: string
          created_at?: string
          current_level?: number
          current_streak?: number
          daily_xp_goal?: number
          display_name?: string | null
          dominant_hand?: Database["public"]["Enums"]["dominant_hand"] | null
          experience_level?: Database["public"]["Enums"]["experience_level"]
          freeze_tokens?: number
          id?: string
          last_training_date?: string | null
          longest_streak?: number
          onboarded?: boolean
          playing_styles?: string[]
          total_xp?: number
          training_goal?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      skill_scores: {
        Row: {
          category_id: string
          id: string
          recorded_at: string
          score: number
          session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          id?: string
          recorded_at?: string
          score: number
          session_id?: string | null
          user_id: string
        }
        Update: {
          category_id?: string
          id?: string
          recorded_at?: string
          score?: number
          session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_scores_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_scores_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "completed_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      stretching_subcategories: {
        Row: {
          color_token: string
          created_at: string
          icon: string
          id: string
          name: string
          parent: Database["public"]["Enums"]["stretching_parent"]
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          parent: Database["public"]["Enums"]["stretching_parent"]
          slug: string
          sort_order?: number
        }
        Update: {
          color_token?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          parent?: Database["public"]["Enums"]["stretching_parent"]
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_issue_at: string | null
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          id: string
          last_event_at: string | null
          original_transaction_id: string | null
          paddle_customer_id: string | null
          paddle_subscription_id: string | null
          price_id: string | null
          product_identifier: string | null
          provider: string
          rc_app_user_id: string | null
          status: string
          store: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_issue_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          last_event_at?: string | null
          original_transaction_id?: string | null
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id?: string | null
          product_identifier?: string | null
          provider?: string
          rc_app_user_id?: string | null
          status?: string
          store?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_issue_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          last_event_at?: string | null
          original_transaction_id?: string | null
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id?: string | null
          product_identifier?: string | null
          provider?: string
          rc_app_user_id?: string | null
          status?: string
          store?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trainings: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          drills: NonNullable<Json>
          duration_minutes: number
          equipment: string[] | null
          exercise_duration_seconds: number
          id: string
          intro_video_type:
            | Database["public"]["Enums"]["video_source_type"]
            | null
          intro_video_url: string | null
          is_premium: boolean
          is_published: boolean
          level: Database["public"]["Enums"]["experience_level"]
          stretching_subcategory_id: string | null
          thumbnail_url: string | null
          title: string
          training_group: Database["public"]["Enums"]["training_group"]
          updated_at: string
          video_type: Database["public"]["Enums"]["video_source_type"]
          video_url: string
          warmup_subcategory_id: string | null
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          drills?: NonNullable<Json>
          duration_minutes?: number
          equipment?: string[] | null
          exercise_duration_seconds?: number
          id?: string
          intro_video_type?:
            | Database["public"]["Enums"]["video_source_type"]
            | null
          intro_video_url?: string | null
          is_premium?: boolean
          is_published?: boolean
          level?: Database["public"]["Enums"]["experience_level"]
          stretching_subcategory_id?: string | null
          thumbnail_url?: string | null
          title: string
          training_group?: Database["public"]["Enums"]["training_group"]
          updated_at?: string
          video_type?: Database["public"]["Enums"]["video_source_type"]
          video_url: string
          warmup_subcategory_id?: string | null
          xp_reward?: number
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          drills?: NonNullable<Json>
          duration_minutes?: number
          equipment?: string[] | null
          exercise_duration_seconds?: number
          id?: string
          intro_video_type?:
            | Database["public"]["Enums"]["video_source_type"]
            | null
          intro_video_url?: string | null
          is_premium?: boolean
          is_published?: boolean
          level?: Database["public"]["Enums"]["experience_level"]
          stretching_subcategory_id?: string | null
          thumbnail_url?: string | null
          title?: string
          training_group?: Database["public"]["Enums"]["training_group"]
          updated_at?: string
          video_type?: Database["public"]["Enums"]["video_source_type"]
          video_url?: string
          warmup_subcategory_id?: string | null
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "trainings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainings_stretching_subcategory_id_fkey"
            columns: ["stretching_subcategory_id"]
            isOneToOne: false
            referencedRelation: "stretching_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainings_warmup_subcategory_id_fkey"
            columns: ["warmup_subcategory_id"]
            isOneToOne: false
            referencedRelation: "warmup_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_events: {
        Row: {
          created_at: string
          event: string
          id: number
          training_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: never
          training_id?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: never
          training_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_events_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenge_progress: {
        Row: {
          challenge_id: string
          completed_at: string | null
          current_count: number
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          current_count?: number
          id?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          current_count?: number
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "weekly_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_goals: {
        Row: {
          completed_at: string | null
          created_at: string
          current_value: number
          id: string
          started_at: string
          template_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          started_at?: string
          template_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          started_at?: string
          template_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_goals_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "goal_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      warmup_subcategories: {
        Row: {
          color_token: string
          created_at: string
          icon: string
          id: string
          name: string
          parent: Database["public"]["Enums"]["warmup_parent"]
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          parent: Database["public"]["Enums"]["warmup_parent"]
          slug: string
          sort_order?: number
        }
        Update: {
          color_token?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          parent?: Database["public"]["Enums"]["warmup_parent"]
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      weekly_challenges: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          target_count: number
          title: string
          training_group: Database["public"]["Enums"]["training_group"] | null
          week_end: string
          week_start: string
          xp_bonus: number
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          target_count?: number
          title: string
          training_group?: Database["public"]["Enums"]["training_group"] | null
          week_end: string
          week_start: string
          xp_bonus?: number
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          target_count?: number
          title?: string
          training_group?: Database["public"]["Enums"]["training_group"] | null
          week_end?: string
          week_start?: string
          xp_bonus?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_challenges_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          current_level: number | null
          current_streak: number | null
          display_name: string | null
          experience_level:
            | Database["public"]["Enums"]["experience_level"]
            | null
          total_xp: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          current_level?: number | null
          current_streak?: number | null
          display_name?: string | null
          experience_level?:
            | Database["public"]["Enums"]["experience_level"]
            | null
          total_xp?: number | null
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          current_level?: number | null
          current_streak?: number | null
          display_name?: string | null
          experience_level?:
            | Database["public"]["Enums"]["experience_level"]
            | null
          total_xp?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      award_badge: { Args: { _badge_slug: string }; Returns: boolean }
      award_eligible_badges: { Args: { _user: string }; Returns: Json }
      complete_session: {
        Args: {
          _notes?: string
          _rating?: number
          _skill_scores?: Json
          _training_id: string
        }
        Returns: Json
      }
      ensure_weekly_challenge: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_admin_count: { Args: Record<PropertyKey, never>; Returns: number }
      get_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          current_level: number
          current_streak: number
          display_name: string
          experience_level: Database["public"]["Enums"]["experience_level"]
          total_xp: number
          user_id: string
        }[]
      }
      get_training_catalog: {
        Args: Record<PropertyKey, never>
        Returns: {
          category_color_token: string
          category_icon: string
          category_name: string
          category_slug: string
          description: string
          drill_count: number
          duration_minutes: number
          id: string
          is_premium: boolean
          level: Database["public"]["Enums"]["experience_level"]
          locked: boolean
          stretching_subcategory_id: string
          thumbnail_url: string
          title: string
          training_group: Database["public"]["Enums"]["training_group"]
          warmup_subcategory_id: string
          xp_reward: number
        }[]
      }
      get_usage_summary: { Args: { _days?: number }; Returns: Json }
      get_weekly_challenge: { Args: Record<PropertyKey, never>; Returns: Json }
      goal_progress: {
        Args: {
          _metric: string
          _period: string
          _started_at: string
          _user: string
        }
        Returns: number
      }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_premium_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      level_from_xp: { Args: { _xp: number }; Returns: number }
      public_name_from_metadata: { Args: { _meta: Json }; Returns: string }
      settle_goals: { Args: { _user: string }; Returns: Json }
      weekly_challenge_count: {
        Args: { _challenge_id: string; _user: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "user"
      dominant_hand: "left" | "right" | "both"
      experience_level: "beginner" | "intermediate" | "advanced" | "pro"
      stretching_parent: "alongamentos" | "recuperacao"
      training_group: "fisico" | "tecnico" | "aquecimento" | "alongamento"
      video_source_type: "upload" | "youtube" | "vimeo" | "image"
      warmup_parent: "geral" | "gk"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      dominant_hand: ["left", "right", "both"],
      experience_level: ["beginner", "intermediate", "advanced", "pro"],
      stretching_parent: ["alongamentos", "recuperacao"],
      training_group: ["fisico", "tecnico", "aquecimento", "alongamento"],
      video_source_type: ["upload", "youtube", "vimeo", "image"],
      warmup_parent: ["geral", "gk"],
    },
  },
} as const
