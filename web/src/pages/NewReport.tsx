import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search, Wand2, Upload, X, Loader2, FileCheck2, ChevronLeft, Plus,
} from "lucide-react";
import { RegisterPatientDrawer } from "../components/RegisterPatientDrawer";
import { AppShell } from "../app/AppShell";
import {
  searchPatients, listDoctors, listUsgTemplates,
  createUsgDraft, updateUsgDraft, finalizeUsgReport, generateUsgPdf, getUsgReport,
} from "../lib/callables";
import { uploadUsgImage } from "../lib/storage";
import { DEFAULT_TEMPLATES } from "../lib/usgTemplates";
import {
  SCAN_TYPE_LABELS, type UsgScanType, type UsgSection, type Patient,
  type FindingBlock, type ObstetricData,
} from "../lib/types";
import {
  gaFromLmpDays, gaFromBiometryDays, efwHadlockGrams, eddFromLmp,
  formatGa, gaDiscrepancyDays,
} from "../lib/obstetric";

const SCAN_TYPES = Object.keys(SCAN_TYPE_LABELS) as UsgScanType[];

export function NewReport() {
  const { draftId: routeDraftId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const presetPatient = (location.state as { patient?: Patient } | null)?.patient ?? null;

  // ── Setup state (before a draft exists) ──
  const [patient, setPatient] = useState<Patient | null>(presetPatient);
  const [scanType, setScanType] = useState<UsgScanType>("abdomen_pelvis");

  // ── Report state ──
  const [draftId, setDraftId] = useState<string | null>(routeDraftId ?? null);
  const [sections, setSections] = useState<UsgSection[]>(DEFAULT_TEMPLATES["abdomen_pelvis"]);
  const [findings, setFindings] = useState<Record<string, FindingBlock>>({});
  const [obstetric, setObstetric] = useState<ObstetricData>({});
  const [clinicalHistory, setClinicalHistory] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [impression, setImpression] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [radiologistId, setRadiologistId] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const loadedScan = useRef<UsgScanType | null>(null);

  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => (await listDoctors({})).data.doctors,
  });

  // Load template sections for the chosen scan type (server override → defaults).
  useEffect(() => {
    if (loadedScan.current === scanType && draftId) return;
    (async () => {
      try {
        const res = await listUsgTemplates({ scanType });
        const tpl = res.data.templates.find((t) => t.scanType === scanType);
        setSections(tpl ? tpl.sections : DEFAULT_TEMPLATES[scanType]);
      } catch {
        setSections(DEFAULT_TEMPLATES[scanType]);
      }
      loadedScan.current = scanType;
    })();
  }, [scanType, draftId]);

  // Edit mode: hydrate from an existing draft.
  useEffect(() => {
    if (!routeDraftId) return;
    (async () => {
      const r = (await getUsgReport({ draftId: routeDraftId })).data.report;
      setScanType(r.scanType);
      setFindings(r.findings || {});
      setObstetric(r.obstetric || {});
      setClinicalHistory(r.clinicalHistory || "");
      setReferredBy(r.referredBy || "");
      setImpression(r.impression || "");
      setRecommendation(r.recommendation || "");
      setImageUrls(r.imageUrls || []);
      setRadiologistId(r.radiologistId || "");
      setPatient({
        id: r.patient_id, uhid: r.uhid, name: r.patientName, gender: r.gender,
        age: r.age, phone: r.phone, dob: null, email: null, address: null,
        payer_type: "cash", abha_id: "", abha_address: null,
        hospital_id: r.hospital_id, registered_at: r.createdAt, active: true,
      });
    })();
  }, [routeDraftId]);

  // Debounced auto-save once a draft exists.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!draftId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      setSaving(true);
      const doc = doctors?.find((d) => d.id === radiologistId);
      try {
        await updateUsgDraft({
          draftId, clinicalHistory, referredBy, findings,
          obstetric: scanType === "obstetric" ? obstetric : undefined,
          impression, recommendation, imageUrls,
          radiologistId: radiologistId || undefined,
          radiologistName: doc?.name,
          radiologistRegNo: doc?.registration_no,
        });
      } finally {
        setSaving(false);
      }
    }, 1200);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findings, obstetric, clinicalHistory, referredBy, impression, recommendation, imageUrls, radiologistId, draftId]);

  async function startReport() {
    if (!patient) return;
    setBusy(true);
    try {
      const res = await createUsgDraft({
        patientId: patient.id, patientName: patient.name, uhid: patient.uhid,
        age: patient.age, gender: patient.gender, phone: patient.phone,
        scanType, referredBy: referredBy || undefined, clinicalHistory: clinicalHistory || undefined,
      });
      setDraftId(res.data.draftId);
    } finally {
      setBusy(false);
    }
  }

  async function finalize() {
    if (!draftId) return;
    if (!impression.trim()) { alert("Please enter an impression before finalizing."); return; }
    if (!radiologistId) { alert("Please select the signing radiologist."); return; }
    setBusy(true);
    try {
      // Flush latest edits first.
      const doc = doctors?.find((d) => d.id === radiologistId);
      await updateUsgDraft({
        draftId, clinicalHistory, referredBy, findings,
        obstetric: scanType === "obstetric" ? obstetric : undefined,
        impression, recommendation, imageUrls,
        radiologistId, radiologistName: doc?.name, radiologistRegNo: doc?.registration_no,
      });
      const fin = await finalizeUsgReport({ draftId });
      try { await generateUsgPdf({ reportId: fin.data.reportId }); } catch { /* PDF non-fatal */ }
      navigate("/reports");
    } finally {
      setBusy(false);
    }
  }

  // ── Setup screen (no draft yet) ──
  if (!draftId) {
    return (
      <AppShell>
        <button onClick={() => navigate(-1)} className="text-sm text-[var(--color-muted)] flex items-center gap-1 mb-4 hover:text-[var(--color-ink)]">
          <ChevronLeft size={16} /> Back
        </button>
        <h1 className="text-xl font-bold mb-5">New USG Report</h1>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <div className="font-semibold mb-3">1 · Patient</div>
            {patient ? (
              <div className="flex items-center justify-between border border-[var(--color-border)] rounded-md p-3">
                <div>
                  <div className="font-medium">{patient.name}</div>
                  <div className="text-xs text-[var(--color-muted)] font-mono">{patient.uhid} · {patient.gender} · {patient.age ?? "—"}y</div>
                </div>
                <button onClick={() => setPatient(null)} className="text-[var(--color-muted)] hover:text-[var(--color-danger)]"><X size={18} /></button>
              </div>
            ) : (
              <PatientPicker onPick={setPatient} />
            )}
          </div>

          <div className="card p-5">
            <div className="font-semibold mb-3">2 · Scan type</div>
            <div className="grid grid-cols-2 gap-2">
              {SCAN_TYPES.map((s) => (
                <button key={s} onClick={() => setScanType(s)}
                  className={`text-left px-3 py-2.5 rounded-md border text-sm font-medium ${
                    scanType === s
                      ? "border-[var(--color-primary-500)] bg-[var(--color-primary-50)] text-[var(--color-primary-700)]"
                      : "border-[var(--color-border)] hover:bg-[var(--color-bg)]"
                  }`}>
                  {SCAN_TYPE_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <button onClick={startReport} disabled={!patient || busy} className="btn btn-primary">
            {busy ? <Loader2 className="animate-spin" size={16} /> : null} Start report
          </button>
        </div>
      </AppShell>
    );
  }

  // ── Editor screen ──
  const lmpDays = obstetric.lmp ? gaFromLmpDays(obstetric.lmp) : null;
  const bioDays = scanType === "obstetric" ? gaFromBiometryDays(obstetric.biometry || {}) : null;
  const efw = scanType === "obstetric" ? efwHadlockGrams(obstetric.biometry || {}) : null;
  const edd = obstetric.lmp ? eddFromLmp(obstetric.lmp) : null;
  const discrepancy = gaDiscrepancyDays(lmpDays, bioDays);

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">{patient?.name} · {SCAN_TYPE_LABELS[scanType]}</h1>
          <div className="text-xs text-[var(--color-muted)] font-mono">{patient?.uhid}</div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--color-muted)] flex items-center gap-1">
            {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : "Saved"}
          </span>
          <button onClick={finalize} disabled={busy} className="btn btn-primary">
            {busy ? <Loader2 className="animate-spin" size={16} /> : <FileCheck2 size={16} />} Finalize & generate PDF
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Clinical history */}
          <div className="card p-4">
            <label className="block text-[12.5px] font-semibold mb-1.5">Clinical history / indication</label>
            <textarea className="input min-h-[56px] py-2 resize-y" value={clinicalHistory}
              onChange={(e) => setClinicalHistory(e.target.value)} placeholder="e.g. Pain abdomen, rule out calculi" />
            <label className="block text-[12.5px] font-semibold mb-1.5 mt-3">Referred by</label>
            <input className="input" value={referredBy} onChange={(e) => setReferredBy(e.target.value)} placeholder="Dr. …" />
          </div>

          {/* Obstetric calculator */}
          {scanType === "obstetric" && (
            <div className="card p-4">
              <div className="font-semibold text-sm mb-3">Obstetric dating & biometry</div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Field label="LMP">
                  <input type="date" className="input" value={obstetric.lmp || ""}
                    onChange={(e) => setObstetric({ ...obstetric, lmp: e.target.value })} />
                </Field>
                {(["bpd", "hc", "ac", "fl"] as const).map((k) => (
                  <Field key={k} label={`${k.toUpperCase()} (mm)`}>
                    <input type="number" className="input" value={obstetric.biometry?.[k] ?? ""}
                      onChange={(e) => setObstetric({
                        ...obstetric,
                        biometry: { ...obstetric.biometry, [k]: e.target.value ? Number(e.target.value) : undefined },
                      })} />
                  </Field>
                ))}
                <Field label="FHR (bpm)">
                  <input type="number" className="input" value={obstetric.fhr ?? ""}
                    onChange={(e) => setObstetric({ ...obstetric, fhr: e.target.value ? Number(e.target.value) : undefined })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                <Calc label="GA (LMP)" value={formatGa(lmpDays)} />
                <Calc label="GA (Biometry)" value={formatGa(bioDays)} />
                <Calc label="EFW" value={efw ? `${efw} g` : "—"} />
                <Calc label="EDD" value={edd || "—"} />
              </div>
              {discrepancy != null && discrepancy > 10 && (
                <div className="mt-3 text-xs text-[var(--color-warning)] bg-amber-50 rounded-md px-3 py-2">
                  ⚠ GA discrepancy of {discrepancy} days between LMP and biometry — please review.
                </div>
              )}
              <div className="mt-2 text-[11px] text-[var(--color-faint)]">
                Calculations (Hadlock) are a reporting aid — confirm before relying on them clinically.
              </div>
            </div>
          )}

          {/* Findings sections */}
          {sections.map((sec) => {
            const fb = findings[sec.key] || { text: "", measurements: {} };
            return (
              <div key={sec.key} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold text-sm">{sec.label}</div>
                  <button
                    onClick={() => setFindings({ ...findings, [sec.key]: { ...fb, text: sec.normalText } })}
                    className="text-xs text-[var(--color-primary-600)] hover:underline flex items-center gap-1"
                  >
                    <Wand2 size={13} /> Mark normal
                  </button>
                </div>
                {sec.measurements?.length ? (
                  <div className="flex flex-wrap gap-3 mb-2">
                    {sec.measurements.map((m) => (
                      <div key={m.key} className="flex items-center gap-1.5">
                        <span className="text-xs text-[var(--color-muted)]">{m.label}</span>
                        <input
                          className="input h-8 w-20 px-2 text-sm"
                          value={fb.measurements?.[m.key] ?? ""}
                          onChange={(e) => setFindings({
                            ...findings,
                            [sec.key]: { ...fb, measurements: { ...fb.measurements, [m.key]: e.target.value } },
                          })}
                        />
                        {m.unit && <span className="text-xs text-[var(--color-faint)]">{m.unit}</span>}
                      </div>
                    ))}
                  </div>
                ) : null}
                <textarea
                  className="input min-h-[56px] py-2 resize-y"
                  placeholder={sec.normalText || "Findings…"}
                  value={fb.text}
                  onChange={(e) => setFindings({ ...findings, [sec.key]: { ...fb, text: e.target.value } })}
                />
              </div>
            );
          })}

          {/* Impression */}
          <div className="card p-4">
            <label className="block text-[12.5px] font-semibold mb-1.5">Impression *</label>
            <textarea className="input min-h-[72px] py-2 resize-y" value={impression}
              onChange={(e) => setImpression(e.target.value)} placeholder="Conclusion / diagnosis" />
            <label className="block text-[12.5px] font-semibold mb-1.5 mt-3">Recommendation</label>
            <textarea className="input min-h-[48px] py-2 resize-y" value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)} placeholder="Advice / follow-up (optional)" />
          </div>
        </div>

        {/* Sidebar: images + sign-off */}
        <div className="space-y-4">
          <ImagePanel
            hospitalId={patient?.hospital_id || ""}
            draftId={draftId}
            imageUrls={imageUrls}
            onChange={setImageUrls}
          />

          <div className="card p-4">
            <div className="font-semibold text-sm mb-3">Sign-off</div>
            <label className="block text-[12.5px] font-semibold mb-1.5">Radiologist *</label>
            <select className="input" value={radiologistId} onChange={(e) => setRadiologistId(e.target.value)}>
              <option value="">Select radiologist…</option>
              {(doctors || []).map((d) => (
                <option key={d.id} value={d.id}>{d.name}{d.registration_no ? ` (${d.registration_no})` : ""}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11.5px] font-semibold mb-1 text-[var(--color-muted)]">{label}</label>
      {children}
    </div>
  );
}

