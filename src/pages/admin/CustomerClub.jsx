import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/ui/Badge'
import { Plus, Sparkles, Send, Pencil, Trash2 } from 'lucide-react'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

const QUICK_PROMPTS = [
  { label: 'מבצע קיץ', key: 'summer_sale' },
  { label: 'ברכת חג', key: 'holiday' },
  { label: 'אירוע מיוחד', key: 'event' },
  { label: 'תודה ללקוחות', key: 'thanks' },
  { label: 'מוצר חדש', key: 'new_product' },
  { label: 'מחיר מיוחד', key: 'special_price' },
]

const QUICK_PROMPT_TEXTS = {
  summer_sale: 'אני רוצה לכתוב מסר לקהל לקוחות מועדון על מבצע קיץ.',
  holiday: 'אני רוצה לשלוח ברכת חג לחברי המועדון.',
  event: 'אני רוצה לדווח לחברי המועדון על אירוע מיוחד שיתקיים.',
  thanks: 'אני רוצה להודות לחברי המועדון על נאמנותם.',
  new_product: 'אני רוצה להכריז על מוצר חדש בפני חברי המועדון.',
  special_price: 'אני רוצה להציע מחיר מיוחד בלעדי לחברי המועדון.',
}

function AIChat({ onInsert }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [drafts, setDrafts] = useState([])
  const bottomRef = useRef()

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages, drafts])

  async function sendMessage(text) {
    const userMsg = text || input
    if (!userMsg.trim()) return
    setInput('')

    const newMessages = [...messages, { role: 'user', content: userMsg }]
    setMessages(newMessages)
    setLoading(true)
    setDrafts([])

    try {
      // Build conversation for Claude API (via server proxy / edge function)
      const systemPrompt = `אתה עוזר שיווקי של רשת גלידות פלדמן. תפקידך לעזור ליצור מסרים לקהל לקוחות מועדון בעברית.
שיטת העבודה שלך:
1. שאל שאלות מבהירות לפני שאתה כותב (מה המוצר, עד מתי המבצע, מה ההצעה המדויקת וכד').
2. לאחר 2-3 שאלות, הצע 2-3 גרסאות של מסר קצר ומושך בעברית.
3. כל גרסה מסומנת ב-### גרסה 1 ###, ### גרסה 2 ###, וכד'.
4. המסרים צריכים להיות קצרים, ישירים ומושכים — מתאימים לוואטסאפ/SMS.`

      const payload = {
        system: systemPrompt,
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        max_tokens: 1000,
      }

      const { data, error } = await supabase.functions.invoke('claude-chat', { body: payload })
      if (error) throw error

      const reply = data?.content?.[0]?.text || 'שגיאה בחיבור לAI'
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])

      // Extract drafts if marked
      const draftMatches = [...reply.matchAll(/###\s*גרסה \d+\s*###\n([\s\S]*?)(?=###|$)/g)]
      if (draftMatches.length > 0) {
        setDrafts(draftMatches.map((m, i) => ({ id: i + 1, text: m[1].trim() })))
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'שגיאה בחיבור לשירות AI. נסה שנית.' }])
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col h-96">
      {messages.length === 0 && (
        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-2">התחל מנקודת מוצא:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map(qp => (
              <button key={qp.key} onClick={() => sendMessage(QUICK_PROMPT_TEXTS[qp.key])}
                className="px-3 py-1.5 bg-[#1A3A8F]/10 text-[#1A3A8F] rounded-full text-xs font-medium hover:bg-[#1A3A8F]/20 transition-colors">
                {qp.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-3 mb-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-[#1A3A8F] text-white rounded-tl-sm'
                : 'bg-gray-100 text-gray-800 rounded-tr-sm'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-end">
            <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-2.5">
              <span className="text-gray-400 text-sm">חושב...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {drafts.length > 0 && (
        <div className="mb-3 bg-green-50 rounded-xl p-3 space-y-2">
          <p className="text-xs font-medium text-green-700">בחר גרסה להעברה לטופס:</p>
          {drafts.map(d => (
            <div key={d.id} className="bg-white rounded-lg p-2.5 border border-green-200">
              <p className="text-xs text-gray-700 mb-2 whitespace-pre-wrap">{d.text}</p>
              <button onClick={() => onInsert(d.text)}
                className="text-xs text-[#1A3A8F] font-medium hover:underline">
                העבר לטופס →
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          placeholder="כתוב הודעה לעוזר..."
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]"
        />
        <button onClick={() => sendMessage()} disabled={!input.trim() || loading}
          className="bg-[#1A3A8F] text-white px-3 py-2 rounded-lg hover:bg-[#162f73] transition-colors disabled:opacity-50">
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}

const EMPTY_PROMO = { title: '', description: '', store_name: BRANCHES[0], start_date: '', end_date: '', is_active: true }

export default function CustomerClub() {
  const [tab, setTab] = useState('drafts')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [promotions, setPromotions] = useState([])
  const [showCompose, setShowCompose] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [form, setForm] = useState({ title: '', content: '', status: 'draft', scheduled_date: '' })
  const [saving, setSaving] = useState(false)
  const [showPromotions, setShowPromotions] = useState(false)
  const [promoForm, setPromoForm] = useState(EMPTY_PROMO)
  const [editingPromo, setEditingPromo] = useState(null)
  const [showPromoForm, setShowPromoForm] = useState(false)
  const [deletingPromoId, setDeletingPromoId] = useState(null)
  const [savingPromo, setSavingPromo] = useState(false)

  const tabMap = { drafts: 'draft', scheduled: 'scheduled', sent: 'sent' }

  useEffect(() => { loadMessages() }, [tab])
  useEffect(() => { loadPromotions() }, [])

  async function loadMessages() {
    const { data } = await supabase.from('messages').select('*').eq('status', tabMap[tab]).order('created_at', { ascending: false })
    setMessages(data || [])
    setLoading(false)
  }

  async function loadPromotions() {
    const { data } = await supabase.from('promotions').select('*').order('store_name')
    setPromotions(data || [])
  }

  async function handleSave(status = 'draft') {
    setSaving(true)
    await supabase.from('messages').insert({ ...form, status })
    setSaving(false)
    setShowCompose(false)
    setForm({ title: '', content: '', status: 'draft', scheduled_date: '' })
    loadMessages()
  }

  function openAddPromo() {
    setPromoForm(EMPTY_PROMO)
    setEditingPromo(null)
    setShowPromoForm(true)
  }

  function openEditPromo(p) {
    setPromoForm({
      title: p.title,
      description: p.description || '',
      store_name: p.store_name,
      start_date: p.start_date || '',
      end_date: p.end_date || '',
      is_active: p.is_active,
    })
    setEditingPromo(p)
    setShowPromoForm(true)
  }

  async function handleSavePromo() {
    if (!promoForm.title) return
    setSavingPromo(true)
    const payload = { ...promoForm, start_date: promoForm.start_date || null, end_date: promoForm.end_date || null }
    if (editingPromo) {
      await supabase.from('promotions').update(payload).eq('id', editingPromo.id)
    } else {
      await supabase.from('promotions').insert(payload)
    }
    setSavingPromo(false)
    setShowPromoForm(false)
    loadPromotions()
  }

  async function handleDeletePromo(id) {
    await supabase.from('promotions').delete().eq('id', id)
    loadPromotions()
  }

  async function togglePromoActive(p) {
    await supabase.from('promotions').update({ is_active: !p.is_active }).eq('id', p.id)
    loadPromotions()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">מועדון לקוחות</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowPromotions(true)}
            className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
            מבצעים פעילים
          </button>
          <button onClick={() => setShowCompose(true)}
            className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
            <Plus size={16} />הודעה חדשה
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[['drafts', 'טיוטות'], ['scheduled', 'מתוזמן'], ['sent', 'נשלח']].map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {l}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-gray-400 text-sm text-center py-8">טוען...</div>
        ) : messages.length === 0 ? (
          <div className="text-gray-400 text-sm text-center py-8">אין הודעות</div>
        ) : messages.map(msg => (
          <div key={msg.id} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-medium text-gray-900 text-sm">{msg.title}</h3>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{msg.content}</p>
              </div>
              <StatusBadge status={msg.status} />
            </div>
          </div>
        ))}
      </div>

      {/* Compose Modal */}
      <Modal open={showCompose} onClose={() => setShowCompose(false)} title="הודעה חדשה" width="max-w-2xl">
        <div className="space-y-4">
          <button onClick={() => setShowAI(!showAI)}
            className="flex items-center gap-2 text-sm text-[#1A3A8F] font-medium hover:underline">
            <Sparkles size={16} />
            {showAI ? 'הסתר עוזר AI' : 'עוזר AI לכתיבת הודעות'}
          </button>

          {showAI && (
            <div className="bg-gray-50 rounded-xl p-4">
              <AIChat onInsert={text => { setForm(f => ({ ...f, content: text })); setShowAI(false) }} />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">כותרת</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">תוכן ההודעה</label>
            <textarea rows={5} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F] resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">תאריך שליחה (לתזמון)</label>
            <input type="datetime-local" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => handleSave('draft')} disabled={saving}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-50">
              שמור כטיוטה
            </button>
            {form.scheduled_date && (
              <button onClick={() => handleSave('scheduled')} disabled={saving}
                className="px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors disabled:opacity-50">
                תזמן
              </button>
            )}
            <button onClick={() => handleSave('sent')} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              שלח עכשיו
            </button>
          </div>
        </div>
      </Modal>

      {/* Promotions Modal */}
      <Modal open={showPromotions} onClose={() => setShowPromotions(false)} title="מבצעים — כל הסניפים" width="max-w-2xl">
        <div className="space-y-4">
          <button onClick={openAddPromo}
            className="flex items-center gap-2 bg-[#1A3A8F] text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
            <Plus size={15} />מבצע חדש
          </button>
          {BRANCHES.map(branch => {
            const branchPromos = promotions.filter(p => p.store_name === branch)
            return (
              <div key={branch}>
                <h3 className="font-medium text-gray-800 text-sm mb-2">{branch}</h3>
                {branchPromos.length === 0 ? (
                  <p className="text-xs text-gray-400 mr-3">אין מבצעים</p>
                ) : (
                  <div className="space-y-2">
                    {branchPromos.map(p => (
                      <div key={p.id} className="flex items-center justify-between gap-2 bg-gray-50 rounded-lg px-3 py-2 text-sm">
                        <div className="flex-1 min-w-0">
                          <span className={`font-medium ${p.is_active ? 'text-gray-800' : 'text-gray-400'}`}>{p.title}</span>
                          {p.description && <span className="text-gray-500 mr-2">— {p.description}</span>}
                          <span className="text-xs text-gray-400 mr-2">
                            עד {p.end_date ? new Date(p.end_date).toLocaleDateString('he-IL') : 'ללא הגבלה'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => togglePromoActive(p)}>
                            <StatusBadge status={p.is_active ? 'sent' : 'draft'} />
                          </button>
                          <button onClick={() => openEditPromo(p)} className="p-1 text-gray-400 hover:text-[#1A3A8F] transition-colors"><Pencil size={14} /></button>
                          <button onClick={() => setDeletingPromoId(p.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Modal>

      {/* Add/Edit Promotion Modal */}
      <Modal open={showPromoForm} onClose={() => setShowPromoForm(false)} title={editingPromo ? 'עריכת מבצע' : 'מבצע חדש'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">כותרת *</label>
            <input type="text" value={promoForm.title} onChange={e => setPromoForm(f => ({ ...f, title: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
            <textarea rows={3} value={promoForm.description} onChange={e => setPromoForm(f => ({ ...f, description: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F] resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">סניף</label>
            <select value={promoForm.store_name} onChange={e => setPromoForm(f => ({ ...f, store_name: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
              {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תאריך התחלה</label>
              <input type="date" value={promoForm.start_date} onChange={e => setPromoForm(f => ({ ...f, start_date: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תאריך סיום</label>
              <input type="date" value={promoForm.end_date} onChange={e => setPromoForm(f => ({ ...f, end_date: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={promoForm.is_active} onChange={e => setPromoForm(f => ({ ...f, is_active: e.target.checked }))}
              className="w-4 h-4 accent-[#1A3A8F]" />
            <span className="text-sm text-gray-700">מבצע פעיל</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSavePromo} disabled={savingPromo}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {savingPromo ? 'שומר...' : 'שמור'}
            </button>
            <button onClick={() => setShowPromoForm(false)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal open={!!deletingPromoId} onClose={() => setDeletingPromoId(null)}
        onConfirm={() => { handleDeletePromo(deletingPromoId); setDeletingPromoId(null) }}
        message="האם למחוק מבצע זה?" confirmLabel="מחק" danger />
    </div>
  )
}
