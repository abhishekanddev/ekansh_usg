import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  X, QrCode, Loader2, CheckCircle2, Smartphone, Phone, IdCard,
  AtSign, Fingerprint, ChevronLeft, UserPlus, ExternalLink, ShieldCheck,
} from "lucide-react";
import { createPatient, abhaRequestOtp, abhaVerifyOtp, abhaSelectAccount, abhaScanQr } from "../lib/callables";
import type { AbhaProfile, AbhaAccount, Patient } from "../lib/types";

interface Props {
  onClose: () => void;
  onCreated: (patient: Patient) => void;
}

// Identification methods the front desk can use.
type Method = "mobile" | "abha-number" | "abha-address" | "aadhaar";
type Stage = "choose" | "otp" | "select" | "no-account" | "verified";

const METHODS: { key: Method; label: string; icon: typeof Phone; hint: string; scope: "abha-login" | "abha-enrol" }[] = [
  { key: "mobile", label: "Mobile Number", icon: Phone, hint: "ABHA-linked mobile", scope: "abha-login" },
  { key: "abha-number", label: "ABHA Number", icon: IdCard, hint: "14-digit ABHA", scope: "abha-login" },
  { key: "abha-address", label: "ABHA Address", icon: AtSign, hint: "e.g. name@sbx", scope: "abha-login" },
  { key: "aadhaar", label: "Aadhaar (create ABHA)", icon: Fingerprint, hint: "No ABHA yet", scope: "abha-enrol" },
];

const ABHA_PORTAL_URL = "https://abha.abdm.gov.in/abha/v3/register";

