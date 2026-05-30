import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { CATEGORY_LABELS, TAG_GROUPS } from '../lib/tags.js'
import { highlightStepText } from '../lib/highlight.js'

export default function RecipeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [recipe, setRecipe] = useState(null)
  const [ingredients, setIngredients] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ title: '', servings: '', tags: [], notes: '' })
  const [newPhoto, setNewPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('ingredients')
  const [checkedSteps, setCheckedSteps] = useState({})
  const [cookHistory, setCookHistory] = useState([])
  const [historyExpanded, setHistoryExpanded] = useState(false)

  // Reset cooking checkbox state when switching recipes
  useEffect(() => { setCheckedSteps({}) }, [id])

  // Load cooking history for this recipe
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('meal_plan_recipes')
        .select('cooked_date, meal_plans(name)')
        .eq('recipe_id', id)
        .eq('cooked', true)
        .not('cooked_date', 'is', null)
        .order('cooked_date', { ascending: false })
      setCookHistory(data || [])
    })()
  }, [id])

  useEffect(() => {
    (async () => {
      const { data: r } = await supabase.from('recipes').select('*').eq('id', id).single()
      const { data: i } = await supabase.from('ingredients').select('*').eq('recipe_id', id)
      setRecipe(r)
      setIngredients(i || [])
      setForm({
        title: r?.title || '',
        servings: r?.servings ?? '',
        tags: r?.tags || [],
        notes: r?.notes || '',
      })
      setLoading(false)
    })()
  }, [id])

  async function onSave() {
    setSaving(true)
    try {
      const update = {
        title: form.title,
        servings: form.servings === '' ? null : Number(form.servings),
        tags: form.tags,
        notes: form.notes || null,
      }
      if (newPhoto) {
        const ext = newPhoto.name.split('.').pop()
        const path = `${crypto.randomUUID()}.${ext}`
        const { error: upErr } = await supabase.storage.from('recipe-photos').upload(path, newPhoto)
        if (upErr) throw upErr
        const { data } = supabase.storage.from('recipe-photos').getPublicUrl(path)
        update.photo_url = data.publicUrl
      }
      const { error } = await supabase.from('recipes').update(update).eq('id', id)
      if (error) throw error
      setRecipe({ ...recipe, ...update })
      setNewPhoto(null)
      setEditing(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!confirm('Delete this recipe? This cannot be undone.')) return
    const { error } = await supabase.from('recipes').delete().eq('id', id)
    if (error) return alert(error.message)
    navigate('/recipes')
  }

  function toggleTag(t) {
    setForm((f) => ({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] }))
  }

  if (loading) return <div className="text-gray-500">Loading…</div>
  if (!recipe) return <div>Recipe not found. <Link to="/recipes" className="underline">Back</Link></div>

  const ingredientsByCategory = ingredients.reduce((acc, i) => {
    (acc[i.category] ||= []).push(i)
    return acc
  }, {})
  const steps = Array.isArray(recipe.steps) ? [...recipe.steps].sort((a, b) => a.order - b.order) : []

  const tabClass = (active) =>
    `px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
      active
        ? 'border-gray-900 text-gray-900'
        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
    }`

  return (
    <div className="space-y-6">
      <Link to="/recipes" className="text-sm text-gray-600 hover:text-gray-900 no-print">← Back to recipes</Link>

      <div className="bg-white p-6 rounded-lg border border-gray-200">
        {!editing ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">{recipe.title}</h1>
                {recipe.source && <p className="text-sm text-gray-600 mt-1">{recipe.source}</p>}
                <p className="text-sm text-gray-600 mt-1">
                  {recipe.servings ? `${recipe.servings} servings` : ''}
                  {recipe.total_time_minutes ? ` · ${recipe.total_time_minutes} min` : ''}
                </p>
                {recipe.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {recipe.tags.map((t) => (
                      <span key={t} className="text-xs bg-gray-100 px-2 py-0.5 rounded">{t}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2 no-print">
                <button onClick={() => setEditing(true)} className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">Edit</button>
                <button onClick={onDelete} className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50">Delete</button>
              </div>
            </div>
            {recipe.photo_url && (
              <img src={recipe.photo_url} alt={recipe.title} className="mt-4 rounded-md max-h-96 w-full object-cover" />
            )}
          </>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium">Title</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium">Servings</label>
              <input type="number" value={form.servings} onChange={(e) => setForm({ ...form, servings: e.target.value })}
                className="mt-1 w-32 px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tags</label>
              {Object.entries(TAG_GROUPS).map(([group, tags]) => (
                <div key={group} className="mb-2">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">{group}</div>
                  <div className="flex flex-wrap gap-1">
                    {tags.map((t) => (
                      <button key={t} type="button" onClick={() => toggleTag(t)}
                        className={`text-xs px-2 py-1 rounded border ${form.tags.includes(t) ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-300'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Photo</label>
              {(newPhoto || recipe.photo_url) && (
                <img
                  src={newPhoto ? URL.createObjectURL(newPhoto) : recipe.photo_url}
                  alt=""
                  className="mb-2 rounded-md max-h-48 object-cover"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setNewPhoto(e.target.files?.[0] || null)}
                className="block text-sm"
              />
              {newPhoto && (
                <button type="button" onClick={() => setNewPhoto(null)}
                  className="mt-1 text-xs text-gray-500 hover:text-gray-900">
                  Clear new photo
                </button>
              )}
              <p className="text-xs text-gray-500 mt-1">
                {recipe.photo_url ? 'Choose a new file to replace the current photo.' : 'Optional.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={onSave} disabled={saving}
                className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-50">
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button onClick={() => { setEditing(false); setNewPhoto(null) }}
                className="px-3 py-2 border border-gray-300 rounded">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cooking history */}
      {cookHistory.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-gray-200 no-print">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <span className="font-medium text-gray-900">
                Cooked {cookHistory.length} {cookHistory.length === 1 ? 'time' : 'times'}.
              </span>{' '}
              <span className="text-gray-600">
                Last: {new Date(cookHistory[0].cooked_date).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </span>
            </div>
            {cookHistory.length > 1 && (
              <button onClick={() => setHistoryExpanded((v) => !v)}
                className="text-xs text-gray-600 hover:text-gray-900 shrink-0">
                {historyExpanded ? 'Hide' : 'Show all'}
              </button>
            )}
          </div>
          {historyExpanded && (
            <ul className="mt-3 space-y-1 text-sm divide-y divide-gray-100">
              {cookHistory.map((c, idx) => (
                <li key={idx} className="flex items-center justify-between pt-1">
                  <span className="text-gray-800">
                    {new Date(c.cooked_date).toLocaleDateString('en-US', {
                      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </span>
                  {c.meal_plans?.name && (
                    <span className="text-xs text-gray-500">{c.meal_plans.name}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200 px-2 no-print">
          <nav className="flex" role="tablist">
            <button onClick={() => setTab('ingredients')} className={tabClass(tab === 'ingredients')} role="tab">
              Ingredients
            </button>
            <button onClick={() => setTab('cook')} className={tabClass(tab === 'cook')} role="tab">
              Cook
            </button>
          </nav>
        </div>

        {tab === 'ingredients' && (
          <div className="p-6">
            {Object.entries(ingredientsByCategory).map(([cat, items]) => (
              <div key={cat} className="mb-5 last:mb-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  {CATEGORY_LABELS[cat] || cat}
                </div>
                <ul className="space-y-1">
                  {items.map((i) => <li key={i.id} className="text-base text-gray-800">{i.display_text}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}

        {tab === 'cook' && (
          <div className="p-6">
            <ol className="space-y-6">
              {steps.map((s) => {
                const parts = highlightStepText(s.text, ingredients)
                const isChecked = !!checkedSteps[s.order]
                return (
                  <li key={s.order} className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setCheckedSteps((c) => ({ ...c, [s.order]: !c[s.order] }))}
                      aria-pressed={isChecked}
                      aria-label={`Step ${s.order}${isChecked ? ', done' : ''}`}
                      className={`shrink-0 w-11 h-11 rounded-full border-2 border-gray-900 flex items-center justify-center font-bold text-base transition-colors no-print ${
                        isChecked ? 'bg-gray-900 text-white' : 'bg-white text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {s.order}
                    </button>
                    <span className={`text-lg md:text-xl leading-[1.6] pt-2 transition-colors ${
                      isChecked ? 'text-gray-400' : 'text-gray-900'
                    }`}>
                      {parts.map((p, i) =>
                        typeof p === 'string'
                          ? <span key={i}>{p}</span>
                          : <strong key={i} className="font-semibold">{p.bold}</strong>
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </div>

      {recipe.notes && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold mb-2">Notes</h2>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{recipe.notes}</p>
        </div>
      )}
    </div>
  )
}
