import { httpsCallable, type Functions } from "firebase/functions";
import { functions as _functions, firebaseReady } from "./firebase";
import type {
  Patient, Doctor, UsgReport, UsgTemplate, UsgScanType,
  FindingBlock, ObstetricData, UsgReportStatus, UsgVerifyResult, UsgDashboardStats,
  AbhaProfile, AbhaAccount,
} from "./types";

if (!firebaseReady) {
  console.warn("[USG] Firebase is not configured — add VITE_FIREBASE_* env vars and redeploy.");
}

const functions = _functions as Functions;

/**
 * Deep-strip `undefined` values from a payload before it hits the wire.
 * Firebase callables serialize `undefined` as JSON `null`, which then fails
 * strict server-side Zod `.optional()` validation. Removing the key entirely
 * makes the field genuinely absent. Intentional `null` values are preserved.
 */
function prune<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => prune(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = prune(v);
    }
    return out as T;
  }
  return value;
}

function callable<In, Out>(name: string) {
  const fn = httpsCallable<In, Out>(functions, name);
  return (data?: In) => fn(data === undefined ? undefined : prune(data));
}

// ───────────────────────── Reused from HMIS backend ────────────────────────

export const searchPatients = callable<
  { query?: string; limit?: number },
  { ok: true; results: Patient[] }
>("searchPatients");

export const createPatient = callable<
  {
    name: string;
    gender: "male" | "female" | "other";
    dob?: string;
    age?: number;
    phone?: string;
    email?: string;
    address?: string;
    payer_type?: "cash" | "pmjay" | "tpa";
  },
  { ok: true; patientId: string; uhid: string }
>("createPatient");

export const createDoctor = callable<
  {
    name: string;
    specialty?: string;
    qualification?: string;
    registration_no?: string;
    phone?: string;
    email?: string;
    department?: string;
    consultation_fee?: number;
  },
  { ok: true; doctorId: string }
>("createDoctor");

export const listDoctors = callable<
  Record<string, never>,
  { ok: true; doctors: Doctor[] }
>("listDoctors");

export const bootstrapHospital = callable<
  {
    hospitalName: string;
    uhidPrefix: string;
    address?: string;
    contactNumber?: string;
  },
  {
    ok: true;
    hospitalId: string;
    hospital: {
      id: string;
      name: string;
      uhid_prefix: string;
      address?: string;
      contact_number?: string;
    };
  }
>("bootstrapHospital");

// ────────────────────────────── USG functions ──────────────────────────────

export const createUsgDraft = callable<
  {
    patientId: string;
    patientName: string;
    uhid: string;
    age?: number | null;
    gender: "male" | "female" | "other";
    phone?: string | null;
    scanType: UsgScanType;
    referredBy?: string;
    referredById?: string;
    clinicalHistory?: string;
  },
  { ok: true; draftId: string }
>("createUsgDraft");

export const updateUsgDraft = callable<
  {
    draftId: string;
    clinicalHistory?: string;
    referredBy?: string;
    referredById?: string;
    findings?: Record<string, FindingBlock>;
    obstetric?: ObstetricData;
    impression?: string;
    recommendation?: string;
    imageUrls?: string[];
    radiologistId?: string;
    radiologistName?: string;
    radiologistRegNo?: string;
    signatureUrl?: string;
  },
  { ok: true }
>("updateUsgDraft");

export const finalizeUsgReport = callable<
  { draftId: string },
  { ok: true; reportId: string; reportNo: string; verificationCode: string }
>("finalizeUsgReport");

export const getUsgReport = callable<
  { reportId?: string; draftId?: string },
  { ok: true; report: UsgReport }
>("getUsgReport");

export const listUsgReports = callable<
  { patientId?: string; status?: UsgReportStatus; scanType?: UsgScanType; limit?: number },
  { ok: true; reports: UsgReport[] }
>("listUsgReports");

export const listUsgTemplates = callable<
  { scanType?: UsgScanType },
  { ok: true; templates: UsgTemplate[] }
>("listUsgTemplates");

export const upsertUsgTemplate = callable<
  { templateId?: string; template: Omit<UsgTemplate, "id"> },
  { ok: true; templateId: string }
>("upsertUsgTemplate");

export const generateUsgPdf = callable<
  { reportId: string },
  { ok: true; pdfUrl: string }
>("generateUsgPdf");

export const verifyUsgReport = callable<
  { code: string },
  { ok: true; result: UsgVerifyResult }
>("verifyUsgReport");

export const getUsgDashboardStats = callable<
  Record<string, never>,
  { ok: true; stats: UsgDashboardStats }
>("getUsgDashboardStats");

export const abhaRequestOtp = callable<
  {
    scope: "abha-enrol" | "abha-login";
    channel: "aadhaar" | "mobile" | "abha-number" | "abha-address";
    value: string;
  },
  { ok: true; txnId: string; sentTo?: string }
>("abhaRequestOtp");

export const abhaVerifyOtp = callable<
  {
    scope: "abha-enrol" | "abha-login";
    channel?: "aadhaar" | "mobile" | "abha-number" | "abha-address";
    txnId: string;
    otp: string;
    mobile?: string;
  },
  {
    ok: true;
    profile?: AbhaProfile;
    accounts?: AbhaAccount[];
    token?: string;
    txnId?: string;
  }
>("abhaVerifyOtp");

export const abhaSelectAccount = callable<
  { token: string },
  { ok: true; profile: AbhaProfile }
>("abhaSelectAccount");

export const abhaScanQr = callable<
  { qrPayload: string },
  { ok: true; profile: AbhaProfile }
>("abhaScanQr");
