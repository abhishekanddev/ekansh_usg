import { useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Save, Check } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { listUsgTemplates, upsertUsgTemplate } from "../lib/callables";
import { DEFAULT_TEMPLATES } from "../lib/usgTemplates";
import { SCAN_TYPE_LABELS, type UsgScanType, type UsgSection } from "../lib/types";

const SCAN_TYPES = Object.keys(SCAN_TYPE_LABELS) as UsgScanType[];

export function Templates() {
  const [scanType, setScanType] = useState<UsgScanType>("abdomen_pelvis");
  const [sections, setSections] = useState<UsgSection[] | null>(null);
  const [savedAt, setSavedAt] = useState(0);

  const { data: existing } = useQuery({
    queryKey: ["usg-templates", scanType],
    queryFn: async () => (await listUsgTemplates({ scanType })).data.templates,
  });

  // Effective sections: server template if present, else built-in defaults.
  const effective = useMemo<UsgSection[]>(() => {
    if (sections) return sections;
    const fromServer = existing?.find((t) => t.scanType === scanType);
    return fromServer ? fromServer.sections : DEFAULT_TEMPLATES[scanType];
  }, [sections, existing, scanType]);

  const save = useMutation({
    mutationFn: async () => {
      const tpl = existing?.find((t) => t.scanType === scanType);
      await upsertUsgTemplate({
        templateId: tpl?.id,
        template: { scanType, name: `${SCAN_TYPE_LABELS[scanType]} (default)`, isDefault: true, sections: effective },
      });
    },
    onSuccess: () => { setSavedAt(Date.now()); setSections(null); },
  });

  function updateNormal(key: string, text: string) {
    setSections(effective.map((s) => (s.key === key ? { ...s, normalText: text } : s)));
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">Templates</h1>
        <button onClick={() => save.mutate()} disabled={save.isPending} className="btn btn-primary">
          {savedAt && !sections ? <><Check size={16} /> Saved</> : <><Save size={16} /> Save template</>}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {SCAN_TYPES.map((s) => (
          <button key={s} onClick={() => { setScanType(s); setSections(null); }}
            className={`btn h-8 px-3 text-xs ${scanType === s ? "btn-primary" : "btn-secondary"}`}>
            {SCAN_TYPE_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {effective.map((sec) => (
          <div key={sec.key} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold text-sm">{sec.label}</div>
              {sec.measurements?.length ? (
                <div className="text-xs text-[var(--color-muted)]">
                  Measurements: {sec.measurements.map((m) => `${m.label}${m.unit ? ` (${m.unit})` : ""}`).join(", ")}
                </div>
              ) : null}
            </div>
            <textarea
              className="input min-h-[64px] py-2 resize-y"
              value={sec.normalText}
              placeholder="Default normal finding text…"
              onChange={(e) => updateNormal(sec.key, e.target.value)}
            />
          </div>
        ))}
      </div>
    </AppShell>
  );
}
