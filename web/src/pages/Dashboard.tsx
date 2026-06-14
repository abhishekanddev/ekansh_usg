import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FilePlus2, Files, FileClock, FileCheck2, ScanLine } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { getUsgDashboardStats } from "../lib/callables";

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: any; tone: string }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`grid place-items-center w-10 h-10 rounded-lg ${tone}`}><Icon size={20} /></div>
      <div>
        <div className="num text-2xl font-bold leading-none">{value}</div>
        <div className="text-[12px] text-[var(--color-muted)] mt-1">{label}</div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { data } = useQuery({
    queryKey: ["usg-stats"],
    queryFn: async () => (await getUsgDashboardStats({})).data.stats,
  });
  const s = data;

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">Dashboard</h1>
        <Link to="/reports/new" className="btn btn-primary"><FilePlus2 size={16} /> New Report</Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Kpi label="Scans today" value={s?.todayCount ?? "—"} icon={ScanLine} tone="bg-blue-50 text-blue-600" />
        <Kpi label="Drafts pending" value={s?.draftCount ?? "—"} icon={FileClock} tone="bg-amber-50 text-amber-600" />
        <Kpi label="Finalized today" value={s?.finalizedToday ?? "—"} icon={FileCheck2} tone="bg-green-50 text-green-600" />
        <Kpi label="Total reports" value={s?.totalReports ?? "—"} icon={Files} tone="bg-slate-100 text-slate-600" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Link to="/reports/new" className="card p-5 hover:border-[var(--color-primary-300)] transition-colors">
          <FilePlus2 className="text-[var(--color-primary-600)]" />
          <div className="font-semibold mt-3">Create USG Report</div>
          <div className="text-[13px] text-[var(--color-muted)] mt-1">Pick a patient, choose a scan type and fill the template.</div>
        </Link>
        <Link to="/reports" className="card p-5 hover:border-[var(--color-primary-300)] transition-colors">
          <Files className="text-[var(--color-primary-600)]" />
          <div className="font-semibold mt-3">Report History</div>
          <div className="text-[13px] text-[var(--color-muted)] mt-1">Search, view and re-share finalized reports.</div>
        </Link>
        <Link to="/patients" className="card p-5 hover:border-[var(--color-primary-300)] transition-colors">
          <ScanLine className="text-[var(--color-primary-600)]" />
          <div className="font-semibold mt-3">Patients</div>
          <div className="text-[13px] text-[var(--color-muted)] mt-1">Search the shared patient registry.</div>
        </Link>
      </div>
    </AppShell>
  );
}
