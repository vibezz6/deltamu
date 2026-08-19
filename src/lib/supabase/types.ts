/**
 * Hand-written Supabase `Database` type.
 *
 * Mirrors supabase/migrations/0001_schema.sql closely enough for typed queries
 * (`createClient<Database>()` → `.from('lessons').select()` is fully typed).
 * When a live project exists this can be regenerated with the Supabase CLI
 * (`supabase gen types typescript`), but the shape below is the source of truth
 * until then.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProblemKind = "multiple_choice" | "numeric" | "short";
export type ProgressStatus = "not_started" | "started" | "completed";
export type PlanItemState =
  | "locked"
  | "available"
  | "in_progress"
  | "done"
  | "skipped";
export type NoteBlockType =
  | "text"
  | "heading"
  | "checklist"
  | "image"
  | "divider";

export interface Database {
  public: {
    Tables: {
      subjects: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          icon: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      topics: {
        Row: {
          id: string;
          subject_id: string;
          slug: string;
          title: string;
          description: string | null;
          difficulty: number | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          slug: string;
          title: string;
          description?: string | null;
          difficulty?: number | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          slug?: string;
          title?: string;
          description?: string | null;
          difficulty?: number | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topics_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          id: string;
          topic_id: string;
          slug: string;
          title: string;
          summary: string | null;
          difficulty: number | null;
          content: Json;
          est_minutes: number | null;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          topic_id: string;
          slug: string;
          title: string;
          summary?: string | null;
          difficulty?: number | null;
          content?: Json;
          est_minutes?: number | null;
          sort_order?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          topic_id?: string;
          slug?: string;
          title?: string;
          summary?: string | null;
          difficulty?: number | null;
          content?: Json;
          est_minutes?: number | null;
          sort_order?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      problems: {
        Row: {
          id: string;
          lesson_id: string;
          kind: ProblemKind;
          prompt: string;
          choices: Json | null;
          answer: Json | null;
          explanation: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          lesson_id: string;
          kind: ProblemKind;
          prompt: string;
          choices?: Json | null;
          answer?: Json | null;
          explanation?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          lesson_id?: string;
          kind?: ProblemKind;
          prompt?: string;
          choices?: Json | null;
          answer?: Json | null;
          explanation?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "problems_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          terms_accepted_at: string | null;
          onboarding_completed_at: string | null;
          active_plan_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          terms_accepted_at?: string | null;
          onboarding_completed_at?: string | null;
          active_plan_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          terms_accepted_at?: string | null;
          onboarding_completed_at?: string | null;
          active_plan_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          status: ProgressStatus;
          self_check: string | null;
          score: number | null;
          time_spent_seconds: number;
          started_at: string | null;
          completed_at: string | null;
          updated_at: string;
          cursor: Json | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          status?: ProgressStatus;
          self_check?: string | null;
          score?: number | null;
          time_spent_seconds?: number;
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
          cursor?: Json | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          status?: ProgressStatus;
          self_check?: string | null;
          score?: number | null;
          time_spent_seconds?: number;
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
          cursor?: Json | null;
        };
        Relationships: [];
      };
      lesson_attempts: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          problem_id: string;
          is_correct: boolean | null;
          selected: Json | null;
          attempt_no: number | null;
          mistake_type: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          problem_id: string;
          is_correct?: boolean | null;
          selected?: Json | null;
          attempt_no?: number | null;
          mistake_type?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          problem_id?: string;
          is_correct?: boolean | null;
          selected?: Json | null;
          attempt_no?: number | null;
          mistake_type?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      review_items: {
        Row: {
          id: string;
          user_id: string;
          problem_id: string;
          due_at: string | null;
          interval_days: number;
          streak: number;
          last_reviewed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          problem_id: string;
          due_at?: string | null;
          interval_days?: number;
          streak?: number;
          last_reviewed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          problem_id?: string;
          due_at?: string | null;
          interval_days?: number;
          streak?: number;
          last_reviewed_at?: string | null;
        };
        Relationships: [];
      };
      placement_sessions: {
        Row: {
          id: string;
          user_id: string;
          status: string;
          result: Json | null;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          status?: string;
          result?: Json | null;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          status?: string;
          result?: Json | null;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      placement_responses: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          problem_id: string | null;
          is_correct: boolean | null;
          selected: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          problem_id?: string | null;
          is_correct?: boolean | null;
          selected?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string;
          problem_id?: string | null;
          is_correct?: boolean | null;
          selected?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          generated_from: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id?: string | null;
          generated_from?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string | null;
          generated_from?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      plan_items: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string;
          topic_id: string | null;
          state: PlanItemState;
          sort_order: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id: string;
          topic_id?: string | null;
          state?: PlanItemState;
          sort_order?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_id?: string;
          topic_id?: string | null;
          state?: PlanItemState;
          sort_order?: number;
        };
        Relationships: [];
      };
      notebooks: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          color: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string | null;
          color?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string | null;
          color?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          notebook_id: string | null;
          parent_note_id: string | null;
          lesson_id: string | null;
          title: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          notebook_id?: string | null;
          parent_note_id?: string | null;
          lesson_id?: string | null;
          title?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          notebook_id?: string | null;
          parent_note_id?: string | null;
          lesson_id?: string | null;
          title?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      uploads: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string | null;
          note_id: string | null;
          storage_path: string | null;
          mime: string | null;
          size_bytes: number | null;
          width: number | null;
          height: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id?: string | null;
          note_id?: string | null;
          storage_path?: string | null;
          mime?: string | null;
          size_bytes?: number | null;
          width?: number | null;
          height?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string | null;
          note_id?: string | null;
          storage_path?: string | null;
          mime?: string | null;
          size_bytes?: number | null;
          width?: number | null;
          height?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      note_blocks: {
        Row: {
          id: string;
          user_id: string;
          note_id: string;
          type: NoteBlockType;
          content: Json | null;
          upload_id: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          note_id: string;
          type: NoteBlockType;
          content?: Json | null;
          upload_id?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          note_id?: string;
          type?: NoteBlockType;
          content?: Json | null;
          upload_id?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      activity_days: {
        Row: {
          id: string;
          user_id: string;
          day: string;
          studied: boolean;
          minutes: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          day: string;
          studied?: boolean;
          minutes?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          day?: string;
          studied?: boolean;
          minutes?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}

/** Convenience row aliases. */
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
