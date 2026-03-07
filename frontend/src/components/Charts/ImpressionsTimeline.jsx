import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

const LINES = [
  { key: 'impressions', color: '#0a66c2' },
  { key: 'reactions', color: '#e74c3c' },
  { key: 'comments', color: '#2ecc71' },
  { key: 'reposts', color: '#f39c12' },
  { key: 'saves', color: '#9b59b6' },
  { key: 'follows', color: '#1abc9c' },
]

const fmt = (d) => {
  const date = new Date(d + 'T00:00:00')
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function ImpressionsTimeline({ data }) {
  if (!data || data.length === 0) {
    return <div className="muted" style={{ textAlign: 'center', padding: '40px' }}>No data yet</div>
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="published_at" tickFormatter={fmt} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          labelFormatter={(v) => fmt(v)}
          contentStyle={{ fontSize: 12, borderRadius: 6 }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {LINES.map(({ key, color }) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={color}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
