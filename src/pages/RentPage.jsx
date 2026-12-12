import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import { divIcon } from 'leaflet'
import { supabase } from '../lib/supabase'
import { CAMPUSES } from '../lib/campuses'
import { haversineKm, formatKm, formatPKR } from '../lib/geo'
import { useStudent } from '../lib/student-context'

const CATEGORY_BADGES = {
  tops: 'bg-sky-100 text-sky-700',
  bottoms: 'bg-emerald-100 text-emerald-700',
  outerwear: 'bg-amber-100 text-amber-700',
  footwear: 'bg-rose-100 text-rose-700',
}

function pinIcon(color) {
  return divIcon({
    className: 'closetai-pin',
    html: `<span style="display:block;width:16px;height:16px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 17],
    popupAnchor: [0, -14],
  })
}

const CAMPUS_PIN = pinIcon('#1f7355')
const REQUEST_PIN = pinIcon('#e2751f')
const ME_PIN = divIcon({
  className: 'closetai-pin',
  html: `<span style="display:block;width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid white;box-shadow:0 0 0 6px rgba(37,99,235,.25)"></span>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

function Recenter({ lat, lng, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (lat != null) map.flyTo([lat, lng], zoom || 12, { duration: 1.2 })
  }, [lat, lng])
  return null
}

export default function RentPage() {
  const { student } = useStudent()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [origin, setOrigin] = useState(student ? { lat: student.lat, lng: student.lng, label: student.campus_name, source: 'campus' } : null)
  const [geoStatus, setGeoStatus] = useState('idle') // idle | locating | granted | denied
  const [cityFilter, setCityFilter] = useState('All')
  const [posting, setPosting] = useState(false)
  const [form, setForm] = useState({ student_name: '', item_needed: '', category: 'tops', campus_id: student?.campus_id || '', rent_per_day_pkr: '', duration_days: '', note: '' })
  const [formError, setFormError] = useState(null)
  const [offerFor, setOfferFor] = useState(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data, error } = await supabase.from('rental_requests').select('*').order('created_at', { ascending: false })
    if (!error) setRequests(data || [])
    setLoading(false)
  }

  function detectLocation() {
    if (!('geolocation' in navigator)) {
      setGeoStatus('denied')
      return
    }
    setGeoStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'My live location', source: 'gps' })
        setGeoStatus('granted')
      },
      () => setGeoStatus('denied'),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  function setCampusOrigin(campusId) {
    const c = CAMPUSES.find((x) => x.id === campusId)
    if (c) setOrigin({ lat: c.lat, lng: c.lng, label: c.fullName, source: 'campus' })
  }

  async function handlePost(e) {
    e.preventDefault()
    setFormError(null)
    const campus = CAMPUSES.find((c) => c.id === form.campus_id)
    if (!campus) {
      setFormError('Pick your campus so renters can find you.')
      return
    }
    if (Number(form.rent_per_day_pkr) <= 0 || Number(form.duration_days) <= 0) {
      setFormError('Rent per day and duration must be positive numbers.')
      return
    }
    const name = form.student_name.trim() || student?.full_name || 'Anonymous Student'
    const { data, error } = await supabase
      .from('rental_requests')
      .insert({
        student_name: name,
        campus_id: campus.id,
        campus_name: campus.fullName,
        item_needed: form.item_needed.trim(),
        category: form.category,
        rent_per_day_pkr: Math.round(Number(form.rent_per_day_pkr)),
        duration_days: Math.round(Number(form.duration_days)),
        note: form.note.trim() || null,
      })
      .select()
      .single()
    if (error) {
      setFormError(error.message)
      return
    }
    setRequests((prev) => [data, ...prev])
    setForm({ student_name: '', item_needed: '', category: 'tops', campus_id: form.campus_id, rent_per_day_pkr: '', duration_days: '', note: '' })
    setPosting(false)
  }

  const filtered = cityFilter === 'All' ? requests : requests.filter((r) => CAMPUSES.find((c) => c.id === r.campus_id)?.short === cityFilter)

  const distanceOf = (lat, lng) => (origin ? haversineKm(origin.lat, origin.lng, lat, lng) : null)

  const sorted = useMemo(() => {
    if (!origin) return filtered
    return [...filtered].sort((a, b) => {
      const ca = CAMPUSES.find((c) => c.id === a.campus_id)
      const cb = CAMPUSES.find((c) => c.id === b.campus_id)
      return distanceOf(ca.lat, ca.lng) - distanceOf(cb.lat, cb.lng)
    })
  }, [filtered, origin])

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <header className="mb-8 animate-fade-up">
        <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">Rent & Earn Marketplace</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">Borrow a look. Lend yours. Earn.</h1>
        <p className="text-stone-500 leading-relaxed max-w-2xl">
          Students across Taxila & Islamabad post what they need and what they can lend. Distances are calculated live
          from your location so you always know how close the swap is.
        </p>
      </header>

      <section className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden mb-10 animate-fade-up">
        <div className="p-5 md:p-6 flex flex-wrap items-center gap-3 justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">Live Campus Map</h2>
            <p className="text-sm text-stone-500">
              {origin ? (
                <>
                  Distances from <span className="font-semibold text-stone-700">{origin.label}</span>
                  {origin.source === 'gps' && <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">GPS</span>}
                </>
              ) : (
                'Detect your location or pick a campus to see distances.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              onChange={(e) => setCampusOrigin(e.target.value)}
              value=""
              className="px-4 py-2.5 rounded-full border border-stone-300 bg-white text-sm font-semibold focus:ring-2 focus:ring-brand-400 outline-none"
            >
              <option value="" disabled>Use my campus…</option>
              {CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}</option>
              ))}
            </select>
            <button
              onClick={detectLocation}
              className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              {geoStatus === 'locating' ? (
                <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Locating…</>
              ) : (
                <>📍 Detect My Live Location</>
              )}
            </button>
          </div>
        </div>
        {geoStatus === 'denied' && (
          <p className="px-6 pb-3 text-sm text-amber-700 bg-amber-50 border-t border-amber-100 py-3">
            Location permission was blocked. You can pick a campus instead — distances will be calculated from there.
          </p>
        )}
        <div className="px-5 md:px-6 pb-6">
          <MapContainer
            center={[33.7, 72.98]}
            zoom={10}
            scrollWheelZoom={false}
            className="h-[420px] w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {origin && <Recenter lat={origin.lat} lng={origin.lng} zoom={origin.source === 'gps' ? 12 : 11} />}
            {origin && (
              <>
                <Marker position={[origin.lat, origin.lng]} icon={ME_PIN}>
                  <Popup>
                    <strong>{origin.label}</strong>
                    <br />
                    Distances on this page are measured from here.
                  </Popup>
                </Marker>
                <Circle center={[origin.lat, origin.lng]} radius={4000} pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.06, weight: 1 }} />
              </>
            )}
            {CAMPUSES.map((c) => (
              <Marker key={c.id} position={[c.lat, c.lng]} icon={CAMPUS_PIN}>
                <Popup>
                  <strong>{c.fullName}</strong>
                  <br />
                  {origin ? (
                    <span className="font-bold text-brand-700">{formatKm(distanceOf(c.lat, c.lng))} away</span>
                  ) : (
                    <span>{c.city}</span>
                  )}
                </Popup>
              </Marker>
            ))}
            {filtered.map((r) => {
              const c = CAMPUSES.find((x) => x.id === r.campus_id)
              if (!c) return null
              return (
                <Marker key={r.id} position={[c.lat, c.lng]} icon={REQUEST_PIN}>
                  <Popup>
                    <strong>{r.student_name}</strong> · {c.name}
                    <br />
                    {r.item_needed}
                    <br />
                    <span className="font-bold">{formatPKR(r.rent_per_day_pkr)}/day</span> · {r.duration_days} days
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-stone-500">
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-brand-600 inline-block" /> University</span>
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-accent-500 inline-block" /> Rental request</span>
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> You</span>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {['All', 'Taxila', 'Islamabad'].map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                cityFilter === city ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
              }`}
            >
              {city === 'All' ? 'All campuses' : city}
            </button>
          ))}
        </div>
        <button
          onClick={() => setPosting((p) => !p)}
          className="px-5 py-2.5 rounded-full bg-accent-500 text-white text-sm font-bold hover:bg-accent-600 transition-colors"
        >
          {posting ? 'Close form' : '+ Post a request'}
        </button>
      </div>

      {posting && (
        <form onSubmit={handlePost} className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm mb-8 animate-fade-up grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your name</label>
            <input
              type="text"
              placeholder={student?.full_name || 'e.g. Hamza Tariq'}
              value={form.student_name}
              onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your campus</label>
            <select
              required
              value={form.campus_id}
              onChange={(e) => setForm({ ...form, campus_id: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 bg-white focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
            >
              <option value="" disabled>Select campus…</option>
              {CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">What outfit do you need?</label>
            <input
              type="text"
              required
              placeholder="Navy blazer for convocation, size L"
              value={form.item_needed}
              onChange={(e) => setForm({ ...form, item_needed: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 bg-white focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
            >
              <option value="tops">Tops</option>
              <option value="bottoms">Bottoms</option>
              <option value="outerwear">Outerwear</option>
              <option value="footwear">Footwear</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Rent / day (PKR)</label>
              <input
                type="number"
                required
                min="1"
                placeholder="400"
                value={form.rent_per_day_pkr}
                onChange={(e) => setForm({ ...form, rent_per_day_pkr: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Duration (days)</label>
              <input
                type="number"
                required
                min="1"
                placeholder="3"
                value={form.duration_days}
                onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Note (optional)</label>
            <textarea
              rows="2"
              placeholder="Event date, sizes, pickup details…"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
            />
          </div>
          {formError && <p className="md:col-span-2 text-red-600 text-sm">{formError}</p>}
          <button
            type="submit"
            className="md:col-span-2 py-3 rounded-2xl bg-accent-500 text-white font-bold hover:bg-accent-600 transition-colors"
          >
            Post request
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-stone-400">Loading requests…</p>
      ) : sorted.length === 0 ? (
        <div className="border-2 border-dashed border-stone-300 rounded-3xl p-12 text-center">
          <div className="text-4xl mb-3">🧳</div>
          <h3 className="font-display text-xl font-bold mb-2">No requests here yet</h3>
          <p className="text-stone-500 text-sm">Be the first to post what you're looking for.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {sorted.map((r, idx) => (
            <RequestCard key={r.id} request={r} idx={idx} distance={distanceOf(CAMPUSES.find((c) => c.id === r.campus_id)?.lat, CAMPUSES.find((c) => c.id === r.campus_id)?.lng)} onOffer={() => setOfferFor(r)} />
          ))}
        </div>
      )}

      {offerFor && <OfferModal request={offerFor} onClose={() => setOfferFor(null)} />}
    </div>
  )
}

function RequestCard({ request: r, idx, distance, onOffer }) {
  const badge = CATEGORY_BADGES[r.category] || 'bg-stone-100 text-stone-600'
  const total = r.rent_per_day_pkr * r.duration_days
  return (
    <div
      className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 animate-fade-up flex flex-col gap-3"
      style={{ animationDelay: `${Math.min(idx, 8) * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-8 h-8 rounded-full bg-brand-600 text-white grid place-items-center text-xs font-bold">
              {r.student_name.slice(0, 1)}
            </span>
            <div>
              <h3 className="font-bold leading-tight">{r.student_name}</h3>
              <p className="text-xs text-stone-400">📍 {r.campus_name}</p>
            </div>
          </div>
        </div>
        {distance != null && (
          <span className="shrink-0 text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">{formatKm(distance)} away</span>
        )}
      </div>
      <p className="font-medium leading-snug">{r.item_needed}</p>
      {r.note && <p className="text-sm text-stone-500 leading-relaxed">{r.note}</p>}
      <div className="flex flex-wrap gap-2 text-xs">
        <span className={`px-2.5 py-1 rounded-full font-bold capitalize ${badge}`}>{r.category}</span>
        <span className="px-2.5 py-1 rounded-full font-bold bg-stone-100 text-stone-600">{r.duration_days} days</span>
        <span className="px-2.5 py-1 rounded-full font-bold bg-accent-50 text-accent-700">{formatPKR(r.rent_per_day_pkr)}/day</span>
      </div>
      <div className="flex items-center justify-between mt-1 pt-3 border-t border-stone-100">
        <span className="text-sm text-stone-500">Total ≈ <span className="font-bold text-stone-900">{formatPKR(total)}</span></span>
        <button
          onClick={onOffer}
          className="px-4 py-2 rounded-full bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors"
        >
          Offer Outfit & Earn
        </button>
      </div>
    </div>
  )
}

function OfferModal({ request, onClose }) {
  const [form, setForm] = useState({ lender_name: '', contact: '', message: '' })
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.from('rental_offers').insert({
      request_id: request.id,
      lender_name: form.lender_name.trim(),
      contact: form.contact.trim(),
      message: form.message.trim() || null,
    })
    setBusy(false)
    if (err) setError(err.message)
    else setSaved(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4 animate-fade-in" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {saved ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-brand-100 grid place-items-center text-2xl">🤝</div>
            <h3 className="font-display text-xl font-bold mb-2">Offer sent!</h3>
            <p className="text-stone-500 text-sm mb-6">
              {request.student_name} will see your contact info and reach out about the lend.
            </p>
            <button onClick={onClose} className="px-6 py-3 bg-stone-900 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-display text-xl font-bold">Offer your outfit</h3>
                <p className="text-sm text-stone-500">to {request.student_name} · {request.item_needed}</p>
              </div>
              <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-900" aria-label="Close">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sara Ahmed"
                  value={form.lender_name}
                  onChange={(e) => setForm({ ...form, lender_name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Contact info</label>
                <input
                  type="text"
                  required
                  placeholder="WhatsApp number or email"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Message (optional)</label>
                <textarea
                  rows="2"
                  placeholder="I have exactly that in size M — happy to lend it!"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                />
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-2xl bg-accent-500 text-white font-bold hover:bg-accent-600 transition-colors disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Send offer'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
