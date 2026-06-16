import { Timestamp } from "firebase/firestore";

// ───────────────────────── Shared with Ekansh HMIS ─────────────────────────

export interface Patient {
  id: string;
  uhid: string;
  name: string;
  gender: "male" | "female" | "other";
  dob: Timestamp | null;
  age: number | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  payer_type: "cash" | "pmjay" | "tpa";
  abha_id?: string | null;
  abha_address?: string | null;
  abha_kyc_level?: "full_kyc" | "mobile_only" | "unverified";
  abha_verified?: boolean;
  abha_verified_at?: Timestamp | null;
  hospital_id?: string;
  registered_at?: any;
  active?: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialty?: string;
  qualification?: string;
  registration_no?: string;
  phone?: string;
  email?: string;
  department?: string;
  active: boolean;
}

// ───────────────────────────── USG domain ──────────────────────────────────

export type UsgScanType =
  | "abdomen_pelvis"
  | "obstetric"
  | "pelvis_tvs"
  | "kub"
  | "thyroid"
  | "generic";

export const SCAN_TYPE_LABELS: Record<UsgScanType, string> = {
  abdomen_pelvis: "Abdomen + Pelvis",
  obstetric: "Obstetric (OB)",
  pelvis_tvs: "Pelvis / TVS",
  kub: "KUB / Renal",
  thyroid: "Thyroid / Neck",
  generic: "Generic / Other",
};

/** A measurement field definition inside a template section. */
export interface TemplateMeasurement {
  key: string;
  label: string;
  unit?: string;
}

/** One organ/region section in a scan template. */
export interface UsgSection {
  key: string;
  label: string;
  normalText: string;
  measurements?: TemplateMeasurement[];
}

export interface UsgTemplate {
  id: string;
  scanType: UsgScanType;
  name: string;
  isDefault: boolean;
  sections: UsgSection[];
}

/** A filled-in finding for one section in an actual report. */
export interface FindingBlock {
  text: string;
  measurements?: Record<string, string>;
}

/** Obstetric-specific computed/entered data. */
export interface ObstetricData {
  lmp?: string;            // ISO date
  gaLmpDays?: number;      // GA from LMP, in days
  biometry?: { bpd?: number; hc?: number; ac?: number; fl?: number }; // mm
  gaBiometryDays?: number; // averaged GA from biometry, in days
  efwGrams?: number;       // Hadlock estimated fetal weight
  eddIso?: string;         // estimated due date
  afi?: number;            // amniotic fluid index (cm)
  fhr?: number;            // fetal heart rate (bpm)
  presentation?: string;
  placenta?: string;
  liquor?: string;
}

export type UsgReportStatus = "draft" | "verified" | "finalized";

export interface UsgReport {
  id: string;
  hospital_id: string;
  patient_id: string;
  uhid: string;
  patientName: string;
  age: number | null;
  gender: "male" | "female" | "other";
  phone: string | null;
  scanType: UsgScanType;
  referredBy?: string;
  referredById?: string;
  clinicalHistory?: string;
  findings: Record<string, FindingBlock>;
  obstetric?: ObstetricData;
  impression: string;
  recommendation?: string;
  imageUrls: string[];
  radiologistId?: string;
  radiologistName?: string;
  radiologistRegNo?: string;
  signatureUrl?: string;
  status: UsgReportStatus;
  verificationCode?: string;
  pdfUrl?: string;
  reportNo?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  finalizedAt?: Timestamp | null;
  created_by?: string;
}

/** Public payload returned by the verify page (no PII beyond what's printed). */
export interface UsgVerifyResult {
  patientName: string;
  scanType: UsgScanType;
  reportNo?: string;
  radiologistName?: string;
  hospitalName?: string;
  finalizedAt?: unknown;
  pdfUrl?: string;
}

export interface UsgDashboardStats {
  todayCount: number;
  draftCount: number;
  finalizedToday: number;
  totalReports: number;
}

// ---- ABHA profile (returned from ABDM APIs) ----
export interface AbhaProfile {
  abha_number: string;
  abha_address: string;
  name: string;
  gender: string;
  dob: string;
  mobile: string;
  kyc_status: string;
  photo?: string;
}

// One ABHA account linked to a mobile (a mobile can be linked to up to ~6).
export interface AbhaAccount {
  abha_number: string;
  abha_address: string;
  name: string;
  gender?: string;
  dob?: string;
  kyc_verified?: boolean;
  photo?: string;
}
