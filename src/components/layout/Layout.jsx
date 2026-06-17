import Sidebar from './Sidebar'
import { useAuth } from '../../context/AuthContext'

export default function Layout({ children }) {
  const { viewAs, profile, setViewAs } = useAuth()

  return (
    <div className="flex h-screen overflow-hidden bg-[#FFF8F0]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* View-As banner */}
        {profile?.role === 'admin' && viewAs && (
          <div className="bg-[#1A3A8F] text-white px-6 py-2 flex items-center justify-between text-sm flex-shrink-0">
            <span>
              אתה צופה כ-<strong>{viewAs === 'manager' ? 'מנהל סניף' : 'עובד'}</strong> (מצב קריאה בלבד)
            </span>
            <button
              onClick={() => setViewAs(null)}
              className="underline hover:no-underline font-medium"
            >
              חזרה לתצוגת מנהל ראשי
            </button>
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
