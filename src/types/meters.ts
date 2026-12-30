export type MeterType = "electricity" | "water" | "heat";

export interface Meter {
  id: string;
  location_id: string;
  type: MeterType;
  serial_number: string;
  name: string | null;
  multiplier: number;
  calc_mode: MeterCalcMode;
  installed_month: string;
  removed_month: string | null;
  is_active: boolean;
  readings: Reading[];
}

export interface Organization {
  id: string;
  name: string;
}

export interface LocationItem {
  id: string;
  organization_id: string;
  name: string;
  address: string;
  organizations?: { name: string } | null;
  allowed_power_kw: number | null;
  heating_type: HeatingType | null;
  boiler_model: string | null;
  has_water: boolean;
  has_sewage: boolean;
  hall_lamps_info: string | null;
  ceiling_type: string | null;
  amount_inputs: number | null;
  input_breaker_1: string | null;
  input_breaker_2: string | null;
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
  multiplier: number;
  consumption: number;
  is_final: boolean;
  note: string | null;
  updated_by_email: string | null;
  updated_at: string | null;
}

export type CompletionFilter =
  "all" | "incomplete" | "complete";

export type MeterCalcMode = "add" | "subtract" | "ignore";

export interface SnackbarNotification {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info";
}

export type HeatingType =
  "central" | "solid_fuel" | "electric";

export const CEILING_SUGGESTIONS = [
  "Армстронг (подвесной)",
  "Грильято",
  "Гипсокартон",
  "Натяжной",
  "Бетон / окраска",
  "Реечный / металлический",
];

export const HEATING_LABELS: Record<HeatingType, string> = {
  central: "Центральное",
  solid_fuel: "Твердотопливный котёл",
  electric: "Электроотопление",
};
