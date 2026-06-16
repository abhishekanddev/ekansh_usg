import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowRight, LogOut, Hash, MapPin, Phone, Loader2 } from "lucide-react";
import { useAuth } from "../lib/auth";

export function Onboarding() {
  const { user, createHospital, signOut } = useAuth();
  const navigate = useNavigate();
  const [hospitalName, setHospitalName] = useState("");
  const [uhidPrefix, setUhidPrefix] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const name = hospitalName.trim();
    const prefix = uhidPrefix.trim().toUpperCase();

    if (!name) {
      setError("Hospital name is required.");
      return;
    }

    if (!/^[A-Z]{2,8}$/.test(prefix)) {
      setError("UHID Prefix must be 2 to 8 uppercase letters.");
      return;
    }

    setBusy(true);
    try {
      await createHospital(name, prefix, address || undefined, contactNumber || undefined);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err.message || "Failed to complete onboarding. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 50%, #f5f0ff 100%)" }}>
      <div className="card max-w-lg w-full p-8 shadow-xl bg-white border border-[var(--color-border)] rounded-2xl">
        <div className="w-14 h-14 mx-auto grid place-items-center rounded-full bg-[var(--color-primary-50)] text-[var(--color-primary-600)] mb-4">
          <Building2 size={26} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-center text-[var(--color-text)]">Set up your hospital</h1>
        <p className="text-[13.5px] text-[var(--color-muted)] mt-2 leading-relaxed text-center">
          Welcome, <span className="font-semibold text-[var(--color-ink)]">{user?.email}</span>.
          Configure your hospital details to finish setting up your account.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          {/* Hospital Name */}
          <div>
            <label className="block text-[13px] font-semibold text-[var(--color-text)] mb-1.5">
              Hospital Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
              <input
                className="input w-full pl-10"
                placeholder="e.g. City Care Multispeciality Hospital"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          {/* UHID Prefix */}
          <div>
            <label className="block text-[13px] font-semibold text-[var(--color-text)] mb-1.5">
              Patient ID Prefix (UHID Prefix) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
              <input
                className="input w-full pl-10 uppercase tracking-widest font-mono"
                placeholder="e.g. CCH"
                maxLength={8}
                value={uhidPrefix}
                onChange={(e) => setUhidPrefix(e.target.value.toUpperCase())}
                required
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <p className="text-[11px] text-[var(--color-muted)]">2–8 uppercase letters only (e.g. KMC, AIIMS)</p>
              {uhidPrefix && /^[A-Z]{2,8}$/.test(uhidPrefix) && (
                <span className="text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded">
                  Preview: {uhidPrefix}2026000001
                </span>
              )}
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="block text-[13px] font-semibold text-[var(--color-text)] mb-1.5">Address</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3.5 top-3 text-[var(--color-muted)]" />
              <textarea
                rows={2}
                className="input w-full pl-10 resize-none"
                placeholder="Street, City, State"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Contact Number */}
          <div>
            <label className="block text-[13px] font-semibold text-[var(--color-text)] mb-1.5">Contact Number</label>
            <div className="relative">
              <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
              <input
                className="input w-full pl-10"
                placeholder="e.g. +91 98765 43210"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
              />
            </div>
            <p className="text-[11px] text-[var(--color-muted)] mt-1">Will be displayed on patient report PDFs</p>
          </div>

          {error && <div className="text-[13px] text-[var(--color-danger)] font-medium">{error}</div>}

          <button className="btn btn-primary w-full h-11 text-sm font-semibold flex items-center justify-center gap-2" type="submit" disabled={busy || !hospitalName.trim() || !uhidPrefix.trim()}>
            {busy ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Setting up your hospital…
              </>
            ) : (
              <>
                Continue
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <button
          className="mt-6 mx-auto flex items-center gap-1.5 text-[12.5px] text-[var(--color-muted)] hover:text-[var(--color-ink)]"
          onClick={() => signOut().then(() => navigate("/login"))}
        >
          <LogOut size={13} /> Sign out
        </button>
      </div>
    </div>
  );
}
