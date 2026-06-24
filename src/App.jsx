import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import BrandLogo from './components/layout/BrandLogo'

import Login from './pages/auth/Login'
import ResetPassword from './pages/auth/ResetPassword'

import AdminDashboard from './pages/admin/Dashboard'
import AdminSchedule from './pages/admin/Schedule'
import AdminRevenue from './pages/admin/Revenue'
import AdminRequests from './pages/admin/Requests'
import AdminPriceLists from './pages/admin/PriceLists'
import AdminCustomerClub from './pages/admin/CustomerClub'
import AdminEmployees from './pages/admin/Employees'

import ManagerDashboard from './pages/manager/Dashboard'
import ManagerSchedule from './pages/manager/Schedule'
import ManagerRevenue from './pages/manager/Revenue'
import ManagerRequests from './pages/manager/Requests'
import ManagerPriceLists from './pages/manager/PriceLists'

import EmployeeHome from './pages/employee/Home'
import EmployeeMyShifts from './pages/employee/MyShifts'
import EmployeeSubmitAvailability from './pages/employee/SubmitAvailability'
import EmployeePayslips from './pages/employee/Payslips'

import PersonalSettings from './pages/settings/PersonalSettings'

function Splash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFF8F0]">
      <BrandLogo size="lg" theme="light" />
    </div>
  )
}

function NoProfile() {
  const { signOut } = useAuth()
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFF8F0]">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center space-y-4">
        <BrandLogo size="md" theme="light" />
        <p className="text-gray-700 text-sm">
          לא נמצא פרופיל משתמש עבור חשבון זה. פנה למנהל המערכת.
        </p>
        <button
          onClick={signOut}
          className="w-full bg-[#1A3A8F] text-white rounded-lg py-2.5 font-medium text-sm hover:bg-[#162f73] transition-colors"
        >
          התנתקות
        </button>
      </div>
    </div>
  )
}

function roleHome(role) {
  if (role === 'admin') return '/admin'
  if (role === 'manager') return '/manager'
  if (role === 'employee') return '/employee'
  return null
}

function PublicRoute({ children }) {
  const { user, loading, effectiveRole } = useAuth()
  if (loading) return <Splash />
  if (user) {
    const home = roleHome(effectiveRole)
    return <Navigate to={home || '/login'} replace />
  }
  return children
}

function RoleRoute({ role }) {
  const { user, loading, effectiveRole } = useAuth()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" replace />
  const home = roleHome(effectiveRole)
  if (!home) return <NoProfile />
  if (effectiveRole !== role) return <Navigate to={home} replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

function SettingsRoute() {
  const { user, loading, effectiveRole } = useAuth()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" replace />
  if (!roleHome(effectiveRole)) return <NoProfile />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

function HomeRedirect() {
  const { user, loading, effectiveRole } = useAuth()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" replace />
  const home = roleHome(effectiveRole)
  if (!home) return <NoProfile />
  return <Navigate to={home} replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/admin" element={<RoleRoute role="admin" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="schedule" element={<AdminSchedule />} />
        <Route path="revenue" element={<AdminRevenue />} />
        <Route path="requests" element={<AdminRequests />} />
        <Route path="price-lists" element={<AdminPriceLists />} />
        <Route path="customer-club" element={<AdminCustomerClub />} />
        <Route path="employees" element={<AdminEmployees />} />
      </Route>

      <Route path="/manager" element={<RoleRoute role="manager" />}>
        <Route index element={<ManagerDashboard />} />
        <Route path="schedule" element={<ManagerSchedule />} />
        <Route path="revenue" element={<ManagerRevenue />} />
        <Route path="requests" element={<ManagerRequests />} />
        <Route path="price-lists" element={<ManagerPriceLists />} />
      </Route>

      <Route path="/employee" element={<RoleRoute role="employee" />}>
        <Route index element={<EmployeeHome />} />
        <Route path="shifts" element={<EmployeeMyShifts />} />
        <Route path="availability" element={<EmployeeSubmitAvailability />} />
        <Route path="payslips" element={<EmployeePayslips />} />
      </Route>

      <Route path="/settings" element={<SettingsRoute />}>
        <Route index element={<PersonalSettings />} />
      </Route>

      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
