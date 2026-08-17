/**
 * Hand-maintained Supabase schema types.
 * Keep in sync with supabase/migrations/*.sql — when the user has a live
 * project this can be regenerated with `supabase gen types typescript`.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  avatar_config: Json;
  coins: number;
  total_focus_seconds: number;
  streak_days: number;
  last_session_date: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & Pick<ProfileRow, "id" | "handle">;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
