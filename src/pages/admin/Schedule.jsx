import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { ChevronRight, ChevronLeft, Wand2, Save, Plus, Pencil, Trash2, Clock, Calendar } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns'
import { he } from 'date-fns/locale'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת']
const DAY_FULL = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

const SHIFT_COLORS = ['#1A3A8F', '#E02020', '#059669', '#D97706', '#7C3AED', '#0891B2', '#BE185D']

function getWeekStart(date) {
  return startOfWeek(date, { weekStartsOn: 0 })
}

// ─── Shift Category Manager ───────────────────────────────────────────────────
function ShiftCategoryManager({ storeName, onClose }) {
  const [categories, setCategories] = useState([])
  const [settings, setSettings] = useState(null)
  const [form, setForm] = useState({ label: '', start_time: '', end_time: '', applies_to_days: [0,1,2,3,4] })
  const [editingCat, setEditingCat] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [storeName])

  async function load() {
    const { data } = await supabase.from('store_settings').select('*').eq('store_name', storeName).single()
    setSettings(data)
    setCategories(data?.shift_categories || [])
  }

  async function saveCategories(newCats) {
    setSaving(true)
    if (settings) {
      await supabase.from('store_settings').update({ shift_categories: newCats }).eq('store_name', storeName)
    } else {
      await supabase.from('store_settings').insert({ store_name: storeName, shift_categories: newCats })
    }
    setSaving(false)
    setCategories(newCats)
  }

  function handleSave() {
    if (!form.label || !form.start_time || !form.end_time) return
    let newCats
    if (editingCat) {
      newCats = categories.map(c => c.id === editingCat.id ? { ...editingCat, ...form } : c)
      setEditingCat(null)
    } else {
      const newCat = { ...form, id: Date.now().toString() }
      newCats = [...categories, newCat]
    }
    setForm({ label: '', start_time: '', end_time: '', applies_to_days: [0,1,2,3,4] })
    saveCategories(newCats)
  }

  function handleDelete(id) {
    saveCategories(categories.filter(c => c.id !== id))
  }

  function toggleDay(day) {
    const days = form.applies_to_days.includes(day)
      ? form.applies_to_days.filter(d => d !== day)
      : [...form.applies_to_days, day]
    setForm(f => ({ ...f, applies_to_days: days }))
  }

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-medium text-gray-700">{editingCat ? 'עריכת קטגוריה' : 'הוספת קטגוריה'}</h3>
        <div className="grid grid-cols-3 gap-2">
          <input type="text" placeholder="שם משמרת" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          <input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
          <input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-2">ימים רלוונטיים:</p>
          <div className="flex gap-1">
            {DAY_NAMES.map((d, i) => (
              <button key={i} onClick={() => toggleDay(i)}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${form.applies_to_days.includes(i) ? 'bg-[#1A3A8F] text-white' : 'bg-gray-200 text-gray-600'}`}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={saving}
            className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
            {editingCat ? 'עדכן' : 'הוסף'}
          </button>
          {editingCat && (
            <button onClick={() => { setEditingCat(null); setForm({ label: '', start_time: '', end_time: '', applies_to_days: [0,1,2,3,4] }) }}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
              ביטול
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {categories.map((cat, idx) => (
          <div key={cat.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-lg px-3 py-2.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: SHIFT_COLORS[idx % SHIFT_COLORS.length] }} />
            <div className="flex-1">
              <span className="text-sm font-medium text-gray-800">{cat.label}</span>
              <span className="text-xs text-gray-400 mr-2">{cat.start_time}–{cat.end_time}</span>
            </div>
            <button onClick={() => { setEditingCat(cat); setForm({ label: cat.label, start_time: cat.start_time, end_time: cat.end_time, applies_to_days: cat.applies_to_days || [] }) }}
              className="p-1 text-gray-400 hover:text-[#1A3A8F]"><Pencil size={13} /></button>
            <button onClick={() => setDeletingId(cat.id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>
          </div>
        ))}
      </div>

      <ConfirmModal open={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={() => { handleDelete(deletingId); setDeletingId(null) }}
        message="האם למחוק קטגוריה זו?" confirmLabel="מחק" danger />
    </div>
  )
}

// ─── Store Hours Manager ───────────────────────────────────────────────────────
function StoreHoursManager({ storeName }) {
  const [settings, setSettings] = useState(null)
  const [openDays, setOpenDays] = useState({ 0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: false })
  const [dayHours, setDayHours] = useState({})
  const [deadline, setDeadline] = useState({ day: 4, time: '18:00' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => { load() }, [storeName])

  async function load() {
    const { data } = await supabase.from('store_settings').select('*').eq('store_name', storeName).single()
    if (data) {
      setSettings(data)
      if (data.open_days) setOpenDays(data.open_days)
      if (data.day_hours) setDayHours(data.day_hours)
      if (data.availability_deadline) setDeadline(data.availability_deadline)
    }
  }

  async function save() {
    setSaving(true)
    if (settings) {
      await supabase.from('store_settings').update({ open_days: openDays, day_hours: dayHours, availability_deadline: deadline }).eq('store_name', storeName)
    } else {
      await supabase.from('store_settings').insert({ store_name: storeName, open_days: openDays, day_hours: dayHours, availability_deadline: deadline })
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    load()
  }

  return (
    <div className="space-y-3">
      {[0,1,2,3,4,5,6].map(day => (
        <div key={day} className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700 w-16 flex-shrink-0">{DAY_FULL[day]}</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={!!openDays[day]}
              onChange={e => setOpenDays(d => ({ ...d, [day]: e.target.checked }))}
              className="w-4 h-4 accent-[#1A3A8F]" />
            <span className="text-sm text-gray-600">{openDays[day] ? 'פתוח' : 'סגור'}</span>
          </label>
          {openDays[day] && (
            <div className="flex items-center gap-2 flex-1">
              <input type="text" placeholder="09:00" value={dayHours[day]?.open || ''}
                onChange={e => setDayHours(h => ({ ...h, [day]: { ...h[day], open: e.target.value } }))}
                className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-20 text-center focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
              <span className="text-gray-400 text-sm">—</span>
              <input type="text" placeholder="21:00" value={dayHours[day]?.close || ''}
                onChange={e => setDayHours(h => ({ ...h, [day]: { ...h[day], close: e.target.value } }))}
                className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-20 text-center focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
            </div>
          )}
        </div>
      ))}

      <div className="border-t border-gray-100 pt-3 mt-3">
        <p className="text-sm font-medium text-gray-700 mb-2">מועד אחרון להגשת זמינות לשבוע הבא</p>
        <div className="flex items-center gap-2">
          <select value={deadline.day} onChange={e => setDeadline(d => ({ ...d, day: parseInt(e.target.value) }))}
            className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-[#1A3A8F]">
            {DAY_FULL.map((label, i) => <option key={i} value={i}>{label}</option>)}
          </select>
          <input type="time" value={deadline.time} onChange={e => setDeadline(d => ({ ...d, time: e.target.value }))}
            className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="mt-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
        {saved ? '✓ נשמר' : saving ? 'שומר...' : 'שמור שעות'}
      </button>
    </div>
  )
}

// ─── Availability View ────────────────────────────────────────────────────────
function AvailabilityView({ storeName, weekStart }) {
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [storeName, weekStart])

  async function load() {
    const ws = format(weekStart, 'yyyy-MM-dd')
    const { data } = await supabase.from('shift_availability').select('*, profiles(full_name)')
      .eq('store_name', storeName).eq('week_start', ws)
    setSubmissions(data || [])
    setLoading(false)
  }

  const AVAIL_LABELS = { available: 'זמין', morning: 'בוקר בלבד', evening: 'ערב בלבד', unavailable: 'לא זמין' }
  const AVAIL_COLORS = { available: 'text-green-700 bg-green-50', morning: 'text-blue-700 bg-blue-50', evening: 'text-purple-700 bg-purple-50', unavailable: 'text-red-700 bg-red-50' }

  if (loading) return <div className="text-gray-400 text-sm">טוען...</div>
  if (submissions.length === 0) return <div className="text-gray-400 text-sm">לא הוגשו זמינויות לשבוע זה</div>

  return (
    <div className="space-y-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-right py-2 px-3 text-xs text-gray-500 font-medium">עובד</th>
            {DAY_NAMES.map((d, i) => (
              <th key={i} className="text-center py-2 px-2 text-xs text-gray-500 font-medium">
                {d}<br />
                <span className="font-normal">{format(addDays(weekStart, i), 'd/M')}</span>
              </th>
            ))}
            <th className="text-right py-2 px-3 text-xs text-gray-500 font-medium">הערות</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map(sub => (
            <tr key={sub.id} className="border-b border-gray-50">
              <td className="py-2 px-3 font-medium text-gray-800">{sub.profiles?.full_name}</td>
              {[0,1,2,3,4,5,6].map(d => {
                const val = sub.availability?.[d]
                return (
                  <td key={d} className="py-2 px-2 text-center">
                    {val ? (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${AVAIL_COLORS[val] || ''}`}>
                        {AVAIL_LABELS[val] || val}
                      </span>
                    ) : <span className="text-gray-200">—</span>}
                  </td>
                )
              })}
              <td className="py-2 px-3 text-xs text-gray-400">{sub.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Main Schedule Component ──────────────────────────────────────────────────
export default function Schedule({ storeName: propStoreName = null, readOnly = false }) {
  const { profile } = useAuth()
  const isAdmin = !propStoreName && profile?.role === 'admin'
  const [selectedBranch, setSelectedBranch] = useState(propStoreName || profile?.store_name || BRANCHES[0])
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()))
  const [employees, setEmployees] = useState([])
  const [shifts, setShifts] = useState([])
  const [categories, setCategories] = useState([])
  const [openDays, setOpenDays] = useState({ 0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: false })
  const [pendingChanges, setPendingChanges] = useState({}) // key: `${empId}-${day}` → category
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const [showHours, setShowHours] = useState(false)
  const [showAvailability, setShowAvailability] = useState(false)
  const [tooltip, setTooltip] = useState(null)
  const [pendingAvailCounts, setPendingAvailCounts] = useState({})

  const effectiveBranch = isAdmin ? selectedBranch : (propStoreName || profile?.store_name)

  useEffect(() => {
    if (effectiveBranch) { loadAll() }
  }, [effectiveBranch, weekStart])

  useEffect(() => {
    if (isAdmin) loadPendingAvailability()
  }, [isAdmin])

  async function loadPendingAvailability() {
    const nextWeek = format(addWeeks(getWeekStart(new Date()), 1), 'yyyy-MM-dd')
    const [empRes, availRes] = await Promise.all([
      supabase.from('profiles').select('id, store_name').eq('role', 'employee'),
      supabase.from('shift_availability').select('employee_id').eq('week_start', nextWeek),
    ])
    const submitted = new Set((availRes.data || []).map(a => a.employee_id))
    const counts = {}
    for (const emp of empRes.data || []) {
      if (!submitted.has(emp.id)) counts[emp.store_name] = (counts[emp.store_name] || 0) + 1
    }
    setPendingAvailCounts(counts)
  }

  async function loadAll() {
    const ws = format(weekStart, 'yyyy-MM-dd')
    const [empRes, shiftRes, settingsRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name').eq('store_name', effectiveBranch).eq('role', 'employee'),
      supabase.from('shifts').select('*').eq('store_name', effectiveBranch).eq('week_start', ws),
      supabase.from('store_settings').select('*').eq('store_name', effectiveBranch).single(),
    ])
    setEmployees(empRes.data || [])
    setShifts(shiftRes.data || [])
    setPendingChanges({})
    if (settingsRes.data) {
      setCategories(settingsRes.data.shift_categories || [])
      if (settingsRes.data.open_days) setOpenDays(settingsRes.data.open_days)
    }
  }

  function getShift(empId, day) {
    const key = `${empId}-${day}`
    if (key in pendingChanges) return pendingChanges[key]
    return shifts.find(s => s.employee_id === empId && s.day_of_week === day)?.shift_type || null
  }

  function cycleShift(empId, day) {
    if (readOnly || !openDays[day]) return
    const current = getShift(empId, day)
    const catIds = categories.map(c => c.id)
    const options = [...catIds, 'off', null]
    const currentIdx = options.indexOf(current)
    const next = options[(currentIdx + 1) % options.length]
    setPendingChanges(pc => ({ ...pc, [`${empId}-${day}`]: next }))
  }

  async function saveWeek() {
    setSaving(true)
    const ws = format(weekStart, 'yyyy-MM-dd')
    const upserts = []

    for (const [key, val] of Object.entries(pendingChanges)) {
      const [empId, dayStr] = key.split('-')
      const day = parseInt(dayStr)
      const cat = val ? categories.find(c => c.id === val) : null

      // Delete existing
      await supabase.from('shifts').delete().eq('employee_id', empId).eq('store_name', effectiveBranch).eq('week_start', ws).eq('day_of_week', day)

      if (val && val !== 'off') {
        await supabase.from('shifts').insert({
          employee_id: empId,
          store_name: effectiveBranch,
          week_start: ws,
          day_of_week: day,
          shift_type: val,
          start_time: cat?.start_time,
          end_time: cat?.end_time,
          set_by: profile?.id,
          set_by_name: profile?.full_name,
          set_at: new Date().toISOString(),
        })
      }
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    loadAll()
  }

  async function aiAutoFill() {
    setAiLoading(true)
    try {
      const ws = format(weekStart, 'yyyy-MM-dd')
      const { data: availability } = await supabase.from('shift_availability').select('*, profiles(full_name)')
        .eq('store_name', effectiveBranch).eq('week_start', ws)

      const { data, error } = await supabase.functions.invoke('auto-schedule', {
        body: {
          employees: employees.map(e => ({ id: e.id, name: e.full_name })),
          categories,
          openDays,
          availability: availability || [],
          weekStart: ws,
          storeName: effectiveBranch,
        }
      })

      if (!error && data?.assignments) {
        const changes = {}
        for (const a of data.assignments) {
          changes[`${a.employee_id}-${a.day}`] = a.category_id
        }
        setPendingChanges(changes)
      }
    } catch {}
    setAiLoading(false)
  }

  const weekDates = [0,1,2,3,4,5,6].map(d => addDays(weekStart, d))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לוח שבועי</h1>
          {readOnly && <p className="text-xs text-orange-600 mt-0.5">מצב צפייה בלבד — אין אפשרות לשנות סידור</p>}
          {isAdmin && (
            <div className="flex gap-1.5 flex-wrap mt-2">
              {BRANCHES.map(b => (
                <button key={b} onClick={() => setSelectedBranch(b)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedBranch === b ? 'bg-[#1A3A8F] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}>
                  {b.replace('פלדמן ', '')}
                  {pendingAvailCounts[b] > 0 && (
                    <span className={`rounded-full w-5 h-5 flex items-center justify-center text-[10px] ${
                      selectedBranch === b ? 'bg-white/20' : 'bg-orange-200 text-orange-800'
                    }`} title="עובדים שלא הגישו זמינות לשבוע הבא">
                      {pendingAvailCounts[b]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowAvailability(true)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
            <Calendar size={15} className="inline ml-1" />זמינויות
          </button>
          {!readOnly && (
            <>
              <button onClick={() => setShowHours(true)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                <Clock size={15} className="inline ml-1" />שעות סניף
              </button>
              <button onClick={() => setShowCategories(true)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                <Plus size={15} className="inline ml-1" />קטגוריות
              </button>
              <button onClick={aiAutoFill} disabled={aiLoading}
                className="flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors disabled:opacity-50">
                <Wand2 size={15} />
                {aiLoading ? 'ממלא...' : 'סדר לי את השבוע'}
              </button>
              <button onClick={saveWeek} disabled={saving || Object.keys(pendingChanges).length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-[#1A3A8F] text-white rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
                <Save size={15} />
                {saved ? '✓ נשמר' : saving ? 'שומר...' : 'שמור'}
                {Object.keys(pendingChanges).length > 0 && !saving && !saved && (
                  <span className="bg-white/20 rounded-full w-5 h-5 flex items-center justify-center text-xs">
                    {Object.keys(pendingChanges).length}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Week navigation */}
      <div className="flex items-center gap-3">
        <button onClick={() => setWeekStart(w => subWeeks(w, 1))} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronRight size={18} />
        </button>
        <span className="text-sm font-medium text-gray-700">
          {format(weekStart, 'd MMM', { locale: he })} – {format(addDays(weekStart, 6), 'd MMM yyyy', { locale: he })}
        </span>
        <button onClick={() => setWeekStart(w => addWeeks(w, 1))} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft size={18} />
        </button>
        <button onClick={() => setWeekStart(getWeekStart(new Date()))} className="text-xs text-[#1A3A8F] hover:underline">
          השבוע
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat, idx) => (
          <div key={cat.id} className="flex items-center gap-1.5 text-xs text-gray-600">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: SHIFT_COLORS[idx % SHIFT_COLORS.length] }} />
            {cat.label} ({cat.start_time}–{cat.end_time})
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <div className="w-3 h-3 rounded-sm bg-gray-300" />יום חופש
        </div>
      </div>

      {/* Grid */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 w-32">עובד</th>
              {[0,1,2,3,4,5,6].map(d => (
                <th key={d} className={`text-center text-xs font-medium px-3 py-3 min-w-[90px] ${!openDays[d] ? 'text-gray-300' : 'text-gray-500'}`}>
                  <div>{DAY_NAMES[d]}</div>
                  <div className="font-normal text-gray-400">{format(weekDates[d], 'd/M')}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {employees.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-8 text-gray-400 text-sm">אין עובדים לסניף זה</td></tr>
            ) : employees.map(emp => (
              <tr key={emp.id} className="hover:bg-gray-50/30">
                <td className="px-4 py-2 text-sm font-medium text-gray-800">{emp.full_name}</td>
                {[0,1,2,3,4,5,6].map(d => {
                  const shift = getShift(emp.id, d)
                  const catIdx = categories.findIndex(c => c.id === shift)
                  const cat = catIdx >= 0 ? categories[catIdx] : null
                  const closed = !openDays[d]
                  const existingShift = shifts.find(s => s.employee_id === emp.id && s.day_of_week === d)

                  return (
                    <td key={d} className={`px-2 py-2 text-center ${closed ? 'bg-gray-50' : ''}`}>
                      <button
                        onClick={() => cycleShift(emp.id, d)}
                        onMouseEnter={e => existingShift && setTooltip({ x: e.clientX, y: e.clientY, shift: existingShift })}
                        onMouseLeave={() => setTooltip(null)}
                        disabled={closed || readOnly}
                        className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all ${
                          closed
                            ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                            : shift === 'off'
                            ? 'bg-gray-200 text-gray-500 hover:bg-gray-300'
                            : cat
                            ? 'text-white hover:opacity-80'
                            : 'bg-gray-100 text-gray-400 hover:bg-gray-200 border-2 border-dashed border-gray-300'
                        }`}
                        style={cat ? { backgroundColor: SHIFT_COLORS[catIdx % SHIFT_COLORS.length] } : {}}
                      >
                        {closed ? 'סגור' : shift === 'off' ? 'חופש' : cat ? cat.label : '—'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div className="fixed z-50 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 pointer-events-none"
          style={{ top: tooltip.y - 60, left: tooltip.x - 80 }}>
          נקבע ע"י {tooltip.shift.set_by_name}<br />
          {tooltip.shift.set_at && new Date(tooltip.shift.set_at).toLocaleString('he-IL')}
        </div>
      )}

      {/* Modals */}
      <Modal open={showCategories} onClose={() => { setShowCategories(false); loadAll() }} title={`קטגוריות משמרת — ${effectiveBranch}`} width="max-w-lg">
        <ShiftCategoryManager storeName={effectiveBranch} onClose={() => setShowCategories(false)} />
      </Modal>

      <Modal open={showHours} onClose={() => setShowHours(false)} title={`שעות סניף — ${effectiveBranch}`} width="max-w-md">
        <StoreHoursManager storeName={effectiveBranch} />
      </Modal>

      <Modal open={showAvailability} onClose={() => setShowAvailability(false)} title="זמינויות עובדים לשבוע זה" width="max-w-4xl">
        <AvailabilityView storeName={effectiveBranch} weekStart={weekStart} />
      </Modal>
    </div>
  )
}
