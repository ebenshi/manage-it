import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const LINE_COLORS = ['#1A3A8F', '#E02020', '#059669', '#D97706']

const GRANULARITY_LABELS = { day: 'יומי', week: 'שבועי', month: 'חודשי' }

const EMPTY_FORM = { store_name: BRANCHES[0], date: new Date().toISOString().slice(0, 10), granularity: 'day', amount: '' }

export default function Revenue({ storeName = null }) {
  const isAdmin = !storeName
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterBranch, setFilterBranch] = useState(storeName || '')
  const [filterMode, setFilterMode] = useState('month') // 'month' | 'date'
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7))
  const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0, 10))
  const [showAdd, setShowAdd] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [filterBranch, filterMode, filterMonth, filterDate])

  async function load() {
    let q = supabase.from('revenue').select('*').order('date', { ascending: false })
    if (filterBranch) q = q.eq('store_name', filterBranch)
    if (filterMode === 'date' && filterDate) {
      q = q.eq('date', filterDate)
    } else if (filterMode === 'month' && filterMonth) {
      q = q.gte('date', filterMonth + '-01').lte('date', filterMonth + '-31')
    }
    const { data } = await q
    setEntries(data || [])
    setLoading(false)
  }

  async function handleSave() {
    if (!form.amount || isNaN(form.amount)) return
    setSaving(true)
    const payload = { store_name: form.store_name, date: form.date, granularity: form.granularity, amount: parseFloat(form.amount) }
    if (editingEntry) {
      await supabase.from('revenue').update(payload).eq('id', editingEntry.id)
      setEditingEntry(null)
    } else {
      await supabase.from('revenue').insert(payload)
      setShowAdd(false)
    }
    setSaving(false)
    load()
  }

  async function handleDelete(id) {
    await supabase.from('revenue').delete().eq('id', id)
    load()
  }

  // Build chart data
  const chartData = BRANCHES.map(b => {
    const total = entries.filter(e => e.store_name === b).reduce((s, e) => s + e.amount, 0)
    return { name: b.replace('פלדמן ', ''), total }
  })

  // Daily trend per branch, for the entries currently in view
  const trendData = (() => {
    const byDate = {}
    for (const e of entries) {
      if (!byDate[e.date]) byDate[e.date] = { date: e.date }
      byDate[e.date][e.store_name] = (byDate[e.date][e.store_name] || 0) + e.amount
    }
    return Object.values(byDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(row => ({ ...row, label: new Date(row.date).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) }))
  })()

  const currentPeriodLabel = (() => {
    if (filterMode === 'date') {
      if (!filterDate) return 'כל הזמנים'
      const [y, m, d] = filterDate.split('-').map(Number)
      return `${d}.${m}.${y}`
    }
    if (!filterMonth) return 'כל הזמנים'
    const [y, m] = filterMonth.split('-')
    const d = new Date(+y, +m - 1, 1)
    return d.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })
  })()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">רווחים ונתונים</h1>
          <p className="text-[#1A3A8F] text-sm font-medium mt-0.5">תקופה: {currentPeriodLabel}</p>
        </div>
        <button onClick={() => { setForm({ ...EMPTY_FORM, store_name: storeName || BRANCHES[0] }); setShowAdd(true) }}
          className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
          <Plus size={16} />הוסף רשומה
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        {isAdmin && (
          <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
            <option value="">כל הסניפים</option>
            {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          <button onClick={() => setFilterMode('month')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${filterMode === 'month' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            חודש
          </button>
          <button onClick={() => setFilterMode('date')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${filterMode === 'date' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            תאריך מדויק
          </button>
        </div>
        {filterMode === 'month' ? (
          <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
        ) : (
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
        )}
      </div>

      {/* Cross-branch charts (admin) */}
      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-gray-800 mb-4">השוואה בין סניפים — {currentPeriodLabel}</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => `₪${v.toLocaleString()}`} />
                <Bar dataKey="total" fill="#1A3A8F" radius={[4, 4, 0, 0]} name="הכנסות" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-gray-800 mb-4">מגמה יומית לפי סניף — {currentPeriodLabel}</h2>
            {trendData.length === 0 ? (
              <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">אין נתונים להצגה</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={v => `₪${v.toLocaleString()}`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {BRANCHES.map((b, i) => (
                    <Line key={b} type="monotone" dataKey={b} name={b.replace('פלדמן ', '')}
                      stroke={LINE_COLORS[i % LINE_COLORS.length]} strokeWidth={2} dot={{ r: 2 }} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">טוען...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">אין רשומות לתקופה זו</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {isAdmin && <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">סניף</th>}
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">תאריך</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">פירוט</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">סכום</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {entries.map(e => (
                <tr key={e.id} className="hover:bg-gray-50/50">
                  {isAdmin && <td className="px-4 py-3 text-sm text-gray-600">{e.store_name}</td>}
                  <td className="px-4 py-3 text-sm text-gray-600">{new Date(e.date).toLocaleDateString('he-IL')}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{GRANULARITY_LABELS[e.granularity]}</td>
                  <td className="px-4 py-3 text-sm font-bold text-green-700">₪{e.amount.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => { setForm({ ...e, amount: String(e.amount) }); setEditingEntry(e) }}
                        className="p-1.5 text-gray-400 hover:text-[#1A3A8F] transition-colors"><Pencil size={15} /></button>
                      <button onClick={() => setDeletingId(e.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={showAdd || !!editingEntry} onClose={() => { setShowAdd(false); setEditingEntry(null) }}
        title={editingEntry ? 'עריכת רשומה' : 'הוספת רשומת הכנסה'}>
        <div className="space-y-4">
          {isAdmin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סניף</label>
              <select value={form.store_name} onChange={e => setForm(f => ({ ...f, store_name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תאריך</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">פירוט</label>
              <select value={form.granularity} onChange={e => setForm(f => ({ ...f, granularity: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                <option value="day">יומי</option>
                <option value="week">שבועי</option>
                <option value="month">חודשי</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">סכום (₪)</label>
            <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {saving ? 'שומר...' : 'שמור'}
            </button>
            <button onClick={() => { setShowAdd(false); setEditingEntry(null) }}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal open={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={() => handleDelete(deletingId)}
        message="האם למחוק רשומה זו?" confirmLabel="מחק" danger />
    </div>
  )
}
