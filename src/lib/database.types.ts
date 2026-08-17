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

export type SessionRow = {
  id: string;
  user_id: string;
  room_id: string | null;
  started_at: string;
  planned_seconds: number;
  ended_at: string | null;
  completed: boolean;
  coins_awarded: number;
  task_label: string;
  created_at: string;
};

export type TaskRow = {
  id: string;
  session_id: string;
  user_id: string;
  label: string;
  done: boolean;
  position: number;
  created_at: string;
};

export type RoomRow = {
  id: string;
  kind: "cafe" | "library";
  visibility: "public" | "private";
  owner_id: string;
  capacity: number;
  created_at: string;
};

export type FriendshipRow = {
  user_id: string;
  friend_id: string;
  status: "pending" | "accepted";
  created_at: string;
};

export type CosmeticRow = {
  id: string;
  slot: "hat" | "hair" | "top" | "desk";
  name: string;
  price_coins: number;
  rarity: "common" | "nice" | "rare";
  mesh_key: string;
  sort: number;
};

export type UnlockRow = {
  user_id: string;
  cosmetic_id: string;
  acquired_at: string;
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
      sessions: {
        Row: SessionRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      tasks: {
        Row: TaskRow;
        Insert: Pick<TaskRow, "session_id" | "user_id" | "label"> &
          Partial<Pick<TaskRow, "done" | "position">>;
        Update: Partial<Pick<TaskRow, "label" | "done" | "position">>;
        Relationships: [];
      };
      cosmetics: {
        Row: CosmeticRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      rooms: {
        Row: RoomRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      friendships: {
        Row: FriendshipRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      unlocks: {
        Row: UnlockRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      coins_for: {
        Args: { planned_seconds: number };
        Returns: number;
      };
      start_session: {
        Args: { p_planned_seconds: number; p_task_label?: string };
        Returns: SessionRow;
      };
      complete_session: {
        Args: { p_session_id: string };
        Returns: SessionRow;
      };
      abandon_session: {
        Args: { p_session_id: string };
        Returns: SessionRow;
      };
      get_active_session: {
        Args: Record<string, never>;
        Returns: Json;
      };
      purchase_cosmetic: {
        Args: { p_cosmetic_id: string };
        Returns: ProfileRow;
      };
      request_friend: {
        Args: { p_handle: string };
        Returns: string;
      };
      respond_friend: {
        Args: { p_user_id: string; p_accept: boolean };
        Returns: undefined;
      };
      remove_friend: {
        Args: { p_other: string };
        Returns: undefined;
      };
      friends_overview: {
        Args: Record<string, never>;
        Returns: Json;
      };
      create_private_room: {
        Args: { p_kind: string };
        Returns: RoomRow;
      };
      get_room: {
        Args: { p_room_id: string };
        Returns: RoomRow | null;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
