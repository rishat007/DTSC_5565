import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Layout } from '@/components/Layout'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { DashboardPage } from '@/pages/DashboardPage'
import TeacherDashboardPage from '@/pages/TeacherDashboardPage'
import ParentDashboardPage from '@/pages/ParentDashboardPage'
import { UsersPage } from '@/pages/UsersPage'
import { ClassesPage } from '@/pages/ClassesPage'
import { StudentsPage } from '@/pages/StudentsPage'
import { ToxicTextsPage } from '@/pages/ToxicTextsPage'
import { ApprovalsPage } from '@/pages/ApprovalsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { SchoolsPage } from '@/pages/SchoolsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="teacher-dashboard" element={<TeacherDashboardPage />} />
          <Route path="parent-dashboard" element={<ParentDashboardPage />} />
          <Route path="schools" element={<SchoolsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="classes" element={<ClassesPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="toxic-texts" element={<ToxicTextsPage />} />
          <Route path="approvals" element={<ApprovalsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
