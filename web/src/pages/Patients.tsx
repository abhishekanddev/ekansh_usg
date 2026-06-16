import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, FilePlus2, Plus } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { searchPatients } from "../lib/callables";
import { formatDate } from "../lib/datetime";
import { RegisterPatientDrawer } from "../components/RegisterPatientDrawer";

export function Patients() {
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["patients", query],
    queryFn: async () => (await searchPatients({ query: query || undefined, limit: 50 })).data.results,
  });

  const patients = data ?? [];

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">Patients</h1>
        <button onClick={() => setDrawerOpen(true)} className="btn btn-primary flex items-center gap-2">
          <Plus size={16} /> New Patient
        </button>
      </div>

      <div className="card p-0">
        <div className="flex items-center gap-3 p-4 border-b border-[var(--color-border)]">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-faint)]" />
            <input className="input pl-9 w-full" placeholder="Search by UHID, ABHA, phone or name…"
              value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-faint)]">
                <th className="px-4 py-3">UHID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-muted)]">Loading…</td></tr>
              ) : isError ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-danger)]">
                  Couldn’t load patients: {(error as any)?.message || "Unknown error"}
                </td></tr>
              ) : patients.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-muted)]">No patients found</td></tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-bg)]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--color-primary-600)]">{p.uhid}</td>
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 capitalize">{p.gender}</td>
                    <td className="px-4 py-3">{p.phone || "—"}</td>
                    <td className="px-4 py-3 text-xs text-[var(--color-muted)]">{formatDate(p.registered_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => navigate("/reports/new", { state: { patient: p } })}
                        className="btn btn-secondary h-8 px-3 text-xs"
                      >
                        <FilePlus2 size={14} /> New USG
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {drawerOpen && (
        <RegisterPatientDrawer
          onClose={() => setDrawerOpen(false)}
          onCreated={() => { setDrawerOpen(false); refetch(); }}
        />
      )}
    </AppShell>
  );
}
