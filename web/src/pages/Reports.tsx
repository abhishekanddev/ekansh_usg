import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileText, FileDown, MessageCircle, FilePlus2 } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { listUsgReports } from "../lib/callables";
import { formatDateTime } from "../lib/datetime";
import { SCAN_TYPE_LABELS, type UsgReportStatus } from "../lib/types";

const STATUS_TONE: Record<UsgReportStatus, string> = {
  draft: "bg-amber-50 text-amber-700",
  verified: "bg-blue-50 text-blue-700",
  finalized: "bg-green-50 text-green-700",
};

export function Reports() {
  const [status, setStatus] = useState<UsgReportStatus | "">("");
  const navigate = useNavigate();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["usg-reports", status],
    queryFn: async () =>
      (await listUsgReports({ status: status || undefined, limit: 100 })).data.reports,
  });

  const reports = data ?? [];

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">Reports</h1>
        <button onClick={() => navigate("/reports/new")} className="btn btn-primary"><FilePlus2 size={16} /> New Report</button>
      </div>

      <div className="card p-0">
        <div className="flex items-center gap-2 p-4 border-b border-[var(--color-border)]">
          {(["", "draft", "finalized"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)}
              className={`btn h-8 px-3 text-xs ${status === s ? "btn-primary" : "btn-secondary"}`}>
              {s === "" ? "All" : s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-faint)]">
                <th className="px-4 py-3">Report No</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Scan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-muted)]">Loading…</td></tr>
              ) : isError ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-danger)]">{(error as any)?.message || "Error"}</td></tr>
              ) : reports.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--color-muted)]">No reports yet</td></tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-bg)]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--color-primary-600)]">{r.reportNo || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.patientName}</div>
                      <div className="text-xs text-[var(--color-muted)] font-mono">{r.uhid}</div>
                    </td>
                    <td className="px-4 py-3">{SCAN_TYPE_LABELS[r.scanType]}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${STATUS_TONE[r.status]}`}>
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-muted)]">{formatDateTime(r.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {r.status === "draft" ? (
                          <button onClick={() => navigate(`/reports/${r.id}/edit`)} className="btn btn-secondary h-8 px-3 text-xs">
                            <FileText size={14} /> Continue
                          </button>
                        ) : (
                          <>
                            {r.pdfUrl && (
                              <a href={r.pdfUrl} target="_blank" rel="noreferrer" className="btn btn-secondary h-8 px-3 text-xs">
                                <FileDown size={14} /> PDF
                              </a>
                            )}
                            {r.pdfUrl && r.phone && (
                              <a
                                href={`https://wa.me/${r.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Your USG report (${r.reportNo}) is ready: ${r.pdfUrl}`)}`}
                                target="_blank" rel="noreferrer"
                                className="btn btn-secondary h-8 px-3 text-xs"
                              >
                                <MessageCircle size={14} /> WhatsApp
                              </a>
                            )}
                          </>
                        )}
                      </div>
                    </td>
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
