import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { StatCard } from '../../components/ui/Card'
import { StatusBadge } from '../../components/ui/Badge'
import { Users, MessageSquare, TrendingUp, Clock } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format, startOfWeek, subDays } from 'date-fns'

export default function ManagerDashboard() {
  const { profile } = useAuth()
  const storeName = profile?.store_name
  const [stats, setStats] = useState({ employees: 0, requests: 0, revenue: 0 })
  const [todayShifts, setTodayShifts] = useState([])
  const [openRequests, setOpenRequests] = useState([])
  const [revenueTrend, setRevenueTrend] = useState([])
  const [loading, setLoading] = useState(true)

  async function load() {
    const today = new Date()
    const weekStart = format(startOfWeek(today, { weekStartsOn: 0 }), 'yyyy-MM-dd')
    const dayOfWeek = today.getDay()
    const since = format(subDays(today, 13), 'yyyy-MM-dd')
    const todayStr = format(today, 'yyyy-MM-dd')

    const [empRes, reqRes, revRes, shiftsRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('store_name', storeName).eq('role', 'employee'),
      supabase.from('requests').select('*').eq('store_name', storeName).eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
      supabase.from('revenue').select('*').eq('store_name', storeName).gte('date', since).lte('date', todayStr).order('date'),
      supabase.from('shifts').select('*, profiles(full_name)').eq('store_name', storeName).eq('week_start', weekStart).eq('day_of_week', dayOfWeek),
    ])

    setStats({
      employees: empRes.count || 0,
      requests: reqRes.data?.length || 0,
      revenue: (revRes.data || []).reduce((s, r) => s + r.amount, 0),
    })
    setOpenRequests(reqRes.data || [])
    setTodayShifts((shiftsRes.data || []).filter(s => s.shift_type !== 'off'))

    const byDate = {}
    for (const r of revRes.data || []) {
      byDate[r.date] = (byDate[r.date] || 0) + r.amount
    }
    setRevenueTrend(Object.entries(byDate).map(([date, total]) => ({ date: format(new Date(date), 'd/M'), total })))
    setLoading(false)
  }

  useEffect(() => {
    if (storeName) load()
  }, [storeName])

  if (loading) return <div className="text-gray-400 text-sm">טוען...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">סקירה כללית</h1>
        <p className="text-gray-500 text-sm mt-1">{storeName}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="עובדים בסניף" value={stats.employees} icon={Users} color="#1A3A8F" />
        <StatCard label="בקשות פתוחות" value={stats.requests} icon={MessageSquare} color="#E02020" />
        <StatCard label="הכנסות (14 יום)" value={`₪${stats.revenue.toLocaleString()}`} icon={TrendingUp} color="#059669" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="font-bold text-gray-800 mb-4">מגמת הכנסות — 14 יום אחרונים</h2>
          {revenueTrend.length === 0 ? (
            <p className="text-gray-400 text-sm">אין נתוני הכנסות</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => `₪${v.toLocaleString()}`} />
                <Line type="monotone" dataKey="total" stroke="#1A3A8F" strokeWidth={2} dot={{ r: 3 }} name="הכנסות" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Clock size={16} />משמרות היום</h2>
          {todayShifts.length === 0 ? (
            <p className="text-gray-400 text-sm">אין משמרות מתוזמנות להיום</p>
          ) : (
            <div className="space-y-2">
              {todayShifts.map(s => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0 text-sm">
                  <span className="font-medium text-gray-800">{s.profiles?.full_name}</span>
                  <span className="text-gray-500">{s.start_time}–{s.end_time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h2 className="font-bold text-gray-800 mb-4">בקשות פתוחות</h2>
        {openRequests.length === 0 ? (
          <p className="text-gray-400 text-sm">אין בקשות פתוחות</p>
        ) : (
          <div className="space-y-3">
            {openRequests.map(r => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{r.subject}</p>
                  <p className="text-xs text-gray-400">{r.type} · {new Date(r.created_at).toLocaleDateString('he-IL')}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
