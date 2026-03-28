import { AlertCircle, ShieldCheck, ShipWheel } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

function Layout({ children }) {
  const navLinkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-[#11284d] text-white' : 'text-slate-200 hover:bg-[#11284d]/80 hover:text-white'
    }`

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-[#0a1b37] text-white">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <ShipWheel className="text-cyan-300" size={22} />
            <div>
              <p className="font-display text-lg leading-tight tracking-wide">TradeGuard AI</p>
              <p className="text-xs text-slate-300">Exception Intelligence Layer for Trade</p>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/shipments" className={navLinkClass}>
              Shipment Tracker
            </NavLink>
            <NavLink to="/exception/1" className={navLinkClass}>
              Live Exception
            </NavLink>
          </nav>

          <div className="hidden items-center gap-4 text-xs text-slate-300 md:flex">
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-300" />
              AI Confidence Active
            </div>
            <div className="flex items-center gap-1.5">
              <AlertCircle size={14} className="text-amber-300" />
              Escalation Engine Online
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  )
}

export default Layout
