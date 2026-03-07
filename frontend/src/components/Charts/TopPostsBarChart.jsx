import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { api } from '../../api/client.js'

const METRICS = [
  { value: 'impressions', label: 'Impressions' },
  { value: 'reactions', label: 'Reactions' },
  { value: 'follows', label: 'Followers Gained' },
  { value: 'saves', label: 'Saves' },
  { value: 'reposts', label: 'Reposts' },
  { value: 'comments', label: 'Comments' },
  { value: 'members_reached', label: 'Members Reached' },
]

const truncate = (str, n = 30) => str && str.length > n ? str.slice(0, n) + '…' : (str || 'Untitled')

export default function TopPostsBarChart() {
  const [metric, setMetric] = useState('impressions')
  const [data, setData] = useState([])

  useEffect(() => {
    api.getTopPosts(metric, 8).then(posts => {
      setData(posts.map(p => ({
        name: truncate(p.title_excerpt || p.published_at),
        value: p[metric],
        id: p.id,
      })))
    }).catch(() => {})
  }, [metric])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span className="section-title" style={{ margin: 0 }}>Top Posts</span>
        <select value={metric} onChange={e => setMetric(e.target.value)} style={{ fontSize: 12, padding: '4px 8px' }}>
          {METRICS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>
      {data.length === 0
        ? <div className="muted" style={{ textAlign: 'center', padding: '40px' }}>No data yet</div>
        : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
              <Bar dataKey="value" name={METRICS.find(m => m.value === metric)?.label} radius={[0, 4, 4, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? '#0a66c2' : '#7ab4e8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )
      }
    </div>
  )
}
