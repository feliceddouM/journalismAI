import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../api/client.js'

const FIELDS = [
  { key: 'title_excerpt', label: 'Title / Excerpt', type: 'text', full: true },
  { key: 'post_url', label: 'LinkedIn Post URL', type: 'url', full: true },
  { key: 'published_at', label: 'Published Date', type: 'date', required: true },
  { key: 'publish_time', label: 'Publish Time', type: 'text', placeholder: 'e.g. 1:35 PM' },
  { key: 'impressions', label: 'Impressions', type: 'number' },
  { key: 'members_reached', label: 'Members Reached', type: 'number' },
  { key: 'profile_viewers', label: 'Profile Viewers', type: 'number' },
  { key: 'follows', label: 'Followers Gained', type: 'number' },
  { key: 'reactions', label: 'Reactions', type: 'number' },
  { key: 'comments', label: 'Comments', type: 'number' },
  { key: 'reposts', label: 'Reposts', type: 'number' },
  { key: 'saves', label: 'Saves', type: 'number' },
  { key: 'sends', label: 'Sends on LinkedIn', type: 'number' },
  { key: 'top_job_title', label: 'Top Job Title', type: 'text' },
  { key: 'top_location', label: 'Top Location', type: 'text' },
  { key: 'top_industry', label: 'Top Industry', type: 'text' },
]

const defaults = Object.fromEntries(FIELDS.map(f => [f.key, f.type === 'number' ? 0 : '']))

export default function PostForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const [form, setForm] = useState(defaults)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isEdit) {
      api.getPost(id).then(post => {
        const vals = {}
        FIELDS.forEach(f => { vals[f.key] = post[f.key] ?? (f.type === 'number' ? 0 : '') })
        setForm(vals)
      }).catch(() => navigate('/posts'))
    }
  }, [id])

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = { ...form }
      FIELDS.filter(f => f.type === 'number').forEach(f => { data[f.key] = Number(data[f.key]) || 0 })
      FIELDS.filter(f => f.type !== 'number').forEach(f => { if (data[f.key] === '') data[f.key] = null })
      if (isEdit) await api.updatePost(id, data)
      else await api.createPost(data)
      navigate('/posts')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="actions-row">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <h1 className="page-title">{isEdit ? 'Edit Post' : 'Add Post Manually'}</h1>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {FIELDS.map(f => (
              <div key={f.key} className={`form-group${f.full ? ' full' : ''}`}>
                <label>{f.label}{f.required ? ' *' : ''}</label>
                <input
                  type={f.type}
                  value={form[f.key]}
                  placeholder={f.placeholder || ''}
                  required={f.required}
                  min={f.type === 'number' ? 0 : undefined}
                  onChange={e => set(f.key, e.target.value)}
                />
              </div>
            ))}
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={loading}>
                {loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Post'}
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => navigate(-1)}>Cancel</button>
            </div>
          </div>
          {error && <p className="error-msg">{error}</p>}
        </form>
      </div>
    </div>
  )
}
