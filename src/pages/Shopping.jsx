import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { buildShoppingList } from '../lib/shopping.js'
import { CATEGORY_LABELS, CATEGORIES } from '../lib/tags.js'
import PantryModal from '../components/PantryModal.jsx'

export default function Shopping() {
  const [plan, setPlan] = useState(null)
  const [planRecipes, setPlanRecipes] = useState([])
  const [ingredients, setIngredients] = useState([])
  const [pantryItems, setPantryItems] = useState([])
  const [pantryChecked, setPantryChecked] = useState({})   // Section B → C inclusion
  const [pantryQty, setPantryQty] = useState({})            // Section B qty overrides
  const [shoppingChecked, setShoppingChecked] = useState({}) // Section C strikethrough
  const [loading, setLoading] = useState(true)
  const [showPantry, setShowPantry] = useState(false)

  async function loadAll() {
    setLoading(true)
    const { data: plans } = await supabase.from('meal_plans').select('*').eq('is_active', true).limit(1)
    const active = plans?.[0] || null
    setPlan(active)

    if (active) {
      const { data: mpr } = await supabase
        .from('meal_plan_recipes')
        .select('recipes(id, title, servings)')
        .eq('meal_plan_id', active.id)
      const recipes = (mpr || []).map((m) => m.recipes).filter(Boolean)
      setPlanRecipes(recipes)

      const ids = recipes.map((r) => r.id)
      if (ids.length > 0) {
        const { data: ings } = await supabase.from('ingredients').select('*').in('recipe_id', ids)
        setIngredients(ings || [])
      } else {
        setIngredients([])
      }

      const sSaved = localStorage.getItem(`shopping:${active.id}`)
      if (sSaved) {
        try { setShoppingChecked(JSON.parse(sSaved)) } catch { /* ignore */ }
      }
      const pSaved = localStorage.getItem(`pantry-checked:${active.id}`)
      if (pSaved) {
        try { setPantryChecked(JSON.parse(pSaved)) } catch { /* ignore */ }
      }
      const qSaved = localStorage.getItem(`pantry-qty:${active.id}`)
      if (qSaved) {
        try { setPantryQty(JSON.parse(qSaved)) } catch { /* ignore */ }
      }
    }

    const { data: pantry } = await supabase
      .from('pantry_items')
      .select('*')
      .order('category')
      .order('sort_order')
      .order('name')
    setPantryItems(pantry || [])
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [])

  useEffect(() => {
    if (plan) localStorage.setItem(`shopping:${plan.id}`, JSON.stringify(shoppingChecked))
  }, [shoppingChecked, plan])

  useEffect(() => {
    if (plan) localStorage.setItem(`pantry-checked:${plan.id}`, JSON.stringify(pantryChecked))
  }, [pantryChecked, plan])

  useEffect(() => {
    if (plan) localStorage.setItem(`pantry-qty:${plan.id}`, JSON.stringify(pantryQty))
  }, [pantryQty, plan])

  // Resolve effective quantity per item: user override → default → null
  function effectiveQty(item) {
    const override = pantryQty[item.id]
    if (override !== undefined && override !== '' && !Number.isNaN(Number(override))) {
      return Number(override)
    }
    return item.default_quantity
  }

  const checkedPantry = useMemo(
    () => pantryItems
      .filter((p) => pantryChecked[p.id])
      .map((p) => ({ ...p, default_quantity: effectiveQty(p) })),
    [pantryItems, pantryChecked, pantryQty]
  )

  const sections = useMemo(
    () => buildShoppingList(ingredients, checkedPantry),
    [ingredients, checkedPantry]
  )

  const pantryByCategory = useMemo(() => {
    const out = {}
    for (const item of pantryItems) {
      (out[item.category] ||= []).push(item)
    }
    return out
  }, [pantryItems])

  function togglePantry(id) {
    setPantryChecked((c) => ({ ...c, [id]: !c[id] }))
  }

  function toggleShopping(key) {
    setShoppingChecked((c) => ({ ...c, [key]: !c[key] }))
  }

  if (loading) return <div className="text-gray-500">Loading…</div>
  if (!plan) return <div className="text-gray-600">No active meal plan. Go to the planner to create one.</div>

  return (
    <div className="space-y-8">
      {/* Section A: This week's dinners */}
      <section className="bg-white p-6 rounded-lg border border-gray-200 no-print">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">This week's dinners</h2>
        <p className="text-sm text-gray-600 mb-3">{plan.name}</p>
        {planRecipes.length === 0 ? (
          <p className="text-sm text-gray-500">No recipes in this plan yet.</p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {planRecipes.map((r) => (
              <li key={r.id} className="py-2 flex items-center justify-between gap-3">
                <Link to={`/recipes/${r.id}`} className="text-gray-900 hover:underline">{r.title}</Link>
                {r.servings && <span className="text-sm text-gray-500 shrink-0">{r.servings} servings</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Section B: Breakfast & snacks */}
      <section className="bg-white p-6 rounded-lg border border-gray-200 no-print">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Breakfast & snacks</h2>
          <button onClick={() => setShowPantry(true)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">
            Manage list
          </button>
        </div>
        {pantryItems.length === 0 ? (
          <p className="text-sm text-gray-500">No pantry items yet. Click "Manage list" to add some.</p>
        ) : (
          <div className="space-y-4">
            {CATEGORIES.map((cat) => {
              const items = pantryByCategory[cat] || []
              if (items.length === 0) return null
              return (
                <div key={cat}>
                  <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                    {CATEGORY_LABELS[cat]}
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {items.map((item) => {
                      const isChecked = !!pantryChecked[item.id]
                      const qtyValue = pantryQty[item.id] !== undefined
                        ? pantryQty[item.id]
                        : (item.default_quantity ?? '')
                      return (
                        <li key={item.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePantry(item.id)}
                            className="h-4 w-4 shrink-0"
                          />
                          {isChecked && (
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={qtyValue}
                              onChange={(e) => setPantryQty((q) => ({ ...q, [item.id]: e.target.value }))}
                              className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-sm"
                              aria-label={`Quantity of ${item.name}`}
                            />
                          )}
                          <span className="text-sm">
                            {!isChecked && item.default_quantity != null ? `${item.default_quantity} ` : ''}
                            {item.default_unit ? `${item.default_unit} ` : ''}
                            {item.name}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Section C: Combined shopping list */}
      <section className="space-y-4">
        <div className="flex items-center justify-between no-print">
          <h2 className="text-lg font-semibold text-gray-900">Shopping list</h2>
          <button onClick={() => window.print()}
            className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50">
            Print
          </button>
        </div>
        {sections.length === 0 ? (
          <div className="text-gray-500 no-print">No items yet — add recipes to the plan or check pantry items above.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sections.map((sec) => (
              <div key={sec.category} className="bg-white p-4 rounded-lg border border-gray-200 break-inside-avoid">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700 mb-3">
                  {CATEGORY_LABELS[sec.category]}
                </h3>
                <ul className="space-y-2">
                  {sec.lines.map((line) => (
                    <li key={line.key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!shoppingChecked[line.key]}
                        onChange={() => toggleShopping(line.key)}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className={shoppingChecked[line.key] ? 'line-through text-gray-400' : ''}>
                        {line.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {showPantry && (
        <PantryModal onClose={() => { setShowPantry(false); loadAll() }} />
      )}
    </div>
  )
}
