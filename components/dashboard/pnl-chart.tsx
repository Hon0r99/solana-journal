"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatSignedUsd } from "@/lib/format";

export interface PnlChartPoint {
  date: string;
  value: number; // cumulative realized PnL (USD)
}

export function PnlChart({ data }: { data: PnlChartPoint[] }) {
  const positive = data.length === 0 || data[data.length - 1].value >= 0;
  const color = positive ? "#16a34a" : "#dc2626";

  return (
    <div className="rounded-lg border border-border bg-card p-5 text-card-foreground">
      <p className="text-sm font-medium">Realized PnL (last 90 days)</p>
      {data.length === 0 ? (
        <div className="mt-4 flex h-56 items-center justify-center text-sm text-muted-foreground">
          No closed trades in the last 90 days.
        </div>
      ) : (
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="pnl" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#71717a" }} stroke="#d4d4d8" />
              <YAxis
                tick={{ fontSize: 12, fill: "#71717a" }}
                stroke="#d4d4d8"
                width={64}
                tickFormatter={(v: number) => formatSignedUsd(v)}
              />
              <Tooltip
                formatter={(v) => [formatSignedUsd(Number(v)), "Cumulative PnL"]}
                contentStyle={{ fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                fill="url(#pnl)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
