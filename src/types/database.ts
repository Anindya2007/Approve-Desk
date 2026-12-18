export type UserRole = "ADMIN" | "CREATOR" | "REVIEWER";

export type AccountStatus = "ACTIVE" | "SUSPENDED";

export type RequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type RequestAction =
  | "CREATED"
  | "SUBMITTED"
  | "REVISED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  created_at: string;
}

export interface RequestRow {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  created_by: string;
  review_description: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RequestWithUsers extends RequestRow {
  creator_name: string;
  reviewer_name: string | null;
}

export interface RequestActivityRow {
  id: string;
  request_id: string;
  performed_by: string | null;
  action: RequestAction;
  previous_status: RequestStatus | null;
  new_status: RequestStatus;
  review_description: string | null;
  created_at: string;
  performer_name?: string | null;
}

export interface AdminActivityRow {
  id: string;
  performed_by: string;
  affected_user_id: string;
  action: string;
  previous_value: string;
  new_value: string;
  created_at: string;
  performer_name: string;
  affected_user_name: string;
  affected_user_email: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  request_id: string;
  message: string;
  type: "APPROVED" | "REJECTED";
  reviewer_name: string;
  review_description: string;
  is_read: boolean;
  created_at: string;
}
