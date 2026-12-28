export interface Branch {
  id: string;
  name: string;
  country: string;
  currency_code: string;
  description: string | null;
  is_active: boolean;
  created_by: string | null;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}
