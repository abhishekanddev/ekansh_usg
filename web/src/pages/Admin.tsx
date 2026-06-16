import { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Stethoscope, Info, Plus, X, Loader2 } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { listDoctors, createDoctor } from "../lib/callables";

interface DoctorForm {
  name: string;
  specialty: string;
  qualification: string;
  registration_no: string;
  phone: string;
  email: string;
  department: string;
  consultation_fee: string;
}

export function Admin() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => (await listDoctors({})).data.doctors,
  });
  const doctors = data ?? [];

  return (
    <AppShell>
      <h1 className="text-xl font-bold mb-5">Admin / Settings</h1>

      <div className="card p-4 mb-5 flex items-start gap-3 bg-[var(--color-primary-50)] border-[var(--color-primary-100)]">
        <Info size={18} className="text-[var(--color-primary-600)] mt-0.5" />
        <p className="text-sm text-[var(--color-ink)]">
          Hospital details, staff and doctors are managed in <strong>Ekansh HMIS</strong> (shared backend).
          You can also add and view radiologists available for signing USG reports below.
        </p>
      </div>

      <div className="card p-0">
        <div className="px-4 py-3 border-b border-[var(--color-border)] font-semibold text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Stethoscope size={16} className="text-[var(--color-primary-600)]" /> Radiologists / Doctors
          </div>
          <button onClick={() => setModalOpen(true)} className="btn btn-secondary h-8 px-3 text-xs flex items-center gap-1">
            <Plus size={14} /> Add Doctor
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-faint)]">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Specialty</th>
                <th className="px-4 py-3">Qualification</th>
                <th className="px-4 py-3">Reg. No</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-[var(--color-muted)]">Loading…</td></tr>
              ) : doctors.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-[var(--color-muted)]">No doctors found. Add one to get started.</td></tr>
              ) : (
                doctors.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-bg)]">
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3">{d.specialty || "—"}</td>
                    <td className="px-4 py-3">{d.qualification || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{d.registration_no || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <AddDoctorModal
          onClose={() => setModalOpen(false)}
          onAdded={() => { setModalOpen(false); refetch(); }}
        />
      )}
    </AppShell>
  );
}

/* ── Add Doctor modal ── */
function AddDoctorModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<DoctorForm>();
  const [error, setError] = useState("");

  async function onSubmit(data: DoctorForm) {
    setError("");
    try {
      const payload: any = { name: data.name };
      if (data.specialty) payload.specialty = data.specialty;
      if (data.qualification) payload.qualification = data.qualification;
      if (data.registration_no) payload.registration_no = data.registration_no;
      if (data.phone) payload.phone = data.phone;
      if (data.email) payload.email = data.email;
      if (data.department) payload.department = data.department;
      if (data.consultation_fee) payload.consultation_fee = parseInt(data.consultation_fee);
      
      await createDoctor(payload);
      onAdded();
    } catch (err: any) {
      setError(err.message || "Failed to add doctor");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <form onSubmit={handleSubmit(onSubmit)} className="relative bg-white rounded-xl border border-[var(--color-border)] shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <h2 className="text-lg font-bold">Add Doctor / Radiologist</h2>
          <button type="button" onClick={onClose} className="w-8 h-8 grid place-items-center rounded hover:bg-[var(--color-bg)]">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name *</label>
            <input className="input w-full" {...register("name", { required: true, minLength: 2 })} placeholder="Dr. Name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Specialty</label>
              <input className="input w-full" placeholder="e.g. Radiology" {...register("specialty")} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Qualification</label>
              <input className="input w-full" placeholder="MBBS, MD" {...register("qualification")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input className="input w-full" placeholder="e.g. Diagnostics" {...register("department")} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Registration No</label>
              <input className="input w-full" placeholder="Reg. ID" {...register("registration_no")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input className="input w-full" placeholder="+91…" {...register("phone")} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input type="email" className="input w-full" placeholder="email@hospital.org" {...register("email")} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Consultation Fee (₹)</label>
            <input type="number" className="input w-full" placeholder="500" {...register("consultation_fee")} />
          </div>
          {error && <p className="text-sm text-[var(--color-danger)] font-medium">{error}</p>}
        </div>
        <div className="px-5 py-4 border-t border-[var(--color-border)] flex gap-3">
          <button type="button" onClick={onClose} className="btn flex-1">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary flex-1 flex items-center justify-center gap-2">
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving…
              </>
            ) : (
              "Save Doctor"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
