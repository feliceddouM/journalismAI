import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip,
} from 'recharts'

const METRICS = [
  { key: 'impressions', label: 'Impressions' },
  { key: 'members_reached', label: 'Reached' },
  { key: 'reactions', label: 'Reactions' },
  { key: 'comments', label: 'Comments' },
  { key: 'reposts', label: 'Reposts' },
  { key: 'saves', label: 'Saves' },
  { key: 'follows', label: 'Follows' },
]

export default function MetricComparisonChart({ post }) {
  if (!post) return null

  // Normalize values to 0–100 scale for radar readability
  const max = Math.max(...METRICS.map(m => post[m.key] || 0), 1)
  const data = METRICS.map(m => ({
    metric: m.label,
    value: Math.round(((post[m.key] || 0) / max) * 100),
    raw: post[m.key] || 0,
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data}>
        <PolarGrid />
        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12 }} />
        <PolarRadiusAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
        <Radar
          name="Score"
          dataKey="value"
          stroke="#0a66c2"
          fill="#0a66c2"
          fillOpacity={0.25}
          strokeWidth={2}
        />
        <Tooltip
          formatter={(value, name, props) => [props.payload.raw, props.payload.metric]}
          contentStyle={{ fontSize: 12, borderRadius: 6 }}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}
