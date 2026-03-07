import { useState, useEffect } from 'react'
import { api } from '../../api/client.js'
import MetricCard from './MetricCard.jsx'
import ImpressionsTimeline from '../Charts/ImpressionsTimeline.jsx'
import TopPostsBarChart from '../Charts/TopPostsBarChart.jsx'

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    api.getSummary().then(setSummary).catch(() => setError('Could not load stats'))
    api.getTimeline().then(setTimeline).catch(() => {})
  }, [])

  if (error) return <div className="error-msg">{error}</div>
  if (!summary) return <div className="muted">Loading…</div>

  const cards = [
    { label: 'Total Posts', value: summary.total_posts },
    { label: 'Total Impressions', value: summary.total_impressions },
    { label: 'Avg Impressions', value: summary.avg_impressions, format: 'decimal' },
    { label: 'Total Reactions', value: summary.total_reactions },
    { label: 'Followers Gained', value: summary.total_follows },
    { label: 'Total Saves', value: summary.total_saves },
    { label: 'Members Reached', value: summary.total_members_reached },
    { label: 'Total Reposts', value: summary.total_reposts },
  ]

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>

      <div className="card-grid">
        {cards.map(c => (
          <MetricCard key={c.label} label={c.label} value={c.value} format={c.format} />
        ))}
      </div>

      <div className="charts-row">
        <div className="card">
          <div className="section-title">Performance Over Time</div>
          <ImpressionsTimeline data={timeline} />
        </div>
        <div className="card">
          <TopPostsBarChart />
        </div>
      </div>

      {summary.total_posts === 0 && (
        <div className="empty-state">
          <h3>No posts yet</h3>
          <p>Import your LinkedIn post CSVs to get started.</p>
        </div>
      )}
    </div>
  )
}
