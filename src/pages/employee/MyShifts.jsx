import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns'
import { he } from 'date-fns/locale'

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת']

function getWeekStart(date) {
  return startOfWeek(date, { weekStartsOn: 0 })
}

export default function EmployeeMyShifts() {
  const { profile } = useAuth()
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()))
  const [shifts, setShifts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const ws = format(weekStart, 'yyyy-MM-dd')
    const [shiftsRes, settingsRes] = await Promise.all([
      supabase.from('shifts').select('*').eq('employee_id', profile.id).eq('week_start', ws),
      supabase.from('store_settings').select('shift_categories').eq('store_name', profile.store_name).single(),
    ])
    setShifts(shiftsRes.data || [])
    setCategories(settingsRes.data?.shift_categories || [])
    setLoading(false)
  }

  useEffect(() => { if (profile?.id) load() }, [profile?.id, weekStart])

  function shiftFor(day) {
    const s = shifts.find(s => s.day_of_week === day)
    if (!s) return null
    if (s.shift_type === 'off') return { label: 'חופש', off: true }
    const cat = categories.find(c => c.id === s.shift_type)
    return { label: cat?.label || s.shift_type, start: s.start_time, end: s.end_time }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">המשמרות שלי</h1>
        <p className="text-gray-500 text-sm mt-1">{profile?.store_name}</p>
      </div>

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

      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">טוען...</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {[0, 1, 2, 3, 4, 5, 6].map(d => {
              const shift = shiftFor(d)
              return (
                <div key={d} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <span className="text-sm font-medium text-gray-800">{DAY_NAMES[d]}</span>
                    <span className="text-xs text-gray-400 mr-2">{format(addDays(weekStart, d), 'd/M')}</span>
                  </div>
                  {shift ? (
                    <span className={`text-sm font-medium ${shift.off ? 'text-gray-400' : 'text-[#1A3A8F]'}`}>
                      {shift.label}{shift.start && ` · ${shift.start}–${shift.end}`}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-300">לא משובץ</span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
