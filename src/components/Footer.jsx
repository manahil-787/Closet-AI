export default function Footer({ onNavigate }) {
  const links = [
    { path: '/wardrobe', label: 'My Wardrobe' },
    { path: '/generator', label: 'AI Generator' },
    { path: '/rent', label: 'Rent & Earn' },
    { path: '/signup', label: 'Campus Verification' },
  ]
  return (
    <footer className="bg-stone-950 text-stone-400 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-12 grid gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-xl bg-brand-600 text-white grid place-items-center font-extrabold">C</span>
            <span className="font-display text-lg font-bold text-white">
              Closet<span className="text-brand-400">AI</span>
            </span>
          </div>
          <p className="text-sm leading-relaxed">
            The student fashion network for Taxila & Islamabad. Style smarter, waste less, earn from what you own.
          </p>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Explore</h3>
          <ul className="space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.path}>
                <button onClick={() => onNavigate(l.path)} className="hover:text-white transition-colors">
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Campus Network</h3>
          <p className="text-sm leading-relaxed">
            Serving 12 universities across Taxila, Wah Cantt & Islamabad — from HITEC to QAU.
          </p>
        </div>
      </div>
      <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} ClosetAI · Built by students, for students.
      </div>
    </footer>
  )
}