export function RegisterPatientDrawer({ onClose, onCreated }: Props) {
  const { register, handleSubmit, setValue, formState: { isSubmitting } } = useForm<{
    name: string;
    gender: "male" | "female" | "other";
    dob: string;
    age: string;
    phone: string;
    email: string;
    address: string;
    payer_type: "cash" | "pmjay" | "tpa";
  }>();

  // ABHA wizard state
  const [stage, setStage] = useState<Stage>("choose");
  const [method, setMethod] = useState<Method>("mobile");
  const [value, setValue_] = useState("");   // mobile / abha no / address / aadhaar
  const [otp, setOtp] = useState("");
  const [abhaMobile, setAbhaMobile] = useState("");  // mobile to link when creating ABHA via Aadhaar
  const [txnId, setTxnId] = useState("");
  const [loginToken, setLoginToken] = useState("");
  const [accounts, setAccounts] = useState<AbhaAccount[]>([]);
  const [abhaProfile, setAbhaProfile] = useState<AbhaProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const [abhaError, setAbhaError] = useState("");

  const activeMethod = METHODS.find(m => m.key === method)!;

  function resetWizard() {
    setStage("choose"); setValue_(""); setOtp(""); setTxnId("");
    setLoginToken(""); setAccounts([]); setAbhaError("");
  }

  // ── Step 1: send OTP for the chosen method ──
  async function handleSendOtp() {
    setBusy(true); setAbhaError("");
    try {
      const channel = method; // backend accepts mobile | abha-number | abha-address | aadhaar
      const res = await abhaRequestOtp({ scope: activeMethod.scope, channel, value });
      setTxnId(res.data.txnId);
      setStage("otp");
    } catch (err: any) {
      setAbhaError(friendlyAbha(err.message));
    } finally {
      setBusy(false);
    }
  }

  // ── Step 2: verify OTP ──
  async function handleVerifyOtp() {
    setBusy(true); setAbhaError("");
    try {
      const res = await abhaVerifyOtp({
        scope: activeMethod.scope,
        channel: method,
        txnId,
        otp,
        mobile: method === "aadhaar" ? abhaMobile : undefined,
      });
      // Enrol (Aadhaar create) returns a profile straight away.
      if (res.data.profile) {
        applyProfile(res.data.profile);
        return;
      }
      // Login returns the X-token + the list of ABHAs on this identifier.
      const list = res.data.accounts ?? [];
      const token = res.data.token ?? "";
      setLoginToken(token);
      setTxnId(res.data.txnId ?? txnId);
      if (list.length === 0) {
        setStage("no-account");
      } else if (list.length === 1) {
        // Single account: enrich with full demographics via the X-token.
        await pickAccount(list[0], token, true);
      } else {
        setAccounts(list);
        setStage("select");
      }
    } catch (err: any) {
      setAbhaError(friendlyAbha(err.message));
    } finally {
      setBusy(false);
    }
  }

  // ── Step 3: use a selected account ──
  // The accounts[] list already carries name / ABHA number / address / photo.
  // For a single account we enrich with gender/dob via GET /profile/account
  // (X-token scoped). For multi-account we use the row directly — the X-token
  // is bound to the primary ABHA, so fetching would return the wrong person.
  async function pickAccount(acc: AbhaAccount, token = loginToken, enrich = false) {
    setBusy(true); setAbhaError("");
    try {
      if (enrich && token) {
        try {
          const res = await abhaSelectAccount({ token });
          applyProfile(mergeProfile(profileFromAccount(acc), res.data.profile));
          return;
        } catch {
          // Enrichment failed — fall back to the list row.
        }
      }
      applyProfile(profileFromAccount(acc));
    } finally {
      setBusy(false);
    }
  }

  async function handleScanQr() {
    setBusy(true); setAbhaError("");
    try {
      const qr = prompt("Paste ABHA QR payload (from scanner):");
      if (!qr) { setBusy(false); return; }
      const res = await abhaScanQr({ qrPayload: qr });
      applyProfile(res.data.profile);
    } catch (err: any) {
      setAbhaError(friendlyAbha(err.message));
    } finally {
      setBusy(false);
    }
  }

  function applyProfile(profile: AbhaProfile) {
    setAbhaProfile(profile);
    setStage("verified");
    if (profile.name) setValue("name", profile.name);
    if (profile.gender) setValue("gender", profile.gender.toLowerCase() as any);
    if (profile.dob) setValue("dob", normalizeDob(profile.dob));
    if (profile.mobile) setValue("phone", profile.mobile);
  }

  async function onSubmit(data: any) {
    const payload: any = {
      name: data.name,
      gender: data.gender,
      payer_type: data.payer_type || "cash",
    };
    if (data.dob) payload.dob = data.dob;
    if (data.age) payload.age = parseInt(data.age);
    if (data.phone) payload.phone = data.phone;
    if (data.email) payload.email = data.email;
    if (data.address) payload.address = data.address;
    if (abhaProfile) {
      payload.abha_id = abhaProfile.abha_number;
      payload.abha_address = abhaProfile.abha_address;
      payload.abha_kyc_level = abhaProfile.kyc_status === "VERIFIED" ? "full_kyc" : "mobile_only";
      payload.abha_verified = true;
    }
    const res = await createPatient(payload);
    onCreated({
      id: res.data.patientId,
      uhid: res.data.uhid,
      name: payload.name,
      gender: payload.gender,
      dob: payload.dob || undefined,
      age: payload.age ?? null,
      phone: payload.phone ?? null,
      email: payload.email ?? null,
      address: payload.address ?? null,
      payer_type: payload.payer_type,
      abha_id: payload.abha_id || null,
      abha_address: payload.abha_address || null,
      abha_kyc_level: payload.abha_kyc_level || "unverified",
      abha_verified: !!payload.abha_verified,
    });
  }

  // input config per method
  const inputCfg: Record<Method, { placeholder: string; maxLength?: number; inputMode?: "numeric" | "text" }> = {
    "mobile": { placeholder: "10-digit mobile", maxLength: 10, inputMode: "numeric" },
    "abha-number": { placeholder: "14-digit ABHA number", maxLength: 17, inputMode: "numeric" },
    "abha-address": { placeholder: "name@abdm", inputMode: "text" },
    "aadhaar": { placeholder: "12-digit Aadhaar", maxLength: 12, inputMode: "numeric" },
  };
  const cfg = inputCfg[method];
  // ABHA address: must have @ with a known CM domain — "abdm" (prod) or "sbx"
  // (sandbox). Catches the @adbm typo while accepting sandbox addresses.
  const abhaAddressValid = /^[^@]+@[^@]*(abdm|sbx)[^@]*$/.test(value);
  const canSend = method === "abha-address"
    ? abhaAddressValid
    : value.replace(/\D/g, "").length >= (method === "mobile" ? 10 : method === "aadhaar" ? 12 : 14);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white shadow-xl flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <h2 className="text-lg font-bold">Register New Patient</h2>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded hover:bg-[var(--color-bg)]">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 p-5 space-y-5">
          {/* ─────────── ABHA Verification ─────────── */}
          <div className="rounded-xl border border-[var(--color-abha)] bg-[#f0fdf4] p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-semibold text-[var(--color-abha)]">
                <ShieldCheck size={18} /> ABHA Verification
              </div>
              {stage !== "choose" && stage !== "verified" && (
                <button onClick={resetWizard} className="text-xs text-[var(--color-muted)] flex items-center gap-1 hover:text-[var(--color-text)]">
                  <ChevronLeft size={13} /> Back
                </button>
              )}
            </div>

            {/* Stage: choose method */}
            {stage === "choose" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {METHODS.map(m => {
                    const Icon = m.icon;
                    const active = method === m.key;
                    return (
                      <button
                        key={m.key}
                        onClick={() => { setMethod(m.key); setValue_(""); setAbhaError(""); }}
                        className={`text-left rounded-lg border px-3 py-2.5 transition-all ${active
                          ? "border-[var(--color-abha)] bg-white ring-1 ring-[var(--color-abha)]"
                          : "border-[var(--color-border)] bg-white/60 hover:border-[var(--color-abha)]"
                          }`}
                      >
                        <Icon size={16} className={active ? "text-[var(--color-abha)]" : "text-[var(--color-muted)]"} />
                        <div className="text-[13px] font-semibold mt-1">{m.label}</div>
                        <div className="text-[11px] text-[var(--color-muted)]">{m.hint}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    className="input flex-1"
                    placeholder={cfg.placeholder}
                    maxLength={cfg.maxLength}
                    inputMode={cfg.inputMode}
                    value={value}
                    onChange={(e) => setValue_(e.target.value)}
                  />
                  <button onClick={handleSendOtp} disabled={!canSend || busy} className="btn btn-primary flex items-center gap-1 whitespace-nowrap">
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Smartphone size={14} />} Send OTP
                  </button>
                </div>
                {method === "abha-address" && value.includes("@") && !abhaAddressValid && (
                  <p className="text-xs text-amber-600">Domain should be <span className="font-mono font-semibold">abdm</span> or <span className="font-mono font-semibold">sbx</span> — e.g. <span className="font-mono">name@abdm</span></p>
                )}

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-[var(--color-border)]" />
                  <span className="text-[11px] text-[var(--color-faint)]">or</span>
                  <div className="flex-1 h-px bg-[var(--color-border)]" />
                </div>
                <button onClick={handleScanQr} disabled={busy} className="btn w-full flex items-center justify-center gap-2">
                  <QrCode size={16} /> Scan ABHA / Ayushman QR
                </button>
              </div>
            )}

            {/* Stage: OTP entry */}
            {stage === "otp" && (
              <div className="space-y-3">
                <p className="text-sm text-[var(--color-muted)]">
                  Enter the OTP sent by ABDM to the {method === "aadhaar" ? "Aadhaar-linked" : ""} mobile.
                  <span className="block text-[11px] text-[var(--color-faint)] mt-1">Sandbox tip: use <span className="font-mono font-semibold">123456</span>.</span>
                </p>
                <input
                  className="input w-full text-center tracking-[0.4em] font-mono text-lg"
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                />
                {method === "aadhaar" && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Mobile for ABHA *</label>
                    <input
                      className="input w-full"
                      placeholder="10-digit mobile to link"
                      inputMode="numeric"
                      maxLength={10}
                      value={abhaMobile}
                      onChange={(e) => setAbhaMobile(e.target.value.replace(/\D/g, ""))}
                    />
                    <p className="text-[11px] text-[var(--color-muted)] mt-1">Required — the mobile linked to the new ABHA for communication.</p>
                  </div>
                )}
                <button
                  onClick={handleVerifyOtp}
                  disabled={busy || otp.length < 4 || (method === "aadhaar" && abhaMobile.length < 10)}
                  className="btn btn-primary w-full flex items-center justify-center gap-2"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Verify OTP
                </button>
              </div>
            )}

            {/* Stage: pick from multiple linked ABHAs */}
            {stage === "select" && (
              <div className="space-y-2">
                <p className="text-sm text-[var(--color-muted)]">This mobile is linked to {accounts.length} ABHA accounts. Select the patient:</p>
                {accounts.map(acc => (
                  <button
                    key={acc.abha_number}
                    onClick={() => pickAccount(acc)}
                    disabled={busy}
                    className="w-full text-left rounded-lg border border-[var(--color-border)] bg-white px-3 py-2.5 hover:border-[var(--color-abha)] flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-semibold">{acc.name || "ABHA holder"}</div>
                      <div className="text-xs text-[var(--color-muted)] font-mono">{acc.abha_address || acc.abha_number}</div>
                    </div>
                    {busy ? <Loader2 size={15} className="animate-spin text-[var(--color-muted)]" /> : <ChevronLeft size={15} className="rotate-180 text-[var(--color-faint)]" />}
                  </button>
                ))}
              </div>
            )}

            {/* Stage: no ABHA found on this identifier */}
            {stage === "no-account" && (
              <div className="space-y-3">
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-sm text-amber-800">
                  No ABHA found for this {activeMethod.label.toLowerCase()}. Create one with Aadhaar, or register on the official portal.
                </div>
                <button
                  onClick={() => { setMethod("aadhaar"); setValue_(""); setStage("choose"); }}
                  className="btn btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Fingerprint size={16} /> Create ABHA with Aadhaar
                </button>
                <a href={ABHA_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="btn w-full flex items-center justify-center gap-2">
                  <ExternalLink size={15} /> Open ABHA Portal
                </a>
                <button onClick={resetWizard} className="w-full text-xs text-[var(--color-muted)] hover:text-[var(--color-text)]">
                  Try a different method
                </button>
              </div>
            )}

            {/* Stage: verified */}
            {stage === "verified" && abhaProfile && (
              <div className="flex items-start gap-3">
                {abhaProfile.photo ? (
                  <img src={`data:image/jpeg;base64,${abhaProfile.photo}`} alt="" className="w-12 h-12 rounded-lg object-cover border border-[var(--color-abha)]" />
                ) : (
                  <CheckCircle2 size={20} className="text-[var(--color-abha)] mt-0.5 shrink-0" />
                )}
                <div className="text-sm flex-1">
                  <div className="font-semibold">{abhaProfile.name}</div>
                  <div className="text-[var(--color-muted)] font-mono text-xs">{abhaProfile.abha_number}</div>
                  <div className="text-[var(--color-muted)] text-xs">{abhaProfile.abha_address}</div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-abha)]">
                    <ShieldCheck size={12} />
                    {abhaProfile.kyc_status === "VERIFIED" ? "Full KYC verified" : "Mobile OTP verified"}
                  </div>
                </div>
                <button onClick={() => { setAbhaProfile(null); resetWizard(); }} className="text-xs text-[var(--color-muted)] hover:text-[var(--color-text)]">
                  Change
                </button>
              </div>
            )}

            {abhaError && <p className="mt-2 text-xs text-[var(--color-danger)]">{abhaError}</p>}
          </div>

          {/* ─────────── Patient form (auto-filled from ABHA) ─────────── */}
          <form id="patient-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input className="input w-full" {...register("name", { required: true })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Gender *</label>
                <select className="input w-full" {...register("gender", { required: true })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Date of Birth</label>
                <input type="date" className="input w-full" {...register("dob")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Age</label>
                <input type="number" className="input w-full" {...register("age")} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input className="input w-full" {...register("phone")} placeholder="+91…" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input type="email" className="input w-full" {...register("email")} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Address</label>
              <textarea className="input w-full" rows={2} {...register("address")} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payer Type</label>
              <select className="input w-full" {...register("payer_type")}>
                <option value="cash">Cash / Self-pay</option>
                <option value="pmjay">PMJAY (Ayushman Bharat)</option>
                <option value="tpa">TPA / Insurance</option>
              </select>
            </div>
          </form>
        </div>

        <div className="px-5 py-4 border-t border-[var(--color-border)] flex gap-3">
          <button onClick={onClose} className="btn flex-1">Cancel</button>
          <button type="submit" form="patient-form" disabled={isSubmitting} className="btn btn-primary flex-1 flex items-center justify-center gap-2">
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            Register Patient
          </button>
        </div>
      </div>
    </div>
  );
}

// The login accounts[] row carries enough to register without a profile fetch.
function profileFromAccount(acc: AbhaAccount): AbhaProfile {
  return {
    abha_number: acc.abha_number,
    abha_address: acc.abha_address,
    name: acc.name,
    gender: acc.gender ?? "",
    dob: acc.dob ?? "",
    mobile: "",
    kyc_status: acc.kyc_verified ? "VERIFIED" : "PARTIAL",
    photo: acc.photo,
  };
}

// Overlay the fetched profile on the account row, but never let an empty
// fetched field clobber a populated one.
function mergeProfile(base: AbhaProfile, over: AbhaProfile): AbhaProfile {
  const out = { ...base };
  (Object.keys(over) as (keyof AbhaProfile)[]).forEach((k) => {
    const v = over[k];
    if (v) (out as any)[k] = v;
  });
  return out;
}

// ABDM returns dob as "1990-05-12", "1990", or "12-05-1990" — coerce to yyyy-mm-dd.
function normalizeDob(dob: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) return dob;
  const parts = dob.split(/[-/]/).filter(Boolean);
  if (parts.length === 3) {
    const [a, b, c] = parts;
    return a.length === 4 ? `${a}-${b.padStart(2, "0")}-${c.padStart(2, "0")}` : `${c}-${b.padStart(2, "0")}-${a.padStart(2, "0")}`;
  }
  if (parts.length === 1 && parts[0].length === 4) return `${parts[0]}-01-01`;
  return "";
}

function friendlyAbha(msg?: string): string {
  if (!msg) return "Something went wrong. Please try again.";
  if (/not provisioned/i.test(msg)) return "This ID isn't provisioned in the ABDM sandbox. Use a sandbox test Aadhaar/mobile.";
  if (/blocked/i.test(msg)) return "ABDM temporarily blocked this client. Wait a few minutes and retry.";
  if (/invalid.*otp|otp.*invalid|incorrect/i.test(msg)) return "Incorrect OTP. Please re-enter.";
  if (/user not found/i.test(msg)) return "No ABHA account found for this identifier. If this is a production ABHA number/address, it won't be available in the sandbox — contact ABDM for a sandbox test account.";
  if (/loginid is invalid/i.test(msg)) return "Invalid format. ABHA number must be 14 digits (e.g. 91-1234-5678-9012).";
  return msg;
}
