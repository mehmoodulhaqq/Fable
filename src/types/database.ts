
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
          followers_count: number;
          following_count: number;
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
          followers_count?: number;
          following_count?: number;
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
          followers_count?: number;
          following_count?: number;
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
          id?: string;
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
          description: string;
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
          description?: string;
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
          description?: string;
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
      character_private_details: {
        Row: {
          character_id: string;
          definition: string;
          speaking_style: string;
          updated_at: string;
        };
        Insert: {
          character_id?: string;
          definition?: string;
          speaking_style?: string;
          updated_at?: string;
        };
        Update: {
          character_id?: string;
          definition?: string;
          speaking_style?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      character_greetings: {
        Row: {
          id: string;
          character_id: string;
          content: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          character_id: string;
          content: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          character_id?: string;
          content?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          character_id: string;
          creator_id: string;
          started_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          character_id?: string;
          creator_id?: string;
          started_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          character_id?: string;
          creator_id?: string;
          started_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversation_messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          role?: "user" | "assistant";
          content?: string;
        };
        Relationships: [];
      };
      memories: {
        Row: {
          id: string;
          character_id: string;
          user_id: string | null;
          kind: "preference" | "event" | "backstory";
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          character_id: string;
          user_id?: string | null;
          kind: "preference" | "event" | "backstory";
          content: string;
        };
        Update: {
          id?: string;
          character_id?: string;
          user_id?: string | null;
          kind?: "preference" | "event" | "backstory";
          content?: string;
        };
        Relationships: [];
      };
      groups: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          creator_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          creator_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          creator_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          group_id: string;
          character_id: string;
        };
        Insert: {
          group_id: string;
          character_id: string;
        };
        Update: {
          group_id?: string;
          character_id?: string;
        };
        Relationships: [];
      };
      gallery_items: {
        Row: {
          id: string;
          user_id: string;
          image_url: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          image_url: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          image_url?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      profiles_public: {
        Row: {
          id: string;
          display_name: string;
          username: string | null;
          avatar_url: string | null;
          description: string | null;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
