import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_PREFS = {
  request_resolved: true,
  remind_before_shift: true,
  availability_deadline_reminder: true,
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-1">
      <span className="text-sm text-gray-700">{label}</span>
      <span className={`relative inline-block w-10 h-5 rounded-full transition-colors ${checked ? 'bg-[#1A3A8F]' : 'bg-gray-200'}`}>
        <input type="checkbox" checked={checked} onChange={onChange} className="opacity-0 absolute w-0 h-0" />
        <span className={`absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? '-translate-x-5' : ''}`} />
      </span>
    </label>
  )
}

export default function PersonalSettings() {
  const { profile, refreshProfile } = useAuth()
  const [form, setForm] = useState(() => ({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
  }))
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULT_PREFS, ...(profile?.notification_prefs || {}) }))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    setSaving(true)
    await supabase.from('profiles').update({
      full_name: form.full_name,
      phone: form.phone,
      address: form.address,
      notification_prefs: prefs,
    }).eq('id', profile.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    refreshProfile()
  }

  function toggle(key) {
    setPrefs(p => ({ ...p, [key]: !p[key] }))
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">הגדרות אישיות</h1>
        <p className="text-gray-500 text-sm mt-1">{profile?.email}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
        <h2 className="font-bold text-gray-800">פרטים אישיים</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם מלא</label>
          <input type="text" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">טלפון</label>
          <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">כתובת</label>
          <input type="text" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-3">
        <h2 className="font-bold text-gray-800 mb-1">התראות</h2>
        <ToggleRow label="עדכון כשבקשה שהגשתי מטופלת" checked={prefs.request_resolved} onChange={() => toggle('request_resolved')} />
        {profile?.role === 'employee' && (
          <>
            <ToggleRow label="תזכורת לפני משמרת" checked={prefs.remind_before_shift} onChange={() => toggle('remind_before_shift')} />
            <ToggleRow label="תזכורת לפני מועד הגשת זמינות" checked={prefs.availability_deadline_reminder} onChange={() => toggle('availability_deadline_reminder')} />
          </>
        )}
      </div>

      <button onClick={handleSave} disabled={saving}
        className="bg-[#1A3A8F] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
        {saved ? '✓ נשמר' : saving ? 'שומר...' : 'שמור שינויים'}
      </button>
    </div>
  )
}
