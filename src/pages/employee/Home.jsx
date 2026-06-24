import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/ui/Modal'
import { Plus, Calendar, AlertCircle } from 'lucide-react'
import { format, startOfWeek, addDays, addWeeks } from 'date-fns'

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת']
const TYPES = ['תחזוקה', 'ציוד', 'כוח אדם', 'שיווק', 'אחר']
const URGENCIES = ['נמוכה', 'בינונית', 'גבוהה']
const EMPTY_FORM = { subject: '', type: TYPES[0], urgency: 'בינונית', details: '' }

export default function EmployeeHome() {
  const { profile } = useAuth()
  const [shifts, setShifts] = useState([])
  const [categories, setCategories] = useState([])
  const [nextWeekSubmitted, setNextWeekSubmitted] = useState(true)
  const [deadline, setDeadline] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showRequest, setShowRequest] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(false)

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 0 })
  const nextWeekStart = addWeeks(weekStart, 1)

  async function load() {
    const ws = format(weekStart, 'yyyy-MM-dd')
    const nws = format(nextWeekStart, 'yyyy-MM-dd')
    const [shiftsRes, settingsRes, availRes] = await Promise.all([
      supabase.from('shifts').select('*').eq('employee_id', profile.id).eq('week_start', ws),
      supabase.from('store_settings').select('*').eq('store_name', profile.store_name).single(),
      supabase.from('shift_availability').select('id').eq('employee_id', profile.id).eq('week_start', nws).maybeSingle(),
    ])
    setShifts(shiftsRes.data || [])
    setCategories(settingsRes.data?.shift_categories || [])
    setDeadline(settingsRes.data?.availability_deadline || null)
    setNextWeekSubmitted(!!availRes.data)
    setLoading(false)
  }

  useEffect(() => { if (profile?.id) load() }, [profile?.id])

  async function handleSendRequest() {
    if (!form.subject || !form.details) return
    setSaving(true)
    await supabase.from('requests').insert({
      ...form, store_name: profile.store_name, status: 'pending', created_by: profile.id,
    })
    setSaving(false)
    setShowRequest(false)
    setForm(EMPTY_FORM)
    setSent(true)
    setTimeout(() => setSent(false), 3000)
  }

  function shiftFor(day) {
    const s = shifts.find(s => s.day_of_week === day)
    if (!s) return null
    if (s.shift_type === 'off') return { label: 'חופש', off: true }
    const cat = categories.find(c => c.id === s.shift_type)
    return cat ? { label: cat.label, start: cat.start_time, end: cat.end_time } : { label: s.shift_type }
  }

  if (loading) return <div className="text-gray-400 text-sm">טוען...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">שלום, {profile?.full_name?.split(' ')[0]}</h1>
        <p className="text-gray-500 text-sm mt-1">{profile?.store_name}</p>
      </div>

      {!nextWeekSubmitted && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center gap-3 flex-wrap">
          <AlertCircle size={18} className="text-orange-500 flex-shrink-0" />
          <p className="text-sm text-orange-800 flex-1">
            עדיין לא הגשת זמינות לשבוע הבא
            {deadline && ` (מועד אחרון: יום ${DAY_NAMES[deadline.day]} בשעה ${deadline.time})`}.
          </p>
          <Link to="/employee/availability" className="text-sm font-medium text-orange-700 hover:underline whitespace-nowrap">
            הגש עכשיו →
          </Link>
        </div>
      )}

      {sent && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">הבקשה נשלחה בהצלחה</div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Calendar size={16} />המשמרות שלי — השבוע</h2>
        <div className="grid grid-cols-7 gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map(d => {
            const shift = shiftFor(d)
            const isToday = d === new Date().getDay()
            return (
              <div key={d} className={`rounded-lg p-3 text-center border ${isToday ? 'border-[#1A3A8F]' : 'border-gray-100'}`}>
                <div className="text-xs text-gray-400 mb-1">{DAY_NAMES[d]}</div>
                <div className="text-xs text-gray-400 mb-2">{format(addDays(weekStart, d), 'd/M')}</div>
                {shift ? (
                  <div className={`text-xs font-medium ${shift.off ? 'text-gray-400' : 'text-[#1A3A8F]'}`}>
                    {shift.label}
                    {shift.start && <div className="text-[10px] text-gray-400 mt-0.5">{shift.start}–{shift.end}</div>}
                  </div>
                ) : (
                  <div className="text-xs text-gray-300">—</div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <h2 className="font-bold text-gray-800">פנייה למנהל הסניף</h2>
          <button onClick={() => setShowRequest(true)}
            className="flex items-center gap-2 bg-[#1A3A8F] text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
            <Plus size={15} />בקשה חדשה
          </button>
        </div>
        <p className="text-sm text-gray-400">יש תקלה, בעיה או בקשה? שלח הודעה למנהל הסניף.</p>
      </div>

      <Modal open={showRequest} onClose={() => setShowRequest(false)} title="בקשה חדשה">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">נושא *</label>
            <input type="text" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          </div>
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
            <button onClick={handleSendRequest} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {saving ? 'שולח...' : 'שלח בקשה'}
            </button>
            <button onClick={() => setShowRequest(false)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
