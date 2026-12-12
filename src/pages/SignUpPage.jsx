import { useEffect, useRef, useState } from 'react'
import { useStudent } from '../lib/student-context'
import { supabase, getOwnerKey } from '../lib/supabase'
import { CAMPUSES } from '../lib/campuses'

const ID_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'
const MAX_BYTES = 5 * 1024 * 1024

export default function SignUpPage() {
  const { student, signUp, signOut, refresh } = useStudent()
  const [form, setForm] = useState({ fullName: '', email: '', campusId: '', regNumber: '', file: null, preview: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [signedUp, setSignedUp] = useState(false)
  const fileInputRef = useRef(null)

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
    return <ExistingStudent student={student} signOut={signOut} onDone={() => setSignedUp(false)} />
  }

  const selectedCampus = CAMPUSES.find((c) => c.id === form.campusId)

  function pickFile(file) {
    setError(null)
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(file.type)) {
      setError('Please upload your Student ID as a JPG, PNG or WebP photo.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('That photo is too large — please keep it under 5 MB.')
      return
    }
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }))
  }

  async function uploadIdCard(file) {
    const ownerKey = getOwnerKey()
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `${ownerKey}/id-card.${ext}`
    const { error: upErr } = await supabase.storage.from('wardrobe').upload(path, file, {
      contentType: file.type,
      upsert: true,
    })
    if (upErr) throw upErr
    const { data } = await supabase.storage.from('wardrobe').createSignedUrl(path, 60 * 60)
    if (!data?.signedUrl) throw new Error('Could not read the uploaded ID card. Please try again.')
    return path
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!form.campusId) {
      setError('Please select your university to continue.')
      return
    }
    if (!form.regNumber.trim()) {
      setError('Please enter your university registration / roll number.')
      return
    }
    if (!form.file) {
      setError('Please upload a photo of your Student ID card — it unlocks the trust badge on your listings.')
      return
    }
    setBusy(true)
    try {
      const idPath = await uploadIdCard(form.file)
      await signUp({ ...form, idCardPath: idPath })
      setSignedUp(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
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
          ClosetAI is exclusive to students at 12 universities across Taxila & Islamabad. Verify with your roll number
          and Student ID card to unlock your wardrobe, AI styling, and the trusted rental marketplace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-sm space-y-5 animate-fade-up">
        <div className="grid md:grid-cols-2 gap-5">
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

        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1.5">Registration / Roll number</label>
          <input
            type="text"
            required
            placeholder="e.g. 21-HE-078 or FA21-BEE-045"
            value={form.regNumber}
            onChange={(e) => setForm({ ...form, regNumber: e.target.value })}
            className="w-full px-4 py-3 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none transition"
          />
          <p className="text-xs text-stone-400 mt-1.5">Shown as your verified student number on listings.</p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1.5">Student ID card photo</label>
          <input
            ref={fileInputRef}
            type="file"
            accept={ID_ACCEPT}
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-stone-300 rounded-2xl p-4 hover:border-brand-400 hover:bg-brand-50/50 transition-colors group"
          >
            {form.preview ? (
              <img src={form.preview} alt="Student ID" className="w-full h-40 object-cover rounded-xl" />
            ) : (
              <div className="py-6 text-center">
                <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">🪪</div>
                <p className="text-sm font-semibold text-stone-700">Tap to upload your ID card</p>
                <p className="text-xs text-stone-400 mt-1">Camera or gallery · JPG, PNG, WebP · up to 5 MB</p>
              </div>
            )}
          </button>
          {form.preview && (
            <button
              type="button"
              onClick={() => {
                setForm((f) => ({ ...f, file: null, preview: '' }))
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
              className="text-xs text-stone-400 hover:text-red-600 mt-2 transition-colors"
            >
              Choose a different photo
            </button>
          )}
          <p className="text-xs text-stone-400 mt-2 leading-relaxed">
            Your ID is stored privately and only used to issue the “Verified Student ID” badge on your listings. It is
            never shown publicly.
          </p>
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

function ExistingStudent({ student, signOut, onDone }) {
  const [updating, setUpdating] = useState(false)

  async function completeVerification() {
    setUpdating(true)
    const missingReg = !student.reg_number
    const missingCard = !student.id_card_url
    if (missingReg || missingCard) {
      // Let them add it now through a compact prompt flow.
      const reg = missingReg ? window.prompt('Enter your university registration / roll number:') : null
      if (missingReg && !reg) {
        setUpdating(false)
        return
      }
      if (missingReg) {
        await supabase.from('students').update({ reg_number: reg.trim() }).eq('id', student.id)
      }
      if (missingCard) {
        alert('Please re-sign-up with your Student ID card photo to complete verification.')
        signOut()
        onDone()
        setUpdating(false)
        return
      }
      await refresh()
    }
    setUpdating(false)
  }

  const verified = Boolean(student.reg_number && student.id_card_url)

  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center animate-fade-up">
      <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-brand-100 grid place-items-center text-3xl">
        {verified ? '🪪' : '⏳'}
      </div>
      <h1 className="font-display text-3xl font-bold mb-3">
        {verified ? "You're fully verified" : 'One step left'}
      </h1>
      <p className="text-stone-500 mb-2 leading-relaxed">
        {student.full_name} · {student.campus_name}
      </p>
      {student.reg_number && <p className="text-sm text-stone-500 mb-2">Roll no: {student.reg_number}</p>}
      <p className="text-stone-500 mb-8 text-sm">
        {verified
          ? 'Your Verified Student ID badge will appear on all your listings.'
          : 'Add your registration number and ID card photo to earn the trust badge.'}
      </p>
      <div className="flex gap-3 justify-center flex-wrap">
        {!verified && (
          <button
            onClick={completeVerification}
            disabled={updating}
            className="px-6 py-3 bg-brand-600 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors disabled:opacity-50"
          >
            {updating ? 'Saving…' : 'Complete verification'}
          </button>
        )}
        <a
          href="/wardrobe"
          className="px-6 py-3 bg-stone-900 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors"
        >
          Open my wardrobe
        </a>
        <button
          onClick={() => {
            signOut()
            onDone()
          }}
          className="px-6 py-3 border border-stone-300 rounded-full font-semibold hover:border-stone-900 transition-colors"
        >
          Sign up a different student
        </button>
      </div>
    </div>
  )
}
