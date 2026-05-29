import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { buildShoppingList } from '../lib/shopping.js'
import { CATEGORY_LABELS } from '../lib/tags.js'

export default function Shopping() {
  const [plan, setPlan] = useState(null)
  const [sections, setSections] = useState([])
  const [checked, setChecked] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const { data: plans } = await supabase.from('meal_plans').select('*').eq('is_active', true).limit(1)
      const active = plans?.[0] || null
      setPlan(active)
      if (!active) { setLoading(false); return }
      const { data: mpr } = await supabase.from('meal_plan_recipes').select('recipe_id').eq('meal_plan_id', active.id)
      const ids = (mpr || []).map((p) => p.recipe_id)
      if (ids.length === 0) {
        setSections([])
        setLoading(false)
        return
      }
      const { data: ings } = await supabase.from('ingredients').select('*').in('recipe_id', ids)
      setSections(buildShoppingList(ings || []))
      const saved = localStorage.getItem(`shopping:${active.id}`)
      if (saved) {
        try { setChecked(JSON.parse(saved)) } catch {
          // ignore corrupt localStorage
        }
      }
      setLoading(false)
    })()
  }, [])

  useEffect(() => {
    if (plan) localStorage.setItem(`shopping:${plan.id}`, JSON.stringify(checked))
  }, [checked, plan])

  function toggle(key) {
    setChecked((c) => ({ ...c, [key]: !c[key] }))
  }

  if (loading) return <div className="text-gray-500">Loading…</div>
  if (!plan) return <div className="text-gray-600">No active meal plan. Go to the planner to create one.</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Shopping list</h1>
          <p className="text-sm text-gray-600">{plan.name}</p>
        </div>
        <button onClick={() => window.print()} className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50 no-print">
          Print
        </button>
      </div>
      {sections.length === 0 && (
        <div className="text-gray-500">No ingredients yet — add recipes to the plan first.</div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((sec) => (
          <div key={sec.category} className="bg-white p-4 rounded-lg border border-gray-200 break-inside-avoid">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700 mb-3">
              {CATEGORY_LABELS[sec.category]}
            </h2>
            <ul className="space-y-2">
              {sec.lines.map((line) => (
                <li key={line.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={!!checked[line.key]}
                    onChange={() => toggle(line.key)}
                    className="h-4 w-4 shrink-0"
                  />
                  <span className={`${checked[line.key] ? 'line-through text-gray-400' : ''}`}>{line.label}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
