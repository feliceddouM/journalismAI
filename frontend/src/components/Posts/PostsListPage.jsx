import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../../api/client.js'

const SORT_OPTIONS = [
  { value: 'published_at', label: 'Date' },
  { value: 'impressions', label: 'Impressions' },
  { value: 'reactions', label: 'Reactions' },
  { value: 'follows', label: 'Followers Gained' },
  { value: 'saves', label: 'Saves' },
  { value: 'reposts', label: 'Reposts' },
  { value: 'comments', label: 'Comments' },
  { value: 'members_reached', label: 'Members Reached' },
]

const fmt = (n) => Number(n).toLocaleString()
const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

export default function PostsListPage() {
  const [posts, setPosts] = useState([])
  const [sortBy, setSortBy] = useState('published_at')
  const [order, setOrder] = useState('desc')
  const navigate = useNavigate()

  const load = () => {
    api.getPosts({ sort_by: sortBy, order }).then(setPosts).catch(() => {})
  }

  useEffect(() => { load() }, [sortBy, order])

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this post?')) return
    await api.deletePost(id)
    load()
  }

  const toggleOrder = () => setOrder(o => o === 'desc' ? 'asc' : 'desc')

  return (
    <div>
      <div className="actions-row">
        <h1 className="page-title" style={{ margin: 0 }}>All Posts</h1>
        <span className="spacer" />
        <Link to="/posts/new"><button className="btn btn-primary">+ Add Post</button></Link>
      </div>

      <div className="filters-bar">
        <label style={{ color: 'var(--muted)', fontSize: 12 }}>Sort by</label>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button className="btn btn-secondary" onClick={toggleOrder} style={{ padding: '5px 12px' }}>
          {order === 'desc' ? '↓ Desc' : '↑ Asc'}
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="empty-state">
          <h3>No posts yet</h3>
          <p>Import CSVs or add a post manually.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Post</th>
                <th>Impressions</th>
                <th>Reactions</th>
                <th>Saves</th>
                <th>Reposts</th>
                <th>Follows</th>
                <th>Comments</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {posts.map(p => (
                <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/posts/${p.id}`)}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(p.published_at)}</td>
                  <td>
                    <div className="truncate">{p.title_excerpt || <span className="muted">Untitled</span>}</div>
                    {p.post_url && (
                      <a href={p.post_url} target="_blank" rel="noopener noreferrer"
                        style={{ fontSize: 11, color: 'var(--blue)' }}
                        onClick={e => e.stopPropagation()}>
                        View on LinkedIn ↗
                      </a>
                    )}
                  </td>
                  <td>{fmt(p.impressions)}</td>
                  <td>{fmt(p.reactions)}</td>
                  <td>{fmt(p.saves)}</td>
                  <td>{fmt(p.reposts)}</td>
                  <td>{fmt(p.follows)}</td>
                  <td>{fmt(p.comments)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                      <Link to={`/posts/${p.id}/edit`}>
                        <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }}>Edit</button>
                      </Link>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={(e) => handleDelete(e, p.id)}>Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
