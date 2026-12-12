import { useStudent } from '../lib/student-context'

const FEATURES = [
  {
    emoji: '🎓',
    title: 'Campus-verified only',
    desc: 'Every member is a verified student from one of 12 universities in Taxila & Islamabad — no strangers, just your campus community.',
  },
  {
    emoji: '👗',
    title: 'Digital wardrobe',
    desc: 'Snap your tops, bottoms, outerwear and footwear once. ClosetAI remembers what you own so you never rebuy in a rush.',
  },
  {
    emoji: '✨',
    title: 'AI outfit stylist',
    desc: 'Pick the occasion — presentation, interview, dinner — and get styled combinations from pieces you already own, with pro tips.',
  },
  {
    emoji: '📍',
    title: 'Rent within walking distance',
    desc: 'Live campus map with real distances in km. Borrow a blazer from UET, lend heels to NUST — earn while your closet earns for you.',
  },
]

const STATS = [
  { value: '12', label: 'Campus partners' },
  { value: 'PKR', label: 'Rent in rupees, daily' },
  { value: '0 km', label: 'Strangers in between' },
  { value: '∞', label: 'Outfits from one closet' },
]

export default function HomePage({ onNavigate }) {
  const { student } = useStudent()

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-stone-50 to-stone-50">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-brand-200/40 rounded-full blur-3xl" />
        <div className="absolute top-40 -left-24 w-80 h-80 bg-accent-200/30 rounded-full blur-3xl" />
        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-28">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 bg-white border border-stone-200 rounded-full px-4 py-1.5 text-xs font-bold text-brand-700 shadow-sm mb-6">
              🎓 Exclusive to Taxila & Islamabad students
            </span>
            <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight mb-6">
              Your closet is bigger
              <br />
              than you <span className="italic text-brand-600">think.</span>
            </h1>
            <p className="text-lg text-stone-600 leading-relaxed mb-8 max-w-xl">
              ClosetAI styles your wardrobe with AI, then turns it into income. Rent what you need for one event,
              lend what you don't — all within your campus circle.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate(student ? '/generator' : '/signup')}
                className="px-7 py-4 bg-brand-600 text-white rounded-full font-bold hover:bg-brand-700 hover:scale-[1.02] transition-all shadow-lg shadow-brand-600/25"
              >
                {student ? 'Style my outfit' : 'Verify my campus — free'}
              </button>
              <button
                onClick={() => onNavigate('/rent')}
                className="px-7 py-4 bg-white border border-stone-300 rounded-full font-bold hover:border-stone-900 transition-colors"
              >
                Explore the marketplace
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16">
            {STATS.map((s, i) => (
              <div key={s.label} className="bg-white/80 backdrop-blur rounded-3xl border border-stone-200 p-5 text-center animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
                <p className="font-display text-3xl font-bold text-brand-700">{s.value}</p>
                <p className="text-xs text-stone-500 mt-1 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">How it works</p>
          <h2 className="font-display text-4xl font-bold">Four steps to a smarter closet</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="group bg-white rounded-3xl border border-stone-200 p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="text-3xl mb-4 group-hover:scale-110 transition-transform">{f.emoji}</div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-stone-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Campus strip */}
      <section className="bg-stone-950 text-white py-20">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-brand-400 font-semibold text-sm uppercase tracking-widest mb-2">The Campus Network</p>
          <h2 className="font-display text-4xl font-bold mb-4">From HITEC to QAU</h2>
          <p className="text-stone-400 max-w-xl mx-auto mb-10 leading-relaxed">
            Four universities in Taxila & Wah. Eight in Islamabad. One shared wardrobe.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 max-w-3xl mx-auto">
            {['HITEC University', 'UET Taxila', 'IMS Taxila', 'University of Wah', 'COMSATS', 'NUST H-12', 'FAST-NUCES', 'Bahria University', 'Air University', 'IIUI H-10', 'NUML H-9', 'QAU'].map((name, i) => (
              <span key={name} className="px-4 py-2 rounded-full border border-stone-700 text-sm text-stone-300 hover:border-brand-400 hover:text-brand-300 transition-colors animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="font-display text-4xl md:text-5xl font-bold mb-4">Ready to style (and earn)?</h2>
        <p className="text-stone-500 max-w-xl mx-auto mb-8 leading-relaxed">
          Join thousands of students renting out their look for convocations, interviews and everything between.
        </p>
        <button
          onClick={() => onNavigate(student ? '/rent' : '/signup')}
          className="px-8 py-4 bg-brand-600 text-white rounded-full font-bold text-lg hover:bg-brand-700 hover:scale-[1.02] transition-all shadow-lg shadow-brand-600/25"
        >
          {student ? 'Open the marketplace' : 'Get started — it takes a minute'}
        </button>
      </section>
    </div>
  )
}