function Calc({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
      <div className="text-[11px] text-[var(--color-muted)]">{label}</div>
      <div className="num font-semibold">{value}</div>
    </div>
  );
}

function PatientPicker({ onPick }: { onPick: (p: Patient) => void }) {
  const [q, setQ] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data, isFetching } = useQuery({
    queryKey: ["patient-pick", q],
    queryFn: async () => (await searchPatients({ query: q || undefined, limit: 20 })).data.results,
    enabled: q.length >= 1,
  });
  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-faint)]" />
          <input className="input pl-9" placeholder="Search by UHID, phone or name…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button type="button" onClick={() => setDrawerOpen(true)} className="btn btn-secondary flex items-center gap-1.5 whitespace-nowrap">
          <Plus size={15} /> New Patient
        </button>
      </div>
      {q.length >= 1 && (
        <div className="mt-2 border border-[var(--color-border)] rounded-md divide-y divide-[var(--color-border)] max-h-64 overflow-y-auto">
          {isFetching ? (
            <div className="px-3 py-3 text-sm text-[var(--color-muted)]">Searching…</div>
          ) : (data && data.length) ? (
            data.map((p) => (
              <button key={p.id} onClick={() => onPick(p)} className="w-full text-left px-3 py-2.5 hover:bg-[var(--color-bg)]">
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs text-[var(--color-muted)] font-mono">{p.uhid} · {p.gender} · {p.age ?? "—"}y</div>
              </button>
            ))
          ) : (
            <div className="px-3 py-3 text-sm text-[var(--color-muted)] flex items-center justify-between">
              <span>No matches found</span>
              <button type="button" onClick={() => setDrawerOpen(true)} className="text-xs text-[var(--color-primary-600)] font-semibold hover:underline">
                Register this patient?
              </button>
            </div>
          )}
        </div>
      )}

      {drawerOpen && (
        <RegisterPatientDrawer
          onClose={() => setDrawerOpen(false)}
          onCreated={(newPatient) => {
            setDrawerOpen(false);
            if (newPatient) onPick(newPatient);
          }}
        />
      )}
    </div>
  );
}

