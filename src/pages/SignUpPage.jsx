import { useState } from 'react'
import { useStudent } from '../lib/student-context'
import { CAMPUSES } from '../lib/campuses'

export default function SignUpPage() {
  const { student, signUp, signOut } = useStudent()
  const [form, setForm] = useState({ fullName: '', email: '', campusId: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [signedUp, setSignedUp] = useState(false)

  if (student && signedUp) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center animate-fade-up">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-brand-100 grid place-items-center text-3xl">✅</div>
        <h1 className="font-display text-3xl font-bold mb-3">You're verified, {student.full_name.split(' ')[0]}!</h1>
        <p className="text-stone-500 mb-8 leading-relaxed">
          {student.campus_name} is now linked to your profile. Time to build your digital wardrobe.
        </p>
        <a
          href="/wardrobe"
          className="inline-block px-6 py-3 bg-brand-600 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors"
        >
          Open my wardrobe
        </a>
      </div>
    )
  }

  if (student && !signedUp) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center animate-fade-up">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-brand-100 grid place-items-center text-3xl">🎓</div>
        <h1 className="font-display text-3xl font-bold mb-3">You're already verified</h1>
        <p className="text-stone-500 mb-2 leading-relaxed">
          {student.full_name} · {student.campus_name}
        </p>
        <p className="text-stone-500 mb-8 text-sm">This profile is tied to this device.</p>
        <div className="flex gap-3 justify-center">
          <a
            href="/wardrobe"
            className="px-6 py-3 bg-brand-600 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors"
          >
            Open my wardrobe
          </a>
          <button
            onClick={() => {
              signOut()
              setSignedUp(false)
            }}
            className="px-6 py-3 border border-stone-300 rounded-full font-semibold hover:border-stone-900 transition-colors"
          >
            Sign up a different student
          </button>
        </div>
      </div>
    )
  }

  const selectedCampus = CAMPUSES.find((c) => c.id === form.campusId)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!form.campusId) {
      setError('Please select your university to continue.')
      return
    }
    setBusy(true)
    try {
      await signUp(form)
      setSignedUp(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-10 animate-fade-up">
        <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">Campus Verification</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">Join the campus fashion network</h1>
        <p className="text-stone-500 leading-relaxed">
          ClosetAI is exclusive to students at 12 universities across Taxila & Islamabad. Verify your campus to unlock
          your wardrobe, AI styling, and the rental marketplace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-sm space-y-5 animate-fade-up">
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1.5">Full name</label>
          <input
            type="text"
            required
            placeholder="Ayesha Ahmed"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-4 py-3 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none transition"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1.5">Email</label>
          <input
            type="email"
            required
            placeholder="you@university.edu.pk"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-3 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none transition"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your university</label>
          <select
            required
            value={form.campusId}
            onChange={(e) => setForm({ ...form, campusId: e.target.value })}
            className="w-full px-4 py-3 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none transition bg-white"
          >
            <option value="" disabled>
              Select your campus…
            </option>
            <optgroup label="Taxila & Wah">
              {CAMPUSES.filter((c) => c.short === 'Taxila').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </optgroup>
            <optgroup label="Islamabad">
              {CAMPUSES.filter((c) => c.short === 'Islamabad').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </optgroup>
          </select>
          {selectedCampus && (
            <p className="text-xs text-stone-500 mt-2 flex items-center gap-1.5">
              📍 Verified campus: {selectedCampus.fullName} ({selectedCampus.lat}, {selectedCampus.lng})
            </p>
          )}
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-2xl px-4 py-3">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-4 rounded-2xl bg-brand-600 text-white font-bold hover:bg-brand-700 transition-colors disabled:opacity-50 shadow-lg shadow-brand-600/20"
        >
          {busy ? 'Verifying…' : 'Verify my campus & join'}
        </button>
        <p className="text-xs text-stone-400 text-center leading-relaxed">
          By joining you confirm you're a currently enrolled student. Campus coordinates are pinned to your profile for
          distance-aware rentals.
        </p>
      </form>
    </div>
  )
}
