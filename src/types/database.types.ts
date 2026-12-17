export type UserRole = "CREATOR" | "REVIEWER";

export type RequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type RequestAction =
  | "CREATED"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          role: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          role?: UserRole;
          created_at?: string;
        };
        Relationships: [];
      };
      requests: {
        Row: {
          id: string;
          title: string;
          description: string;
          status: RequestStatus;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          status?: RequestStatus;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          status?: RequestStatus;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      request_activity: {
        Row: {
          id: string;
          request_id: string;
          performed_by: string | null;
          action: RequestAction;
          previous_status: RequestStatus | null;
          new_status: RequestStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          performed_by?: string | null;
          action: RequestAction;
          previous_status?: RequestStatus | null;
          new_status: RequestStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          performed_by?: string | null;
          action?: RequestAction;
          previous_status?: RequestStatus | null;
          new_status?: RequestStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "request_activity_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "request_activity_performed_by_fkey";
            columns: ["performed_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      UserRole: UserRole;
      RequestStatus: RequestStatus;
      RequestAction: RequestAction;
    };
    CompositeTypes: Record<string, never>;
  };
}
