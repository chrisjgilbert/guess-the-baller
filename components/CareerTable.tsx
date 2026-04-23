import type { CareerRow } from "@/lib/types";

export function CareerTable({
  rows,
  totals,
}: {
  rows: CareerRow[];
  totals: { apps: number; goals: number };
}) {
  return (
    <div className="rounded-xl border border-pitch-100 bg-white shadow-sm overflow-hidden">
      <div className="bg-pitch-500 text-white text-center py-2 font-semibold tracking-wide">
        Senior career
      </div>
      <table className="w-full text-sm">
        <thead className="bg-pitch-50 text-pitch-900">
          <tr>
            <th className="text-left px-3 py-2 font-semibold">Years</th>
            <th className="text-left px-3 py-2 font-semibold">Team</th>
            <th className="text-right px-3 py-2 font-semibold">Apps</th>
            <th className="text-right px-3 py-2 font-semibold">(Gls)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-pitch-50">
              <td className="px-3 py-1.5 whitespace-nowrap tabular-nums">{r.years}</td>
              <td className="px-3 py-1.5">
                {r.loan ? <span className="text-pitch-500 mr-1">→</span> : null}
                <span>{r.club}</span>
                {r.loan ? <span className="text-pitch-700 ml-1">(loan)</span> : null}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums">{r.apps}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">({r.goals})</td>
            </tr>
          ))}
          <tr className="border-t-2 border-pitch-500 bg-pitch-50 font-semibold">
            <td className="px-3 py-2" colSpan={2}>
              Total
            </td>
            <td className="px-3 py-2 text-right tabular-nums">{totals.apps}</td>
            <td className="px-3 py-2 text-right tabular-nums">({totals.goals})</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
