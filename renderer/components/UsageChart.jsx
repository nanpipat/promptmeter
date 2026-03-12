import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

const COLORS = ['#9333ea', '#10a37f', '#6366f1', '#0ea5e9', '#d97706']

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    const d = payload[0].payload
    return (
      <div className="bg-white border border-zinc-200 rounded-lg px-3 py-2 text-xs shadow-lg">
        <p className="font-semibold text-zinc-700">{d.label}</p>
        <p className="text-purple-600">{d.displayValue}</p>
      </div>
    )
  }
  return null
}

export default function UsageChart({ data }) {
  // Only chart cost-type metrics for simplicity
  const chartData = data
    .filter((u) => u.metric_type === 'cost' && !u.loading && !u.error)
    .map((u) => ({
      label: u.provider.charAt(0).toUpperCase() + u.provider.slice(1),
      value: u.value,
      displayValue: `$${u.value.toFixed(2)}`,
    }))

  if (chartData.length < 2) return null

  return (
    <div className="bg-zinc-50 rounded-xl p-3">
      <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
        Cost Breakdown
      </p>
      <ResponsiveContainer width="100%" height={100}>
        <BarChart data={chartData} barSize={28} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 9, fill: '#71717a' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}`}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {chartData.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
