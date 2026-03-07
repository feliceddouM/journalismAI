import { useState, useRef } from 'react'
import { api } from '../../api/client.js'

export default function CsvUploadPage() {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const inputRef = useRef()

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return
    setLoading(true)
    setResult(null)
    try {
      const res = await api.uploadCSVs(Array.from(files))
      setResult(res)
    } catch (e) {
      setResult({ inserted: 0, skipped: 0, errors: [e.message] })
    } finally {
      setLoading(false)
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const resultType = result
    ? result.inserted > 0 && result.errors.length === 0 ? 'success'
    : result.errors.length > 0 && result.inserted === 0 ? 'error'
    : 'partial'
    : null

  return (
    <div>
      <h1 className="page-title">Import LinkedIn CSVs</h1>

      <div className="card" style={{ marginBottom: 24 }}>
        <p style={{ marginBottom: 16, color: 'var(--muted)', lineHeight: 1.6 }}>
          For each LinkedIn post, go to its analytics page and click <strong>Export</strong> to download the CSV.
          Select all the downloaded CSV files here and upload them in one batch — re-uploading a post will update its metrics automatically.
        </p>

        <div
          className={`upload-zone${dragging ? ' dragging' : ''}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="upload-icon">📂</div>
          <strong>Click or drag &amp; drop your LinkedIn CSV files here</strong>
          <p>You can select multiple files at once (one CSV per post)</p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {loading && <p className="muted" style={{ marginTop: 16, textAlign: 'center' }}>Importing…</p>}

        {result && (
          <div className={`upload-result ${resultType}`}>
            <strong>
              {result.inserted} post{result.inserted !== 1 ? 's' : ''} imported
              {result.updated > 0 ? `, ${result.updated} updated` : ''}
            </strong>
            {result.errors.length > 0 && (
              <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                {result.errors.map((e, i) => <li key={i} style={{ fontSize: 12 }}>{e}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-title">How to export from LinkedIn</div>
        <ol style={{ paddingLeft: 20, lineHeight: 2, color: 'var(--muted)', fontSize: 13 }}>
          <li>Open a post on LinkedIn</li>
          <li>Click the <strong>three dots (•••)</strong> menu on the post</li>
          <li>Select <strong>"View analytics"</strong></li>
          <li>Click <strong>"Export"</strong> in the top right of the analytics panel</li>
          <li>Save the CSV file</li>
          <li>Repeat for each post, then upload them all here at once</li>
        </ol>
      </div>
    </div>
  )
}
