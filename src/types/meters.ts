export type MeterType = "electricity" | "water" | "heat";

export interface Reading {
  id: string;
  meter_id: string;
  period_month: string; // 'YYYY-MM-01'
  previous_value: number;
  current_value: number;
  consumption: number;
  is_final: boolean;
  note: string | null;
}

export interface Meter {
  id: string;
  location_id: string;
  type: MeterType;
  serial_number: string;
  name: string | null;
  installed_month: string; // 'YYYY-MM-01'
  removed_month: string | null;
  is_active: boolean;
  readings: Reading[];
}

export interface LocationItem {
  id: string;
  name: string;
  address: string;
  meters: Meter[];
}

export interface ReplaceMeterPayload {
  oldMeter: Meter;
  oldPrevValue: number;
  oldFinalValue: number;
  reason: string;
  newSerialNumber: string;
  newInitialValue: number;
  newCurrentValue?: number;
}

export interface OrgMember {
  id: string;
  organization_id: string;
  user_id: string | null;
  invited_email: string;
  role: "owner" | "member";
}

export interface Reading {
  id: string;
  meter_id: string;
  period_month: string;
  previous_value: number;
  current_value: number;
  consumption: number;
  is_final: boolean;
  note: string | null;
  updated_by_email: string | null;
  updated_at: string | null;
}
