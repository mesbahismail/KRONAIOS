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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      daily_challenges: {
        Row: {
          challenge_date: string
          challenge_type: string
          completed_at: string | null
          created_at: string
          gift_key: string
          id: string
          progress_value: number
          repeat_daily: boolean
          status: string
          target_value: number
          task_ids: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          challenge_date?: string
          challenge_type: string
          completed_at?: string | null
          created_at?: string
          gift_key: string
          id?: string
          progress_value?: number
          repeat_daily?: boolean
          status?: string
          target_value: number
          task_ids?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          challenge_date?: string
          challenge_type?: string
          completed_at?: string | null
          created_at?: string
          gift_key?: string
          id?: string
          progress_value?: number
          repeat_daily?: boolean
          status?: string
          target_value?: number
          task_ids?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          payload: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          payload?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          payload?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          user_id?: string
        }
        Relationships: []
      }
      finances: {
        Row: {
          amount: number
          created_at: string
          date_created: string
          id: string
          name: string
          note: string | null
          type: Database["public"]["Enums"]["krona_finance_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date_created?: string
          id?: string
          name: string
          note?: string | null
          type: Database["public"]["Enums"]["krona_finance_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date_created?: string
          id?: string
          name?: string
          note?: string | null
          type?: Database["public"]["Enums"]["krona_finance_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          created_at: string
          date_created: string
          due_date: string | null
          id: string
          name: string
          occurrence: Database["public"]["Enums"]["krona_occurrence"]
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date_created?: string
          due_date?: string | null
          id?: string
          name: string
          occurrence?: Database["public"]["Enums"]["krona_occurrence"]
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date_created?: string
          due_date?: string | null
          id?: string
          name?: string
          occurrence?: Database["public"]["Enums"]["krona_occurrence"]
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          body: string
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal: {
        Row: {
          app_settings: Json
          birthday: string | null
          city: string | null
          country: string | null
          created_at: string
          email_address: string
          first_name: string
          goal: string | null
          id: string
          last_name: string
          profession: string | null
          timezone: string | null
          updated_at: string
          user_id: string
          vacation_days: number
          work_hours_target_daily: number
          working_days: number[]
        }
        Insert: {
          app_settings?: Json
          birthday?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email_address: string
          first_name?: string
          goal?: string | null
          id?: string
          last_name?: string
          profession?: string | null
          timezone?: string | null
          updated_at?: string
          user_id: string
          vacation_days?: number
          work_hours_target_daily?: number
          working_days?: number[]
        }
        Update: {
          app_settings?: Json
          birthday?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email_address?: string
          first_name?: string
          goal?: string | null
          id?: string
          last_name?: string
          profession?: string | null
          timezone?: string | null
          updated_at?: string
          user_id?: string
          vacation_days?: number
          work_hours_target_daily?: number
          working_days?: number[]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birthday: string | null
          email: string | null
          first_name: string | null
          full_name: string | null
          id: string
          last_name: string | null
          role: string
          updated_at: string | null
          username: string | null
          website: string | null
        }
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id: string
          last_name?: string | null
          role?: string
          updated_at?: string | null
          username?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_name?: string | null
          role?: string
          updated_at?: string | null
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          deadline: string | null
          id: string
          name: string
          reminder: boolean
          time_assigned_minutes: number
          time_worked_minutes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deadline?: string | null
          id?: string
          name: string
          reminder?: boolean
          time_assigned_minutes?: number
          time_worked_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deadline?: string | null
          id?: string
          name?: string
          reminder?: boolean
          time_assigned_minutes?: number
          time_worked_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          date_created: string
          due_date: string | null
          id: string
          name: string
          occurrence: Database["public"]["Enums"]["krona_occurrence"]
          project_id: string | null
          sort_order: number | null
          subscription_value: number | null
          task_id: string | null
          type: string
          updated_at: string
          user_id: string
          vacation_end_date: string | null
        }
        Insert: {
          created_at?: string
          date_created?: string
          due_date?: string | null
          id?: string
          name: string
          occurrence?: Database["public"]["Enums"]["krona_occurrence"]
          project_id?: string | null
          sort_order?: number | null
          subscription_value?: number | null
          task_id?: string | null
          type: string
          updated_at?: string
          user_id: string
          vacation_end_date?: string | null
        }
        Update: {
          created_at?: string
          date_created?: string
          due_date?: string | null
          id?: string
          name?: string
          occurrence?: Database["public"]["Enums"]["krona_occurrence"]
          project_id?: string | null
          sort_order?: number | null
          subscription_value?: number | null
          task_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string
          vacation_end_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reminders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminders_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      routine: {
        Row: {
          activity_end_time: string
          activity_name: string
          activity_start_time: string
          created_at: string
          day_of_week: number | null
          id: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          activity_end_time: string
          activity_name: string
          activity_start_time: string
          created_at?: string
          day_of_week?: number | null
          id?: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          activity_end_time?: string
          activity_name?: string
          activity_start_time?: string
          created_at?: string
          day_of_week?: number | null
          id?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      routine_schedule: {
        Row: {
          created_at: string
          day_of_week: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          created_at: string
          duration_seconds: number
          id: string
          session_kind: string
          started_at: string
          task_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds: number
          id?: string
          session_kind: string
          started_at: string
          task_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          id?: string
          session_kind?: string
          started_at?: string
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          daily_goal_minutes: number
          deadline: string | null
          id: string
          name: string
          prioritized: boolean
          project_id: string | null
          reminder: boolean
          repeatable: boolean
          schedule_mode: string
          status: string
          time_assigned_minutes: number
          total_time_worked_minutes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          daily_goal_minutes?: number
          deadline?: string | null
          id?: string
          name: string
          prioritized?: boolean
          project_id?: string | null
          reminder?: boolean
          repeatable?: boolean
          schedule_mode?: string
          status?: string
          time_assigned_minutes?: number
          total_time_worked_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          daily_goal_minutes?: number
          deadline?: string | null
          id?: string
          name?: string
          prioritized?: boolean
          project_id?: string | null
          reminder?: boolean
          repeatable?: boolean
          schedule_mode?: string
          status?: string
          time_assigned_minutes?: number
          total_time_worked_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          ends_at: string | null
          lemon_customer_id: string | null
          lemon_order_id: string | null
          lemon_subscription_id: string | null
          portal_url: string | null
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
          variant_id: string | null
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          ends_at?: string | null
          lemon_customer_id?: string | null
          lemon_order_id?: string | null
          lemon_subscription_id?: string | null
          portal_url?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          ends_at?: string | null
          lemon_customer_id?: string | null
          lemon_order_id?: string | null
          lemon_subscription_id?: string | null
          portal_url?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
          variant_id?: string | null
        }
        Relationships: []
      }
      work: {
        Row: {
          created_at: string
          hours_rested_daily: number
          hours_worked_daily: number
          id: string
          updated_at: string
          user_id: string
          work_date: string
        }
        Insert: {
          created_at?: string
          hours_rested_daily?: number
          hours_worked_daily?: number
          id?: string
          updated_at?: string
          user_id: string
          work_date?: string
        }
        Update: {
          created_at?: string
          hours_rested_daily?: number
          hours_worked_daily?: number
          id?: string
          updated_at?: string
          user_id?: string
          work_date?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: { uid?: string }; Returns: boolean }
    }
    Enums: {
      krona_finance_type: "income" | "expense"
      krona_occurrence:
        | "none"
        | "daily"
        | "weekly"
        | "monthly"
        | "yearly"
        | "custom"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      krona_finance_type: ["income", "expense"],
      krona_occurrence: [
        "none",
        "daily",
        "weekly",
        "monthly",
        "yearly",
        "custom",
      ],
    },
  },
} as const
