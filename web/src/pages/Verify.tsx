import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Activity, ShieldCheck, FileDown, XCircle } from "lucide-react";
import { verifyUsgReport } from "../lib/callables";
import { formatDateTime } from "../lib/datetime";
import { SCAN_TYPE_LABELS } from "../lib/types";

export function Verify() {
  const { code = "" } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["verify", code],
    queryFn: async () => (await verifyUsgReport({ code })).data.result,
    retry: false,
  });

  return (
    <div className="min-h-screen grid place-items-center p-6 bg-[var(--color-bg)]">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 justify-center mb-6">
          <div className="grid place-items-center w-9 h-9 rounded-lg bg-[var(--color-primary-600)] text-white"><Activity size={20} /></div>
          <span className="text-lg font-bold">Ekansh USG</span>
        </div>

        <div className="card p-6">
          {isLoading ? (
            <div className="text-center text-[var(--color-muted)] py-8">Verifying…</div>
          ) : isError || !data ? (
            <div className="text-center py-8">
              <XCircle className="mx-auto text-[var(--color-danger)]" size={40} />
              <div className="font-semibold mt-3">Report not found</div>
              <div className="text-sm text-[var(--color-muted)] mt-1">This verification code is invalid or has expired.</div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[var(--color-success)] font-semibold">
                <ShieldCheck size={20} /> Verified report
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                <Row label="Patient" value={data.patientName} />
                <Row label="Scan" value={SCAN_TYPE_LABELS[data.scanType]} />
                <Row label="Report No" value={data.reportNo || "—"} />
                <Row label="Radiologist" value={data.radiologistName || "—"} />
                <Row label="Hospital" value={data.hospitalName || "—"} />
                <Row label="Reported on" value={formatDateTime(data.finalizedAt)} />
              </dl>
              {data.pdfUrl && (
                <a href={data.pdfUrl} target="_blank" rel="noreferrer" className="btn btn-primary w-full mt-6">
                  <FileDown size={16} /> View PDF report
                </a>
              )}
            </>
          )}
        </div>
        <p className="text-center text-xs text-[var(--color-faint)] mt-4">Authenticity verified against the issuing hospital's records.</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
      <dt className="text-[var(--color-muted)]">{label}</dt>
      <dd className="font-medium text-right">{value}</dd>
    </div>
  );
}
