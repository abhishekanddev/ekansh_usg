import { useQuery } from "@tanstack/react-query";
import { Stethoscope, Info } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { listDoctors } from "../lib/callables";

export function Admin() {
  const { data, isLoading } = useQuery({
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
          Radiologists available for signing USG reports are listed below.
        </p>
      </div>

      <div className="card p-0">
        <div className="px-4 py-3 border-b border-[var(--color-border)] font-semibold text-sm flex items-center gap-2">
          <Stethoscope size={16} className="text-[var(--color-primary-600)]" /> Radiologists / Doctors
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
                <tr><td colSpan={4} className="px-4 py-10 text-center text-[var(--color-muted)]">No doctors found. Add them in Ekansh HMIS.</td></tr>
              ) : (
                doctors.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--color-border)]">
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
    </AppShell>
  );
}
