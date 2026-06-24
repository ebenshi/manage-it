import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { format, startOfWeek, addDays, addWeeks } from 'date-fns'
import { he } from 'date-fns/locale'
import { Lock } from 'lucide-react'

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת']
const OPTIONS = [
  { value: 'available', label: 'זמין' },
  { value: 'morning', label: 'בוקר בלבד' },
  { value: 'evening', label: 'ערב בלבד' },
  { value: 'unavailable', label: 'לא זמין' },
]

export default function SubmitAvailability() {
  const { profile } = useAuth()
  const [availability, setAvailability] = useState({})
  const [notes, setNotes] = useState('')
  const [deadline, setDeadline] = useState(null)
  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const today = new Date()
  const currentWeekStart = startOfWeek(today, { weekStartsOn: 0 })
  const nextWeekStart = addWeeks(currentWeekStart, 1)

  async function load() {
    const nws = format(nextWeekStart, 'yyyy-MM-dd')
    const [settingsRes, availRes] = await Promise.all([
      supabase.from('store_settings').select('availability_deadline').eq('store_name', profile.store_name).single(),
      supabase.from('shift_availability').select('*').eq('employee_id', profile.id).eq('week_start', nws).maybeSingle(),
    ])
    setDeadline(settingsRes.data?.availability_deadline || null)
    if (availRes.data) {
      setExisting(availRes.data)
      setAvailability(availRes.data.availability || {})
      setNotes(availRes.data.notes || '')
    }
    setLoading(false)
  }

  useEffect(() => { if (profile?.id) load() }, [profile?.id])

  const deadlineDate = deadline
    ? new Date(`${format(addDays(currentWeekStart, deadline.day), 'yyyy-MM-dd')}T${deadline.time}:00`)
    : null
  const isLocked = deadlineDate ? today > deadlineDate : false

  function setDay(day, value) {
    setAvailability(a => ({ ...a, [day]: value }))
  }

  async function handleSubmit() {
    setSaving(true)
    const nws = format(nextWeekStart, 'yyyy-MM-dd')
    await supabase.from('shift_availability').upsert({
      employee_id: profile.id,
      store_name: profile.store_name,
      week_start: nws,
      availability,
      notes,
    }, { onConflict: 'employee_id,week_start' })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
    load()
  }

  if (loading) return <div className="text-gray-400 text-sm">טוען...</div>

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">הגשת זמינות</h1>
        <p className="text-gray-500 text-sm mt-1">
          לשבוע {format(nextWeekStart, 'd MMM', { locale: he })} – {format(addDays(nextWeekStart, 6), 'd MMM yyyy', { locale: he })}
        </p>
      </div>

      {deadline && (
        <div className={`rounded-xl p-4 text-sm flex items-center gap-2 ${isLocked ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
          {isLocked && <Lock size={15} />}
          {isLocked
            ? `המועד האחרון להגשה עבר (יום ${DAY_NAMES[deadline.day]}, ${deadline.time}). לא ניתן לעדכן יותר.`
            : `מועד אחרון להגשה: יום ${DAY_NAMES[deadline.day]} השבוע, בשעה ${deadline.time}.`}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
        {[0, 1, 2, 3, 4, 5, 6].map(d => (
          <div key={d} className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="w-20 flex-shrink-0">
              <div className="text-sm font-medium text-gray-800">{DAY_NAMES[d]}</div>
              <div className="text-xs text-gray-400">{format(addDays(nextWeekStart, d), 'd/M')}</div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  disabled={isLocked}
                  onClick={() => setDay(d, opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    availability[d] === opt.value ? 'bg-[#1A3A8F] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">הערות (אופציונלי)</label>
        <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} disabled={isLocked}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F] resize-none disabled:bg-gray-50" />
      </div>

      <button onClick={handleSubmit} disabled={saving || isLocked}
        className="bg-[#1A3A8F] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
        {saved ? '✓ נשמר' : saving ? 'שומר...' : existing ? 'עדכן זמינות' : 'הגש זמינות'}
      </button>
    </div>
  )
}
