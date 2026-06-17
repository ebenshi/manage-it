import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { StatCard } from '../../components/ui/Card'
import { Users, MessageSquare, TrendingUp, Store } from 'lucide-react'
import { StatusBadge } from '../../components/ui/Badge'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

export default function AdminDashboard() {
  const [stats, setStats] = useState({ employees: 0, requests: 0, revenue: 0 })
  const [recentRequests, setRecentRequests] = useState([])
  const [recentRevenue, setRecentRevenue] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [empRes, reqRes, revRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).neq('role', 'admin'),
        supabase.from('requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
        supabase.from('revenue').select('*').order('created_at', { ascending: false }).limit(5),
      ])
      setStats({
        employees: empRes.count || 0,
        requests: reqRes.data?.length || 0,
        revenue: revRes.data?.reduce((s, r) => s + r.amount, 0) || 0,
      })
      setRecentRequests(reqRes.data || [])
      setRecentRevenue(revRes.data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="text-gray-400 text-sm">טוען...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">סקירה כללית</h1>
        <p className="text-gray-500 text-sm mt-1">כל 4 הסניפים</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="סניפים" value={4} icon={Store} color="#1A3A8F" />
        <StatCard label="עובדים" value={stats.employees} icon={Users} color="#1A3A8F" />
        <StatCard label="בקשות פתוחות" value={stats.requests} icon={MessageSquare} color="#E02020" />
        <StatCard label="הכנסות (כולל)" value={`₪${stats.revenue.toLocaleString()}`} icon={TrendingUp} color="#059669" />
      </div>

      {/* Branches overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {BRANCHES.map(branch => (
          <div key={branch} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Store size={16} className="text-[#1A3A8F]" />
              <span className="font-medium text-sm text-gray-800">{branch}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent requests */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="font-bold text-gray-800 mb-4">בקשות אחרונות</h2>
          {recentRequests.length === 0 ? (
            <p className="text-gray-400 text-sm">אין בקשות פתוחות</p>
          ) : (
            <div className="space-y-3">
              {recentRequests.map(r => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{r.subject}</p>
                    <p className="text-xs text-gray-400">{r.store_name}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent revenue */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="font-bold text-gray-800 mb-4">הכנסות אחרונות</h2>
          {recentRevenue.length === 0 ? (
            <p className="text-gray-400 text-sm">אין נתונים</p>
          ) : (
            <div className="space-y-3">
              {recentRevenue.map(r => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-xs text-gray-400">{r.store_name}</p>
                    <p className="text-xs text-gray-400">{new Date(r.date).toLocaleDateString('he-IL')}</p>
                  </div>
                  <span className="font-bold text-green-700">₪{r.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