function ImagePanel({
  hospitalId, draftId, imageUrls, onChange,
}: { hospitalId: string; draftId: string; imageUrls: string[]; onChange: (u: string[]) => void }) {
  const [uploading, setUploading] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 10 - imageUrls.length)) {
        urls.push(await uploadUsgImage(hospitalId, draftId, f));
      }
      onChange([...imageUrls, ...urls]);
    } catch (e: any) {
      alert("Upload failed: " + (e?.message || "unknown error"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="font-semibold text-sm">Images <span className="text-[var(--color-faint)] font-normal">({imageUrls.length}/10)</span></div>
        <label className="btn btn-secondary h-8 px-3 text-xs cursor-pointer">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Add
          <input type="file" accept="image/*" multiple className="hidden"
            disabled={uploading || imageUrls.length >= 10} onChange={(e) => onFiles(e.target.files)} />
        </label>
      </div>
      {imageUrls.length === 0 ? (
        <div className="text-xs text-[var(--color-muted)] text-center py-6 border border-dashed border-[var(--color-border)] rounded-md">
          No images attached
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {imageUrls.map((url, i) => (
            <div key={url} className="relative group aspect-square rounded-md overflow-hidden border border-[var(--color-border)]">
              <img src={url} alt={`USG ${i + 1}`} className="w-full h-full object-cover" />
              <button
                onClick={() => onChange(imageUrls.filter((u) => u !== url))}
                className="absolute top-1 right-1 w-5 h-5 grid place-items-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
