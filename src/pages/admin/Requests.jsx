import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { StatusBadge } from '../../components/ui/Badge'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { Plus, Filter } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const TYPES = ['תחזוקה', 'ציוד', 'כוח אדם', 'שיווק', 'אחר']
const URGENCIES = ['נמוכה', 'בינונית', 'גבוהה']

const EMPTY_FORM = { subject: '', store_name: BRANCHES[0], type: TYPES[0], urgency: 'בינונית', details: '' }

export default function Requests({ storeName = null }) {
  const { profile } = useAuth()
  const isAdmin = !storeName && profile?.role === 'admin'
  const [tab, setTab] = useState('active') // 'active' | 'archive'
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterBranch, setFilterBranch] = useState(storeName || '')
  const [filterUrgency, setFilterUrgency] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [viewReq, setViewReq] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [tab, filterBranch, filterUrgency])

  async function load() {
    let q = supabase.from('requests').select('*').order('created_at', { ascending: false })
    if (tab === 'active') q = q.eq('status', 'pending')
    else q = q.eq('status', 'resolved')
    if (filterBranch) q = q.eq('store_name', filterBranch)
    if (storeName) q = q.eq('store_name', storeName)
    if (filterUrgency) q = q.eq('urgency', filterUrgency)
    const { data } = await q
    setRequests(data || [])
    setLoading(false)
  }

  async function toggleStatus(req) {
    const newStatus = req.status === 'pending' ? 'resolved' : 'pending'
    const update = { status: newStatus }
    if (newStatus === 'resolved') update.resolved_at = new Date().toISOString()
    await supabase.from('requests').update(update).eq('id', req.id)
    setViewReq(null)
    load()
  }

  async function handleSave() {
    if (!form.subject || !form.details) return
    setSaving(true)
    await supabase.from('requests').insert({ ...form, status: 'pending' })
    setSaving(false)
    setShowAdd(false)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">בקשות</h1>
          <p className="text-gray-500 text-sm mt-1">{requests.length} בקשות</p>
        </div>
        <button onClick={() => { setForm({ ...EMPTY_FORM, store_name: storeName || BRANCHES[0] }); setShowAdd(true) }}
          className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
          <Plus size={16} />בקשה חדשה
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {['active', 'archive'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'active' ? 'פתוחות' : 'ארכיון'}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        {isAdmin && (
          <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
            <option value="">כל הסניפים</option>
            {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <select value={filterUrgency} onChange={e => setFilterUrgency(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
          <option value="">כל רמות הדחיפות</option>
          {URGENCIES.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-gray-400 text-sm text-center py-8">טוען...</div>
        ) : requests.length === 0 ? (
          <div className="text-gray-400 text-sm text-center py-8">אין בקשות</div>
        ) : requests.map(r => (
          <div key={r.id}
            onClick={() => setViewReq(r)}
            className="bg-white rounded-xl border border-gray-100 p-4 cursor-pointer hover:border-[#1A3A8F]/30 hover:shadow-sm transition-all">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`inline-block w-2 h-2 rounded-full ${r.urgency === 'גבוהה' ? 'bg-red-500' : r.urgency === 'בינונית' ? 'bg-yellow-400' : 'bg-green-400'}`} />
                  <h3 className="font-medium text-gray-900 text-sm">{r.subject}</h3>
                </div>
                <p className="text-xs text-gray-400">{r.store_name} · {r.type} · {new Date(r.created_at).toLocaleDateString('he-IL')}</p>
              </div>
              <StatusBadge status={r.status} />
            </div>
          </div>
        ))}
      </div>

      {/* View Request Modal */}
      {viewReq && (
        <Modal open onClose={() => setViewReq(null)} title={viewReq.subject}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">סניף:</span> <span className="text-gray-800">{viewReq.store_name}</span></div>
              <div><span className="text-gray-400">סוג:</span> <span className="text-gray-800">{viewReq.type}</span></div>
              <div><span className="text-gray-400">דחיפות:</span> <span className="text-gray-800">{viewReq.urgency}</span></div>
              <div><span className="text-gray-400">סטטוס:</span> <StatusBadge status={viewReq.status} /></div>
            </div>
            <div>
              <p className="text-sm text-gray-400 mb-1">פרטים:</p>
              <p className="text-sm text-gray-800 bg-gray-50 rounded-lg p-3">{viewReq.details}</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => toggleStatus(viewReq)}
                className={`flex-1 rounded-lg py-2.5 text-sm font-medium text-white transition-colors ${viewReq.status === 'pending' ? 'bg-green-600 hover:bg-green-700' : 'bg-[#1A3A8F] hover:bg-[#162f73]'}`}>
                {viewReq.status === 'pending' ? 'סמן כטופלה' : 'החזר לפתוחות'}
              </button>
              <button onClick={() => setViewReq(null)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                סגור
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="בקשה חדשה">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">נושא *</label>
            <input type="text" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          </div>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">סוג</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">דחיפות</label>
              <select value={form.urgency} onChange={e => setForm(f => ({ ...f, urgency: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {URGENCIES.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">פרטים *</label>
            <textarea rows={4} value={form.details} onChange={e => setForm(f => ({ ...f, details: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F] resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {saving ? 'שומר...' : 'שלח בקשה'}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
