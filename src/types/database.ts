export type RequestStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'cancelled'
export type UserRole = 'Creator' | 'Reviewer'
export type RequestAction = 'submit' | 'approve' | 'reject' | 'cancel'

export type RequestRow = {
  id: string
  title: string
  description: string
  status: RequestStatus
  created_by: string
  created_at: string
  updated_at: string
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          email: string
          role: UserRole
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          email: string
          role: UserRole
          created_at?: string
        }
        Update: never
        Relationships: []
      }
      requests: {
        Row: RequestRow
        Insert: {
          id?: string
          title: string
          description: string
          status?: RequestStatus
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Pick<RequestRow, 'title' | 'description' | 'status'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      transition_request: {
        Args: { p_request_id: string; p_action: RequestAction }
        Returns: RequestRow
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
