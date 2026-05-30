import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function History() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('meal_plan_recipes')
        .select('cooked_date, recipes(id, title), meal_plans(name)')
        .eq('cooked', true)
        .not('cooked_date', 'is', null)
        .order('cooked_date', { ascending: false })
      setEvents(data || [])
      setLoading(false)
    })()
  }, [])

  if (loading) return <div className="text-gray-500">Loading…</div>
  if (events.length === 0) {
    return (
      <div className="text-gray-500">
        No cooking history yet. Check off recipes in the meal planner as you cook them.
      </div>
    )
  }

  // Group by month (YYYY-MM)
  const groups = {}
  const order = []
  for (const e of events) {
    const d = new Date(e.cooked_date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!groups[key]) {
      groups[key] = {
        label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        events: [],
      }
      order.push(key)
    }
    groups[key].events.push(e)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Cooking history</h1>
        <p className="text-sm text-gray-600 mt-1">{events.length} total cooks</p>
      </div>
      {order.map((key) => (
        <section key={key} className="bg-white rounded-lg border border-gray-200">
          <h2 className="px-4 py-3 border-b border-gray-200 text-sm font-semibold uppercase tracking-wide text-gray-500">
            {groups[key].label}
            <span className="ml-2 normal-case font-normal text-gray-400">
              · {groups[key].events.length}
            </span>
          </h2>
          <ul className="divide-y divide-gray-200">
            {groups[key].events.map((e, idx) => (
              <li key={`${e.recipes?.id || 'deleted'}-${e.cooked_date}-${idx}`}
                  className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  {e.recipes ? (
                    <Link to={`/recipes/${e.recipes.id}`}
                          className="text-gray-900 hover:underline">
                      {e.recipes.title}
                    </Link>
                  ) : (
                    <span className="text-gray-400 italic">deleted recipe</span>
                  )}
                  {e.meal_plans?.name && (
                    <div className="text-xs text-gray-500 mt-0.5">{e.meal_plans.name}</div>
                  )}
                </div>
                <div className="text-sm text-gray-500 shrink-0">
                  {new Date(e.cooked_date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
