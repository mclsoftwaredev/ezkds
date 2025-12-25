

export interface Modifier {
  uid: string;
  name: string;
  price_money?: { amount: number; currency: string };
}

export interface LineItem {
  uid: string;
  name: string;
  quantity: string;
  note?: string;
  modifiers?: Modifier[];
  variation_name?: string;
}

export enum OrderState {
  OPEN = 'OPEN',
  COMPLETED = 'COMPLETED',
  CANCELED = 'CANCELED'
}

export interface Order {
  id: string;
  location_id: string;
  created_at: string; // ISO 8601
  state: OrderState;
  line_items: LineItem[];
  total_money: { amount: number; currency: string };
  ticket_name?: string; // Often used for "Table 4" or customer name
  note?: string;
  fulfillment_type?: string; // 'For Here', 'Pick Up', 'Delivery'
}

export interface KdsStats {
  avgBumpTime: number; // seconds
  openTicketCount: number;
  completedCount: number;
}

export interface AppSettings {
  appBackgroundColor: string;
  ticketBackgroundColor: string;
  lateTicketColor: string;
  lateThresholdMinutes: number;
  soundEnabled: boolean;
  selectedSound: string;
  pollingInterval: number; // Seconds
  voiceAnnouncementsEnabled: boolean; // Read orders aloud
}

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  status: number;
  data: any;
}