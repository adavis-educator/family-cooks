import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { ALL_TAGS, CATEGORIES, UNITS } from '../lib/tags.js'

function validate(json) {
  const errors = []
  if (!json || typeof json !== 'object') return ['Not a valid JSON object']
  if (typeof json.title !== 'string' || !json.title) errors.push('title is required')
  if (json.servings != null && !Number.isInteger(json.servings)) errors.push('servings must be an integer')
  if (json.total_time_minutes != null && !Number.isInteger(json.total_time_minutes)) errors.push('total_time_minutes must be an integer')
  if (json.tags) {
    if (!Array.isArray(json.tags)) errors.push('tags must be an array')
    else for (const t of json.tags) if (!ALL_TAGS.includes(t)) errors.push(`unknown tag: ${t}`)
  }
  if (!Array.isArray(json.ingredients) || json.ingredients.length === 0) errors.push('ingredients[] required')
  else json.ingredients.forEach((i, idx) => {
    if (!i.name) errors.push(`ingredients[${idx}].name required`)
    if (!i.display_text) errors.push(`ingredients[${idx}].display_text required`)
    if (!CATEGORIES.includes(i.category)) errors.push(`ingredients[${idx}].category invalid: ${i.category}`)
    if (i.unit != null && !UNITS.includes(i.unit)) errors.push(`ingredients[${idx}].unit invalid: ${i.unit}`)
  })
  if (!Array.isArray(json.steps) || json.steps.length === 0) errors.push('steps[] required')
  else json.steps.forEach((s, idx) => {
    if (!Number.isInteger(s.order)) errors.push(`steps[${idx}].order must be integer`)
    if (!s.text) errors.push(`steps[${idx}].text required`)
  })
  return errors
}

export default function AddRecipeModal({ onClose, onSaved }) {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState(null)
  const [errors, setErrors] = useState([])
  const [photo, setPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // Re-parse whenever text changes (from file or paste).
  useEffect(() => {
    if (!text.trim()) {
      setParsed(null)
      setErrors([])
      return
    }
    let json
    try {
      json = JSON.parse(text)
    } catch (err) {
      setParsed(null)
      setErrors([`Could not parse JSON: ${err.message}`])
      return
    }
    const errs = validate(json)
    setErrors(errs)
    setParsed(errs.length === 0 ? json : null)
  }, [text])

  async function onFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const fileText = await f.text()
    setText(fileText)
  }

  async function onSave() {
    if (!parsed) return
    setSaving(true)
    setSaveError(null)
    try {
      let photoUrl = null
      if (photo) {
        const ext = photo.name.split('.').pop()
        const path = `${crypto.randomUUID()}.${ext}`
        const { error: upErr } = await supabase.storage.from('recipe-photos').upload(path, photo)
        if (upErr) throw upErr
        const { data } = supabase.storage.from('recipe-photos').getPublicUrl(path)
        photoUrl = data.publicUrl
      }
      const { data: recipe, error: rErr } = await supabase
        .from('recipes')
        .insert({
          title: parsed.title,
          source: parsed.source ?? null,
          servings: parsed.servings ?? null,
          total_time_minutes: parsed.total_time_minutes ?? null,
          tags: parsed.tags ?? [],
          steps: parsed.steps,
          notes: parsed.notes ?? null,
          photo_url: photoUrl,
        })
        .select()
        .single()
      if (rErr) throw rErr
      const ingRows = parsed.ingredients.map((i) => ({
        recipe_id: recipe.id,
        name: i.name.toLowerCase().trim(),
        quantity: i.quantity ?? null,
        unit: i.unit ?? null,
        category: i.category,
        display_text: i.display_text,
      }))
      const { error: iErr } = await supabase.from('ingredients').insert(ingRows)
      if (iErr) throw iErr
      onSaved(recipe)
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add Recipe</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-900">✕</button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload JSON file</label>
            <input type="file" accept=".json,application/json" onChange={onFile} className="block text-sm" />
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="flex-1 h-px bg-gray-200" />
            <span>or paste JSON</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>
          <div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='{"title": "...", "ingredients": [...], "steps": [...]}'
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            {text && (
              <button type="button" onClick={() => setText('')}
                className="mt-1 text-xs text-gray-500 hover:text-gray-900">
                Clear
              </button>
            )}
          </div>
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
              <div className="font-semibold mb-1">Validation errors:</div>
              <ul className="list-disc list-inside space-y-0.5">
                {errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}
          {parsed && (
            <div className="space-y-3">
              <div className="bg-gray-50 border border-gray-200 rounded p-3">
                <div className="font-medium">{parsed.title}</div>
                {parsed.source && <div className="text-sm text-gray-600">{parsed.source}</div>}
                <div className="text-sm text-gray-600 mt-1">
                  {parsed.servings ? `${parsed.servings} servings` : ''}
                  {parsed.total_time_minutes ? ` · ${parsed.total_time_minutes} min` : ''}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {parsed.ingredients.length} ingredients · {parsed.steps.length} steps
                </div>
                {parsed.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {parsed.tags.map((t) => (
                      <span key={t} className="text-xs bg-white border border-gray-300 px-1.5 py-0.5 rounded">{t}</span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Photo (optional)</label>
                <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="block text-sm" />
              </div>
            </div>
          )}
          {saveError && <p className="text-sm text-red-600">{saveError}</p>}
        </div>
        <div className="p-4 border-t border-gray-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded">Cancel</button>
          <button onClick={onSave} disabled={!parsed || saving}
            className="px-3 py-2 text-sm bg-gray-900 text-white rounded hover:bg-gray-800 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save recipe'}
          </button>
        </div>
      </div>
    </div>
  )
}
