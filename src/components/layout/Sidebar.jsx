import { Link, useLocation } from 'react-router-dom'
import {
  Home, Calendar, BarChart2, MessageSquare, FileText,
  Target, Users, Settings, ChevronDown, LogOut, Eye, EyeOff
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useState } from 'react'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const adminNav = [
  { to: '/admin', icon: Home, label: 'סקירה כללית' },
  { to: '/admin/schedule', icon: Calendar, label: 'לוח שבועי — כל הסניפים' },
  { to: '/admin/revenue', icon: BarChart2, label: 'רווחים ונתונים' },
  { to: '/admin/requests', icon: MessageSquare, label: 'בקשות' },
  { to: '/admin/price-lists', icon: FileText, label: 'מחירונים' },
  { to: '/admin/customer-club', icon: Target, label: 'מועדון לקוחות' },
  { to: '/admin/employees', icon: Users, label: 'ניהול עובדים' },
  { to: '/settings', icon: Settings, label: 'הגדרות אישיות' },
]

const managerNav = [
  { to: '/manager', icon: Home, label: 'סקירה כללית' },
  { to: '/manager/schedule', icon: Calendar, label: 'לוח שבועי' },
  { to: '/manager/revenue', icon: BarChart2, label: 'רווחים ונתונים' },
  { to: '/manager/requests', icon: MessageSquare, label: 'בקשות' },
  { to: '/manager/price-lists', icon: FileText, label: 'מחירון' },
  { to: '/settings', icon: Settings, label: 'הגדרות אישיות' },
]

const employeeNav = [
  { to: '/employee', icon: Home, label: 'הבית שלי' },
  { to: '/employee/shifts', icon: Calendar, label: 'המשמרות שלי' },
  { to: '/employee/availability', icon: Calendar, label: 'הגשת זמינות' },
  { to: '/employee/payslips', icon: FileText, label: 'תלושי שכר' },
  { to: '/settings', icon: Settings, label: 'הגדרות אישיות' },
]

function NavItem({ to, icon: Icon, label, exact }) {
  const location = useLocation()
  const isActive = exact ? location.pathname === to : location.pathname.startsWith(to) && (to !== '/admin' || location.pathname === '/admin' || location.pathname.startsWith('/admin/'))
  const active = exact ? location.pathname === to : (to.split('/').length > 2 ? location.pathname.startsWith(to) : location.pathname === to)

  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg mx-2 text-sm transition-colors ${
        active
          ? 'bg-[#1A3A8F] text-white'
          : 'text-gray-400 hover:text-white hover:bg-white/10'
      }`}
    >
      <Icon size={18} />
      <span>{label}</span>
    </Link>
  )
}

export default function Sidebar() {
  const { profile, viewAs, setViewAs, signOut, effectiveRole } = useAuth()
  const [viewAsOpen, setViewAsOpen] = useState(false)

  const navItems =
    effectiveRole === 'admin' ? adminNav :
    effectiveRole === 'manager' ? managerNav :
    employeeNav

  const roleLabel =
    profile?.role === 'admin' ? 'מנהל ראשי' :
    profile?.role === 'manager' ? 'מנהל סניף' :
    'עובד'

  return (
    <div className="flex flex-col h-full bg-[#1A1A2E] text-white w-64 flex-shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#1A3A8F] rounded-lg flex items-center justify-center text-white font-bold text-lg">
            פ
          </div>
          <div>
            <div className="font-bold text-sm leading-tight">הגלידות של פלדמן</div>
            <div className="text-xs text-gray-400">מערכת ניהול</div>
          </div>
        </div>
      </div>

      {/* View-As banner (admin only) */}
      {profile?.role === 'admin' && (
        <div className="px-3 pt-3">
          <button
            onClick={() => setViewAsOpen(!viewAsOpen)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/5 text-xs text-gray-300 hover:bg-white/10 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Eye size={14} />
              {viewAs ? `צפייה כ: ${viewAs === 'manager' ? 'מנהל סניף' : 'עובד'}` : 'צפייה כ-'}
            </span>
            <ChevronDown size={14} className={`transition-transform ${viewAsOpen ? 'rotate-180' : ''}`} />
          </button>
          {viewAsOpen && (
            <div className="mt-1 bg-[#0f0f1e] rounded-lg overflow-hidden border border-white/10">
              <button
                onClick={() => { setViewAs(viewAs === 'manager' ? null : 'manager'); setViewAsOpen(false) }}
                className="w-full text-right px-3 py-2 text-xs text-gray-300 hover:bg-white/10 transition-colors"
              >
                {viewAs === 'manager' ? '✓ ' : ''}צפה כמנהל סניף
              </button>
              <button
                onClick={() => { setViewAs(viewAs === 'employee' ? null : 'employee'); setViewAsOpen(false) }}
                className="w-full text-right px-3 py-2 text-xs text-gray-300 hover:bg-white/10 transition-colors"
              >
                {viewAs === 'employee' ? '✓ ' : ''}צפה כעובד
              </button>
              {viewAs && (
                <button
                  onClick={() => { setViewAs(null); setViewAsOpen(false) }}
                  className="w-full text-right px-3 py-2 text-xs text-red-400 hover:bg-white/10 transition-colors border-t border-white/10"
                >
                  חזרה לתצוגת מנהל ראשי
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-[#1A3A8F] flex items-center justify-center text-sm font-medium">
            {profile?.full_name?.[0] || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{profile?.full_name}</div>
            <div className="text-xs text-gray-400">{roleLabel}</div>
          </div>
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors w-full"
        >
          <LogOut size={14} />
          התנתקות
        </button>
      </div>
    </div>
  )
}
