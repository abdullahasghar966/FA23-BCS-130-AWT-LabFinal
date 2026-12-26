import type { Resource } from "@/lib/types";

/** How many units are free, in words and as a bar. */
export function Availability({ unitsAvailable, totalUnits }: Pick<Resource, "unitsAvailable" | "totalUnits">) {
  const none = unitsAvailable === 0;
  const low = !none && unitsAvailable / totalUnits <= 0.35;
  const text = none ? "text-bad" : low ? "text-warn" : "text-ok";
  const bar = none ? "bg-bad" : low ? "bg-warn" : "bg-ok";

  return (
    <div>
      <p className={`text-sm font-semibold ${text}`}>
        {none ? "Unavailable" : `${unitsAvailable} of ${totalUnits} available`}
      </p>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${(unitsAvailable / totalUnits) * 100}%` }} />
      </div>
    </div>
  );
}
