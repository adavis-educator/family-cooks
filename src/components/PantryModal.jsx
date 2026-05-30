import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { CATEGORIES, CATEGORY_LABELS, UNITS } from '../lib/tags.js'

export default function PantryModal({ onClose }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [newItem, setNewItem] = useState({ name: '', category: 'produce', default_quantity: '', default_unit: '' })
  const [error, setError] = useState(null)

  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('pantry_items')
      .select('*')
      .order('category')
      .order('sort_order')
      .order('name')
    if (!error) setItems(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function addItem() {
    if (!newItem.name.trim()) return setError('Name required')
    setError(null)
    const payload = {
      name: newItem.name.trim(),
      category: newItem.category,
      default_quantity: newItem.default_quantity === '' ? null : Number(newItem.default_quantity),
      default_unit: newItem.default_unit || null,
    }
    const { data, error } = await supabase.from('pantry_items').insert(payload).select().single()
    if (error) return setError(error.message)
    setItems((curr) => [...curr, data])
    setNewItem({ name: '', category: newItem.category, default_quantity: '', default_unit: '' })
  }

  function updateLocal(id, patch) {
    setItems((curr) => curr.map((i) => i.id === id ? { ...i, ...patch } : i))
  }

  async function saveField(id, field, rawValue) {
    let value = rawValue
    if (field === 'default_quantity') value = rawValue === '' || rawValue == null ? null : Number(rawValue)
    if (field === 'default_unit') value = rawValue || null
    const { error } = await supabase.from('pantry_items').update({ [field]: value }).eq('id', id)
    if (error) alert(error.message)
  }

  async function deleteItem(id) {
    if (!confirm('Delete this pantry item?')) return
    const { error } = await supabase.from('pantry_items').delete().eq('id', id)
    if (error) return alert(error.message)
    setItems((curr) => curr.filter((i) => i.id !== id))
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = items.filter((i) => i.category === cat)
    return acc
  }, {})

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold">Manage pantry items</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-900">✕</button>
        </div>

        <div className="p-4 space-y-5">
          {/* Add form */}
          <div className="bg-gray-50 border border-gray-200 rounded p-3">
            <div className="text-sm font-medium mb-2">Add item</div>
            <div className="grid grid-cols-1 sm:grid-cols-[2fr_1.2fr_0.8fr_1fr_auto] gap-2">
              <input
                type="text"
                placeholder="Name (e.g., bananas)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
              <input
                type="number"
                step="any"
                placeholder="Qty"
                value={newItem.default_quantity}
                onChange={(e) => setNewItem({ ...newItem, default_quantity: e.target.value })}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
              <select
                value={newItem.default_unit}
                onChange={(e) => setNewItem({ ...newItem, default_unit: e.target.value })}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
              >
                <option value="">No unit</option>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
              <button
                onClick={addItem}
                className="px-3 py-1.5 bg-gray-900 text-white text-sm rounded hover:bg-gray-800"
              >
                Add
              </button>
            </div>
            {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
          </div>

          {loading && <div className="text-gray-500">Loading…</div>}
          {!loading && items.length === 0 && (
            <div className="text-gray-500 text-sm">No pantry items yet. Add some above.</div>
          )}

          {CATEGORIES.map((cat) => {
            const catItems = grouped[cat] || []
            if (catItems.length === 0) return null
            return (
              <div key={cat}>
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  {CATEGORY_LABELS[cat]}
                </div>
                <div className="space-y-1">
                  {catItems.map((item) => (
                    <div key={item.id} className="grid grid-cols-1 sm:grid-cols-[2fr_1.2fr_0.8fr_1fr_auto] gap-2 items-center">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateLocal(item.id, { name: e.target.value })}
                        onBlur={(e) => saveField(item.id, 'name', e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm"
                      />
                      <select
                        value={item.category}
                        onChange={(e) => {
                          updateLocal(item.id, { category: e.target.value })
                          saveField(item.id, 'category', e.target.value)
                        }}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
                      >
                        {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                      </select>
                      <input
                        type="number"
                        step="any"
                        value={item.default_quantity ?? ''}
                        onChange={(e) => updateLocal(item.id, { default_quantity: e.target.value })}
                        onBlur={(e) => saveField(item.id, 'default_quantity', e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm"
                      />
                      <select
                        value={item.default_unit ?? ''}
                        onChange={(e) => {
                          const v = e.target.value
                          updateLocal(item.id, { default_unit: v })
                          saveField(item.id, 'default_unit', v)
                        }}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
                      >
                        <option value="">No unit</option>
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="px-2 py-1.5 text-sm text-red-600 border border-red-300 rounded hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="p-4 border-t border-gray-200 flex justify-end">
          <button onClick={onClose} className="px-3 py-2 text-sm bg-gray-900 text-white rounded hover:bg-gray-800">
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
