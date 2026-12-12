import { useState } from 'react'
import { useStudent } from '../lib/student-context'
import NotificationBell from './NotificationBell'

const MOBILE_ICON = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
  </svg>
)

const CLOSE_ICON = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </svg>
)

export default function Navbar({ route, onNavigate, routes }) {
  const { student } = useStudent()
  const [open, setOpen] = useState(false)

  const go = (path) => {
    setOpen(false)
    onNavigate(path)
  }

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-stone-200/70">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <button onClick={() => go('/')} className="flex items-center gap-2 group">
          <span className="w-9 h-9 rounded-2xl bg-brand-600 text-white grid place-items-center font-extrabold group-hover:rotate-6 transition-transform">
            C
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Closet<span className="text-brand-600">AI</span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {routes
            .filter((r) => r.path !== '/signup')
            .map((r) => (
              <button
                key={r.path}
                onClick={() => go(r.path)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  route === r.path ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {r.label}
              </button>
            ))}
          {student ? (
            <button
              onClick={() => go('/wardrobe')}
              className="ml-2 px-4 py-2 rounded-full bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              {student.full_name.split(' ')[0]}'s Closet
            </button>
          ) : (
            <button
              onClick={() => go('/signup')}
              className="ml-2 px-5 py-2 rounded-full bg-stone-900 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              Join now
            </button>
          )}
        </nav>

        <div className="flex items-center gap-1">
          <NotificationBell onNavigate={onNavigate} />
          <button
            className="md:hidden p-2 text-stone-700"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
          {open ? CLOSE_ICON : MOBILE_ICON}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-stone-200 bg-white animate-fade-in">
          <nav className="px-4 py-3 flex flex-col">
            {routes.map((r) => (
              <button
                key={r.path}
                onClick={() => go(r.path)}
                className={`text-left px-4 py-3 rounded-2xl font-semibold transition-colors ${
                  route === r.path ? 'bg-brand-50 text-brand-700' : 'text-stone-700'
                }`}
              >
                {r.label}
              </button>
            ))}
            {student && (
              <div className="px-4 py-3 text-sm text-stone-500">
                Signed in as <span className="font-semibold text-stone-800">{student.full_name}</span> · {student.campus_name}
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
