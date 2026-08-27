export interface LineItem {
  item: string;
  cost: number;
}

export type EventStatus = "draft" | "requested" | "approved" | "denied" | "too_late";

export interface PumsaEvent {
  id: string;
  user_id: string;
  event_name: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  person_in_charge: string;
  person_in_charge_email: string | null;
  agenda: string | null;
  line_items: LineItem[];
  total_cost: number;
  status: EventStatus;
  funding_sources: string[];
  photo_url: string | null;
  photo_uploaded_at: string | null;
  created_at: string;
  updated_at: string;
  // computed, added by the API
  request_deadline?: string | null;
  is_too_late?: boolean;
  lead_weeks?: number;
}

export interface SessionUser {
  id: string;
  name: string;
  isAdmin: boolean;
}

export const FUNDING_SOURCE_OPTIONS = [
  "Projects Board",
  "Alcohol Initiative",
  "Carl Fields",
  "USG Special Events",
  "Other",
];
