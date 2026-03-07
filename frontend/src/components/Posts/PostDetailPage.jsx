import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { api } from '../../api/client.js'
import MetricComparisonChart from '../Charts/MetricComparisonChart.jsx'

const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
const fmt = (n) => Number(n).toLocaleString()

const METRICS = [
  { key: 'impressions', label: 'Impressions' },
  { key: 'members_reached', label: 'Members Reached' },
  { key: 'profile_viewers', label: 'Profile Viewers' },
  { key: 'reactions', label: 'Reactions' },
  { key: 'comments', label: 'Comments' },
  { key: 'reposts', label: 'Reposts' },
  { key: 'saves', label: 'Saves' },
  { key: 'sends', label: 'Sends on LinkedIn' },
  { key: 'follows', label: 'Followers Gained' },
]

export default function PostDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState(null)

  useEffect(() => {
    api.getPost(id).then(setPost).catch(() => navigate('/posts'))
  }, [id])

  if (!post) return <div className="muted">Loading…</div>

  return (
    <div>
      <div className="actions-row">
        <button className="btn btn-secondary" onClick={() => navigate('/posts')}>← Back</button>
        <span className="spacer" />
        <Link to={`/posts/${id}/edit`}>
          <button className="btn btn-primary">Edit</button>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
            {fmtDate(post.published_at)}{post.publish_time ? ` · ${post.publish_time}` : ''}
            <span className="badge" style={{ marginLeft: 8 }}>{post.source}</span>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
            {post.title_excerpt || <span className="muted">Untitled post</span>}
          </h2>
          {post.post_url && (
            <a href={post.post_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--blue)', fontSize: 13 }}>
              View on LinkedIn ↗
            </a>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
          {METRICS.map(({ key, label }) => (
            <div key={key} style={{ background: 'var(--bg)', borderRadius: 6, padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--blue)' }}>{fmt(post[key])}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="charts-row">
        <div className="card">
          <div className="section-title">Metric Breakdown</div>
          <MetricComparisonChart post={post} />
        </div>

        {(post.top_job_title || post.top_location || post.top_industry) && (
          <div className="card">
            <div className="section-title">Audience Highlights</div>
            <table>
              <tbody>
                {post.top_job_title && <tr><td className="muted">Top Job Title</td><td><strong>{post.top_job_title}</strong></td></tr>}
                {post.top_location && <tr><td className="muted">Top Location</td><td><strong>{post.top_location}</strong></td></tr>}
                {post.top_industry && <tr><td className="muted">Top Industry</td><td><strong>{post.top_industry}</strong></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
