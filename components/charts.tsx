"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const COLORS = ["#0f766e", "#14b8a6", "#f59e0b", "#f97316", "#64748b", "#ef4444"];

export function LatencyChart({
  data,
}: {
  data: { t: string; latency: number | null; p50: number | null; p95: number | null }[];
}) {
  const rows = data.map((row) => ({
    ...row,
    label: new Date(row.t).toLocaleString(),
  }));
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
          <XAxis dataKey="label" hide />
          <YAxis stroke="var(--muted)" />
          <Tooltip />
          <Area type="monotone" dataKey="latency" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.28} name="Latency" />
          <Line type="monotone" dataKey="p50" stroke="#38bdf8" dot={false} strokeWidth={2} name="p50" />
          <Line type="monotone" dataKey="p95" stroke="#fb923c" dot={false} strokeWidth={2} name="p95" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({ counts }: { counts: Record<string, number> }) {
  const data = Object.entries(counts).map(([name, value]) => ({ name, value }));
  if (data.length === 0) {
    return <p className="muted text-sm">No status codes recorded yet.</p>;
  }
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} stroke="none">
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UptimeStrip({
  points,
}: {
  points: { success: boolean; startedAt: string }[];
}) {
  if (points.length === 0) {
    return <div className="muted text-xs">No checks yet</div>;
  }
  return (
    <div className="flex h-8 items-end gap-[2px]">
      {points.map((point) => (
        <span
          key={point.startedAt}
          title={`${point.success ? "Up" : "Down"} · ${new Date(point.startedAt).toLocaleString()}`}
          className="inline-block w-1.5 rounded-sm"
          style={{
            height: "100%",
            background: point.success ? "var(--ok)" : "var(--danger)",
          }}
        />
      ))}
    </div>
  );
}

export function Heatmap({
  cells,
}: {
  cells: { day: number; hour: number; breaches: number; total: number }[][];
}) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-cols-[40px_repeat(24,1fr)] gap-1 text-[10px]">
        <div />
        {Array.from({ length: 24 }, (_, hour) => (
          <div key={hour} className="muted text-center">{hour}</div>
        ))}
        {cells.map((row, day) => (
          <div key={day} className="contents">
            <div className="muted">{days[day]}</div>
            {row.map((cell) => {
              const intensity = cell.total === 0 ? 0 : cell.breaches / cell.total;
              return (
                <div
                  key={`${cell.day}-${cell.hour}`}
                  title={`${cell.breaches} breaches / ${cell.total} checks`}
                  className="h-5 rounded"
                  style={{
                    background:
                      cell.total === 0
                        ? "var(--bg-soft)"
                        : `rgba(194, 65, 12, ${0.15 + intensity * 0.85})`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
