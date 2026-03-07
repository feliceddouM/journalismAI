import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Layout/Sidebar.jsx'
import DashboardPage from './components/Dashboard/DashboardPage.jsx'
import PostsListPage from './components/Posts/PostsListPage.jsx'
import PostDetailPage from './components/Posts/PostDetailPage.jsx'
import PostForm from './components/Posts/PostForm.jsx'
import CsvUploadPage from './components/Upload/CsvUploadPage.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/posts" element={<PostsListPage />} />
            <Route path="/posts/new" element={<PostForm />} />
            <Route path="/posts/:id" element={<PostDetailPage />} />
            <Route path="/posts/:id/edit" element={<PostForm />} />
            <Route path="/upload" element={<CsvUploadPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
