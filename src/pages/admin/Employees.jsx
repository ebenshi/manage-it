import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { RoleBadge } from '../../components/ui/Badge'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const ROLES = [
  { value: 'employee', label: 'עובד' },
  { value: 'manager', label: 'מנהל סניף' },
  { value: 'admin', label: 'מנהל ראשי' },
]

const EMPTY_FORM = { full_name: '', email: '', phone: '', address: '', role: 'employee', store_name: BRANCHES[0] }

export default function Employees() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterBranch, setFilterBranch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editingEmp, setEditingEmp] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('profiles').select('*').order('full_name')
    setEmployees(data || [])
    setLoading(false)
  }

  function openAdd() { setForm(EMPTY_FORM); setFormError(''); setShowAdd(true) }
  function openEdit(emp) { setForm({ ...emp }); setFormError(''); setEditingEmp(emp) }

  async function handleSave() {
    setFormError('')
    if (!form.full_name || !form.email) { setFormError('שם ואימייל הם שדות חובה'); return }
    setSaving(true)

    if (editingEmp) {
      const { error } = await supabase.from('profiles').update({
        full_name: form.full_name, phone: form.phone, address: form.address,
        role: form.role, store_name: form.store_name,
      }).eq('id', editingEmp.id)
      if (error) { setFormError('שגיאה בשמירה'); setSaving(false); return }
      setEditingEmp(null)
    } else {
      // Invite new user via edge function
      const { data, error } = await supabase.functions.invoke('invite-user', {
        body: { email: form.email, full_name: form.full_name, phone: form.phone, address: form.address, role: form.role, store_name: form.store_name }
      })
      if (error || data?.error) { setFormError('שגיאה בשליחת ההזמנה'); setSaving(false); return }
      setShowAdd(false)
    }
    setSaving(false)
    load()
  }

  async function handleDelete(id) {
    await supabase.functions.invoke('delete-user', { body: { id } })
    load()
  }

  const filtered = employees.filter(e => {
    const matchSearch = !search || e.full_name?.includes(search) || e.email?.includes(search)
    const matchBranch = !filterBranch || e.store_name === filterBranch
    return matchSearch && matchBranch
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ניהול עובדים</h1>
          <p className="text-gray-500 text-sm mt-1">{employees.length} משתמשים במערכת</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
          <Plus size={16} />
          הוסף עובד
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="חיפוש לפי שם או אימייל..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-lg pr-9 pl-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]"
          />
        </div>
        <select
          value={filterBranch}
          onChange={e => setFilterBranch(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]"
        >
          <option value="">כל הסניפים</option>
          {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">טוען...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">לא נמצאו עובדים</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">שם</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">אימייל</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">תפקיד</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">סניף</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">טלפון</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(emp => (
                <tr key={emp.id} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#1A3A8F]/10 flex items-center justify-center text-[#1A3A8F] font-medium text-sm">
                        {emp.full_name?.[0] || '?'}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{emp.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dir-ltr">{emp.email}</td>
                  <td className="px-4 py-3"><RoleBadge role={emp.role} /></td>
                  <td className="px-4 py-3 text-sm text-gray-600">{emp.store_name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dir-ltr">{emp.phone}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => openEdit(emp)} className="p-1.5 text-gray-400 hover:text-[#1A3A8F] transition-colors">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeletingId(emp.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={showAdd || !!editingEmp}
        onClose={() => { setShowAdd(false); setEditingEmp(null) }}
        title={editingEmp ? 'עריכת עובד' : 'הוספת עובד חדש'}
      >
        {formError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">{formError}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">שם מלא *</label>
            <input type="text" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          </div>
          {!editingEmp && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">אימייל *</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
            </div>
          )}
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תפקיד</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סניף</label>
              <select value={form.store_name} onChange={e => setForm(f => ({ ...f, store_name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>
          {!editingEmp && (
            <p className="text-xs text-gray-400">לאחר השמירה יישלח לעובד אימייל עם קישור להגדרת סיסמה.</p>
          )}
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {saving ? 'שומר...' : editingEmp ? 'שמור שינויים' : 'הוסף ושלח הזמנה'}
            </button>
            <button onClick={() => { setShowAdd(false); setEditingEmp(null) }}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={() => handleDelete(deletingId)}
        message="האם למחוק עובד זה? פעולה זו אינה הפיכה."
        confirmLabel="מחק"
        danger
      />
    </div>
  )
}
