export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          username: string | null;
          description: string | null;
          avatar_url: string | null;
          interests: string[];
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          username?: string | null;
          description?: string | null;
          avatar_url?: string | null;
          interests?: string[];
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          username?: string | null;
          description?: string | null;
          avatar_url?: string | null;
          interests?: string[];
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      characters: {
        Row: {
          id: string;
          creator_id: string | null;
          name: string;
          tagline: string;
          avatar_url: string | null;
          visibility: "public" | "private";
          chat_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          creator_id?: string | null;
          name: string;
          tagline?: string;
          avatar_url?: string | null;
          visibility?: "public" | "private";
          chat_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string | null;
          name?: string;
          tagline?: string;
          avatar_url?: string | null;
          visibility?: "public" | "private";
          chat_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      character_categories: {
        Row: {
          character_id: string;
          category_id: string;
        };
        Insert: {
          character_id: string;
          category_id: string;
        };
        Update: {
          character_id?: string;
          category_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
