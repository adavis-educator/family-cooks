import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium ${
    isActive ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
  }`

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 no-print">
        <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-14">
          <span className="font-semibold text-gray-900">Davis Family Cooks</span>
          <div className="flex items-center gap-1">
            <NavLink to="/recipes" className={linkClass}>Recipes</NavLink>
            <NavLink to="/plan" className={linkClass}>Plan</NavLink>
            <NavLink to="/shopping" className={linkClass}>Shopping</NavLink>
            <NavLink to="/history" className={linkClass}>History</NavLink>
            <button
              onClick={() => supabase.auth.signOut()}
              className="ml-2 text-sm text-gray-500 hover:text-gray-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-5xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
