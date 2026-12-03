import type { LucideIcon } from "lucide-react";
export type DesktopMetric = {
  label: string;
  value: string | number;
  unit: string;
  target?: number | null;
  amount?: number;
  icon: LucideIcon;
};
export function DesktopMetrics({ items }: { items: DesktopMetric[] }) {
  return (
    <section className="desktop-v06-only desktop-v06-metrics" aria-label="數據摘要">
      {items.map(({ label, value, unit, target, amount, icon: Icon }) => {
        const percent = typeof target === "number" && target > 0 && typeof amount === "number" && Number.isFinite(amount)
          ? Math.max(0, Math.min(100, amount / target * 100)) : null;
        return <div className="desktop-v06-metric" key={label}>
          <span className="desktop-v06-metric-label"><Icon aria-hidden="true" />{label}</span>
          <strong>{value} <small>{unit}</small></strong>
          {percent !== null && <><span className="desktop-v06-metric-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>
            <small>目標 {target} {unit}</small></>}
        </div>;
      })}
    </section>
  );
}
