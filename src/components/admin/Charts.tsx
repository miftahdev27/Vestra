"use client";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
export function RevenueChart({ data, symbol }: { data: { day: string; revenue: number }[]; symbol: string }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <defs><linearGradient id="rv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity={0.6} /><stop offset="1" stopColor="var(--accent)" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={4} />
          <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={48} />
          <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 3, fontSize: 12 }} formatter={(v) => [`${symbol}${Number(v).toLocaleString()}`, ""]} />
          <Area type="monotone" dataKey="revenue" stroke="var(--text)" strokeWidth={1.5} fill="url(#rv)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
