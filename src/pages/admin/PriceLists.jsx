import { Fragment, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/ui/Badge'
import { Plus, Printer, Trash2, Pencil, Download, GripVertical } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]

function PriceListPrintTemplate({ list, items }) {
  return (
    <div style={{ fontFamily: "'Arial', sans-serif", direction: 'rtl', width: '100%' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', borderRadius: 0 }}>
        <tbody>
          {items.map((item) => (
            <Fragment key={item.id}>
              <tr style={{ borderBottom: '1px solid #b3d4ee' }}>
                <td style={{
                  backgroundColor: '#D6EAF8',
                  padding: '8px 12px',
                  fontSize: '16px',
                  borderLeft: '1px solid #b3d4ee',
                  width: '60%',
                }}>
                  {item.name}
                </td>
                <td style={{
                  backgroundColor: '#D6EAF8',
                  padding: '8px 12px',
                  fontSize: '16px',
                  textAlign: 'left',
                  borderRight: '1px solid #b3d4ee',
                  width: '40%',
                }}>
                  ₪{item.price}
                </td>
              </tr>
              {item.promo_qty && item.promo_price && (
                <tr style={{ borderBottom: '1px solid #b3d4ee' }}>
                  <td colSpan={2} style={{
                    backgroundColor: '#D6EAF8',
                    padding: '4px 12px 8px 12px',
                    fontSize: '18px',
                    color: '#E02020',
                    fontWeight: '500',
                  }}>
                    {item.promo_qty} ב-₪{item.promo_price}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PrintPreviewModal({ list, items, lists, onClose }) {
  const printRef = useRef()
  const [secondListId, setSecondListId] = useState('')
  const [secondItems, setSecondItems] = useState([])
  const secondList = lists.find(l => l.id === secondListId) || null
  const otherLists = lists.filter(l => l.id !== list.id)

  async function handlePickSecond(id) {
    setSecondListId(id)
    if (!id) { setSecondItems([]); return }
    const { data } = await supabase.from('price_list_items').select('*').eq('price_list_id', id).order('sort_order')
    setSecondItems(data || [])
  }

  async function exportPDF() {
    const el = printRef.current
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#D6EAF8',
      logging: false,
    })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()
    const imgW = pageW - 20
    const imgH = (canvas.height * imgW) / canvas.width

    if (imgH <= pageH - 20) {
      pdf.addImage(imgData, 'PNG', 10, 10, imgW, imgH)
    } else {
      // Multi-page: split by rows
      let yPos = 0
      const rowH = pageH - 20
      while (yPos < imgH) {
        if (yPos > 0) pdf.addPage()
        const sliceH = Math.min(rowH, imgH - yPos)
        const sliceCanvas = document.createElement('canvas')
        sliceCanvas.width = canvas.width
        sliceCanvas.height = (sliceH / imgW) * canvas.width
        const ctx = sliceCanvas.getContext('2d')
        ctx.drawImage(canvas, 0, (yPos / imgW) * canvas.width, canvas.width, sliceCanvas.height, 0, 0, canvas.width, sliceCanvas.height)
        pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 10, 10, imgW, sliceH)
        yPos += sliceH
      }
    }
    const names = [list.internal_name, secondList?.internal_name].filter(Boolean)
    pdf.save(`${names.join(' + ') || 'מחירון'}.pdf`)
  }

  return (
    <Modal open onClose={onClose} title={`תצוגת הדפסה — ${list.internal_name}`} width="max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button onClick={exportPDF} className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
          <Download size={16} />ייצוא PDF
        </button>
        <button onClick={() => window.print()} className="flex items-center gap-2 border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors">
          <Printer size={16} />הדפס
        </button>
        {otherLists.length > 0 && (
          <select value={secondListId} onChange={e => handlePickSecond(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
            <option value="">הדפס שני מחירונים — בחר מחירון שני</option>
            {otherLists.map(l => <option key={l.id} value={l.id}>{l.internal_name}</option>)}
          </select>
        )}
      </div>
      <div ref={printRef} className="border border-gray-200">
        <PriceListPrintTemplate list={list} items={items} />
        {secondList && (
          <div style={{ marginTop: '16px', borderTop: '2px dashed #b3d4ee', paddingTop: '16px' }}>
            <PriceListPrintTemplate list={secondList} items={secondItems} />
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function PriceLists({ storeName = null }) {
  const { profile } = useAuth()
  const isAdmin = !storeName || profile?.role === 'admin'
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterBranch, setFilterBranch] = useState(storeName || '')
  const [showAdd, setShowAdd] = useState(false)
  const [editingList, setEditingList] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [printingList, setPrintingList] = useState(null)
  const [printItems, setPrintItems] = useState([])
  const [listForm, setListForm] = useState({ internal_name: '', store_name: storeName || BRANCHES[0], status: 'needs_printing' })
  const [saving, setSaving] = useState(false)

  // Item editor state
  const [editingItems, setEditingItems] = useState(false)
  const [selectedList, setSelectedList] = useState(null)
  const [items, setItems] = useState([])
  const [itemForm, setItemForm] = useState({ name: '', price: '', promo_qty: '', promo_price: '' })
  const [editingItem, setEditingItem] = useState(null)
  const [deletingItemId, setDeletingItemId] = useState(null)

  useEffect(() => { loadLists() }, [filterBranch])

  async function loadLists() {
    let q = supabase.from('price_lists').select('*').order('created_at', { ascending: false })
    if (filterBranch) q = q.eq('store_name', filterBranch)
    if (storeName) q = q.eq('store_name', storeName)
    const { data } = await q
    setLists(data || [])
    setLoading(false)
  }

  async function loadItems(listId) {
    const { data } = await supabase.from('price_list_items').select('*').eq('price_list_id', listId).order('sort_order')
    setItems(data || [])
  }

  async function handleSaveList() {
    setSaving(true)
    if (editingList) {
      await supabase.from('price_lists').update({ internal_name: listForm.internal_name, status: listForm.status }).eq('id', editingList.id)
      setEditingList(null)
    } else {
      const { data } = await supabase.from('price_lists').insert({ ...listForm }).select().single()
      setShowAdd(false)
    }
    setSaving(false)
    loadLists()
  }

  async function toggleStatus(list) {
    const newStatus = list.status === 'printed' ? 'needs_printing' : 'printed'
    await supabase.from('price_lists').update({ status: newStatus }).eq('id', list.id)
    loadLists()
  }

  async function openItemEditor(list) {
    setSelectedList(list)
    await loadItems(list.id)
    setEditingItems(true)
  }

  async function handleSaveItem() {
    if (!itemForm.name || !itemForm.price) return
    const payload = {
      price_list_id: selectedList.id,
      name: itemForm.name,
      price: parseFloat(itemForm.price),
      promo_qty: itemForm.promo_qty ? parseInt(itemForm.promo_qty) : null,
      promo_price: itemForm.promo_price ? parseFloat(itemForm.promo_price) : null,
      sort_order: editingItem ? editingItem.sort_order : items.length,
    }
    if (editingItem) {
      await supabase.from('price_list_items').update(payload).eq('id', editingItem.id)
      setEditingItem(null)
    } else {
      await supabase.from('price_list_items').insert(payload)
    }
    setItemForm({ name: '', price: '', promo_qty: '', promo_price: '' })
    loadItems(selectedList.id)
  }

  async function handleDeleteItem(id) {
    await supabase.from('price_list_items').delete().eq('id', id)
    loadItems(selectedList.id)
  }

  async function openPrint(list) {
    const { data } = await supabase.from('price_list_items').select('*').eq('price_list_id', list.id).order('sort_order')
    setPrintItems(data || [])
    setPrintingList(list)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">מחירונים</h1>
          <p className="text-gray-500 text-sm mt-1">{lists.length} מחירונים</p>
        </div>
        {isAdmin && (
          <button onClick={() => { setListForm({ internal_name: '', store_name: storeName || BRANCHES[0], status: 'needs_printing' }); setShowAdd(true) }}
            className="flex items-center gap-2 bg-[#1A3A8F] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#162f73] transition-colors">
            <Plus size={16} />מחירון חדש
          </button>
        )}
      </div>

      {/* Filters */}
      {isAdmin && !storeName && (
        <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
          <option value="">כל הסניפים</option>
          {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
      )}

      {/* Lists */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-gray-400 text-sm text-center py-8">טוען...</div>
        ) : lists.length === 0 ? (
          <div className="text-gray-400 text-sm text-center py-8">אין מחירונים</div>
        ) : lists.map(list => (
          <div key={list.id} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{list.internal_name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{list.store_name} · {new Date(list.created_at).toLocaleDateString('he-IL')}</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => toggleStatus(list)}>
                  <StatusBadge status={list.status} />
                </button>
                <div className="flex items-center gap-1">
                  <button onClick={() => openPrint(list)} className="p-1.5 text-gray-400 hover:text-[#1A3A8F] transition-colors" title="הדפסה/ייצוא">
                    <Printer size={15} />
                  </button>
                  <button onClick={() => openItemEditor(list)} className="p-1.5 text-gray-400 hover:text-[#1A3A8F] transition-colors" title="עריכת פריטים">
                    <Pencil size={15} />
                  </button>
                  {isAdmin && (
                    <button onClick={() => setDeletingId(list.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="מחיקה">
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit list modal */}
      <Modal open={showAdd || !!editingList} onClose={() => { setShowAdd(false); setEditingList(null) }}
        title={editingList ? 'עריכת מחירון' : 'מחירון חדש'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">שם פנימי</label>
            <input type="text" value={listForm.internal_name} onChange={e => setListForm(f => ({ ...f, internal_name: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]"
              placeholder="לשימוש פנימי בלבד" />
          </div>
          {!storeName && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סניף</label>
              <select value={listForm.store_name} onChange={e => setListForm(f => ({ ...f, store_name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]">
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button onClick={handleSaveList} disabled={saving}
              className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#162f73] transition-colors disabled:opacity-50">
              {saving ? 'שומר...' : 'שמור'}
            </button>
            <button onClick={() => { setShowAdd(false); setEditingList(null) }} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              ביטול
            </button>
          </div>
        </div>
      </Modal>

      {/* Item editor */}
      <Modal open={editingItems} onClose={() => { setEditingItems(false); setSelectedList(null); setEditingItem(null) }}
        title={`עריכת פריטים — ${selectedList?.internal_name}`} width="max-w-2xl">
        <div className="space-y-4">
          {/* Item form */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-medium text-gray-700">{editingItem ? 'עריכת פריט' : 'הוספת פריט'}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <input type="text" placeholder="שם מוצר" value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" />
              </div>
              <input type="number" placeholder="מחיר (₪)" value={itemForm.price} onChange={e => setItemForm(f => ({ ...f, price: e.target.value }))}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
              <div className="flex gap-2">
                <input type="number" placeholder="כמות מבצע" value={itemForm.promo_qty} onChange={e => setItemForm(f => ({ ...f, promo_qty: e.target.value }))}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
                <input type="number" placeholder="מחיר מבצע" value={itemForm.promo_price} onChange={e => setItemForm(f => ({ ...f, promo_price: e.target.value }))}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1A3A8F]" dir="ltr" />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSaveItem} className="flex-1 bg-[#1A3A8F] text-white rounded-lg py-2 text-sm font-medium hover:bg-[#162f73] transition-colors">
                {editingItem ? 'עדכן פריט' : 'הוסף פריט'}
              </button>
              {editingItem && (
                <button onClick={() => { setEditingItem(null); setItemForm({ name: '', price: '', promo_qty: '', promo_price: '' }) }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                  ביטול
                </button>
              )}
            </div>
          </div>

          {/* Items list */}
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">אין פריטים עדיין</p>
            ) : items.map(item => (
              <div key={item.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-lg px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">{item.name}</span>
                    <span className="text-sm text-gray-500 mr-auto">₪{item.price}</span>
                  </div>
                  {item.promo_qty && item.promo_price && (
                    <p className="text-xs text-[#E02020]">{item.promo_qty} ב-₪{item.promo_price}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => { setEditingItem(item); setItemForm({ name: item.name, price: String(item.price), promo_qty: item.promo_qty ? String(item.promo_qty) : '', promo_price: item.promo_price ? String(item.promo_price) : '' }) }}
                    className="p-1 text-gray-400 hover:text-[#1A3A8F] transition-colors"><Pencil size={14} /></button>
                  <button onClick={() => setDeletingItemId(item.id)}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Print preview */}
      {printingList && (
        <PrintPreviewModal list={printingList} items={printItems} lists={lists} onClose={() => setPrintingList(null)} />
      )}

      <ConfirmModal open={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={async () => { await supabase.from('price_lists').delete().eq('id', deletingId); loadLists() }}
        message="האם למחוק מחירון זה ואת כל הפריטים שלו?" confirmLabel="מחק" danger />

      <ConfirmModal open={!!deletingItemId} onClose={() => setDeletingItemId(null)} onConfirm={() => handleDeleteItem(deletingItemId)}
        message="האם למחוק פריט זה?" confirmLabel="מחק" danger />
    </div>
  )
}
