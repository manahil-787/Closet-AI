import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import { divIcon } from 'leaflet'
import { supabase, getOwnerKey } from '../lib/supabase'
import { CAMPUSES } from '../lib/campuses'
import { haversineKm, formatKm, formatPKR } from '../lib/geo'
import { useStudent } from '../lib/student-context'

const CATEGORY_BADGES = {
  tops: 'bg-sky-100 text-sky-700',
  bottoms: 'bg-emerald-100 text-emerald-700',
  outerwear: 'bg-amber-100 text-amber-700',
  footwear: 'bg-rose-100 text-rose-700',
  jewellery: 'bg-purple-100 text-purple-700',
}

const HANDOVER_POINTS = ['University Main Gate', 'Student Cafe', 'Library Entrance', 'Admin Block', 'Sports Complex', 'Department Lobby']
const STATUS_FLOW = ['requested', 'handed_over', 'returned']
const STATUS_META = {
  requested: { label: 'Requested', emoji: '⏳', next: 'Handed Over' },
  handed_over: { label: 'Handed Over', emoji: '🤝', next: 'Returned & Deposit Refunded' },
  returned: { label: 'Returned & Deposit Refunded', emoji: '✅', next: null },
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
  const [geoStatus, setGeoStatus] = useState('idle')
  const [cityFilter, setCityFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('all')
  const [posting, setPosting] = useState(false)
  const [chatFor, setChatFor] = useState(null)
  const [formError, setFormError] = useState(null)
  const [form, setForm] = useState({
    student_name: '',
    item_needed: '',
    category: 'tops',
    campus_id: student?.campus_id || '',
    listing_type: 'rent',
    rent_per_day_pkr: '',
    sale_price_pkr: '',
    deposit_pkr: '',
    duration_days: '',
    handover_point: HANDOVER_POINTS[0],
    note: '',
  })

  const verified = Boolean(student?.reg_number && student?.id_card_url)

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
    const isRent = form.listing_type === 'rent'
    const price = Number(isRent ? form.rent_per_day_pkr : form.sale_price_pkr)
    if (price <= 0) {
      setFormError(isRent ? 'Rent per day must be a positive number.' : 'Sale price must be a positive number.')
      return
    }
    if (isRent && Number(form.duration_days) <= 0) {
      setFormError('Duration must be at least 1 day.')
      return
    }
    const name = form.student_name.trim() || student?.full_name || 'Anonymous Student'
    const payload = {
      student_name: name,
      campus_id: campus.id,
      campus_name: campus.fullName,
      item_needed: form.item_needed.trim(),
      category: form.category,
      listing_type: form.listing_type,
      rent_per_day_pkr: isRent ? Math.round(price) : null,
      sale_price_pkr: isRent ? null : Math.round(price),
      deposit_pkr: isRent ? Math.max(0, Math.round(Number(form.deposit_pkr) || 0)) : null,
      duration_days: isRent ? Math.round(Number(form.duration_days)) : null,
      handover_point: form.handover_point,
      note: form.note.trim() || null,
      poster_verified: verified,
      owner_key: getOwnerKey(),
    }
    const { data, error } = await supabase.from('rental_requests').insert(payload).select().single()
    if (error) {
      setFormError(error.message)
      return
    }
    setRequests((prev) => [data, ...prev])
    setForm((f) => ({ ...f, student_name: '', item_needed: '', rent_per_day_pkr: '', sale_price_pkr: '', deposit_pkr: '', duration_days: '', note: '' }))
    setPosting(false)
  }

  async function advanceStatus(r) {
    const next = STATUS_FLOW[STATUS_FLOW.indexOf(r.status) + 1]
    if (!next) return
    const { data, error } = await supabase.from('rental_requests').update({ status: next }).eq('id', r.id).select().single()
    if (!error && data) setRequests((prev) => prev.map((x) => (x.id === r.id ? data : x)))
  }

  const filtered = useMemo(() => {
    let out = requests
    if (cityFilter !== 'All') out = out.filter((r) => CAMPUSES.find((c) => c.id === r.campus_id)?.short === cityFilter)
    if (typeFilter !== 'all') out = out.filter((r) => r.listing_type === typeFilter)
    return out
  }, [requests, cityFilter, typeFilter])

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
        <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">Rent, Sale & Earn Marketplace</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">Borrow a look. Sell pre-loved. Earn.</h1>
        <p className="text-stone-500 leading-relaxed max-w-2xl">
          Verified students across Taxila & Islamabad rent outfits by the day or sell pre-loved pieces — with security
          deposits, safe campus handover points and in-app chat. No phone numbers needed.
        </p>
      </header>

      {!verified && (
        <div className="mb-8 bg-amber-50 border border-amber-200 rounded-3xl p-5 text-amber-800 text-sm leading-relaxed animate-fade-up">
          <span className="font-bold">Finish campus verification</span> — add your registration number and Student ID
          card photo on the Sign-Up page to get the “Verified Student ID” badge on your listings.
        </div>
      )}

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
          <p className="px-6 text-sm text-amber-700 bg-amber-50 border-t border-amber-100 py-3">
            Location permission was blocked. You can pick a campus instead — distances will be calculated from there.
          </p>
        )}
        <div className="px-5 md:px-6 pb-6">
          <MapContainer center={[33.7, 72.98]} zoom={10} scrollWheelZoom={false} className="h-[420px] w-full">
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
                    <strong>{r.student_name}</strong> {r.poster_verified && '✅'} · {c.name}
                    <br />
                    {r.item_needed}
                    <br />
                    {r.listing_type === 'rent' ? (
                      <span className="font-bold">{formatPKR(r.rent_per_day_pkr)}/day</span>
                    ) : (
                      <span className="font-bold">{formatPKR(r.sale_price_pkr)} · for sale</span>
                    )}
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-stone-500">
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-brand-600 inline-block" /> University</span>
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-accent-500 inline-block" /> Listing</span>
            <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> You</span>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'All listings' },
            { key: 'rent', label: 'For Rent' },
            { key: 'sale', label: 'For Sale' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTypeFilter(t.key)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                typeFilter === t.key ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
              }`}
            >
              {t.label}
            </button>
          ))}
          <span className="w-px bg-stone-200 mx-1" />
          {['All', 'Taxila', 'Islamabad'].map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                cityFilter === city ? 'bg-brand-600 text-white' : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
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
          {posting ? 'Close form' : '+ Post a listing'}
        </button>
      </div>

      {posting && (
        <form onSubmit={handlePost} className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm mb-8 animate-fade-up space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'rent', label: 'For Rent (Per Day)', emoji: '🔁' },
              { key: 'sale', label: 'For Sale (Pre-loved)', emoji: '🏷️' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setForm({ ...form, listing_type: t.key })}
                className={`px-4 py-3 rounded-2xl text-sm font-bold border-2 transition-colors ${
                  form.listing_type === t.key ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-stone-200 text-stone-500 hover:border-stone-300'
                }`}
              >
                {t.emoji} {t.label}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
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
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">What item are you listing?</label>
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
                <option value="jewellery">Jewellery</option>
              </select>
            </div>
            {form.listing_type === 'rent' ? (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">Rent / day</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="400"
                    value={form.rent_per_day_pkr}
                    onChange={(e) => setForm({ ...form, rent_per_day_pkr: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">Days</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="3"
                    value={form.duration_days}
                    onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">Deposit</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="1000"
                    value={form.deposit_pkr}
                    onChange={(e) => setForm({ ...form, deposit_pkr: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Sale price (PKR)</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="2500"
                  value={form.sale_price_pkr}
                  onChange={(e) => setForm({ ...form, sale_price_pkr: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
                />
              </div>
            )}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Safe Campus Handover Point</label>
              <select
                value={form.handover_point}
                onChange={(e) => setForm({ ...form, handover_point: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 bg-white focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
              >
                {HANDOVER_POINTS.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Note (optional)</label>
              <textarea
                rows="2"
                placeholder="Condition, sizes, best meeting times…"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
              />
            </div>
          </div>
          {formError && <p className="text-red-600 text-sm">{formError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-accent-500 text-white font-bold hover:bg-accent-600 transition-colors"
          >
            Post listing
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-stone-400">Loading listings…</p>
      ) : sorted.length === 0 ? (
        <div className="border-2 border-dashed border-stone-300 rounded-3xl p-12 text-center">
          <div className="text-4xl mb-3">🧳</div>
          <h3 className="font-display text-xl font-bold mb-2">No listings here yet</h3>
          <p className="text-stone-500 text-sm">Be the first to post what you're renting or selling.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {sorted.map((r, idx) => (
            <RequestCard
              key={r.id}
              request={r}
              idx={idx}
              distance={distanceOf(CAMPUSES.find((c) => c.id === r.campus_id)?.lat, CAMPUSES.find((c) => c.id === r.campus_id)?.lng)}
              onChat={() => setChatFor(r)}
              onAdvance={() => advanceStatus(r)}
              canAdvance={r.owner_key === getOwnerKey() || r.student_name === student?.full_name}
            />
          ))}
        </div>
      )}

      {chatFor && <ChatModal request={chatFor} me={student} onClose={() => setChatFor(null)} />}
    </div>
  )
}

function StatusTracker({ status, onAdvance, canAdvance }) {
  const meta = STATUS_META[status] || STATUS_META.requested
  const stepIndex = STATUS_FLOW.indexOf(status)
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {STATUS_FLOW.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold ${
              i <= stepIndex ? 'bg-brand-600 text-white' : 'bg-stone-200 text-stone-400'
            }`}
          >
            {i < stepIndex ? '✓' : i + 1}
          </span>
          {i < STATUS_FLOW.length - 1 && <span className={`w-4 h-0.5 ${i < stepIndex ? 'bg-brand-600' : 'bg-stone-200'}`} />}
        </div>
      ))}
      <span className="text-xs font-bold text-stone-600 ml-1">{meta.label}</span>
      {canAdvance && meta.next && status !== 'returned' && (
        <button
          onClick={onAdvance}
          className="text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1 rounded-full transition-colors"
        >
          → Mark {meta.next}
        </button>
      )}
    </div>
  )
}

function RequestCard({ request: r, idx, distance, onChat, onAdvance, canAdvance }) {
  const badge = CATEGORY_BADGES[r.category] || 'bg-stone-100 text-stone-600'
  const isRent = r.listing_type !== 'sale'
  const total = isRent ? r.rent_per_day_pkr * (r.duration_days || 0) : r.sale_price_pkr
  return (
    <div
      className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 animate-fade-up flex flex-col gap-3"
      style={{ animationDelay: `${Math.min(idx, 8) * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-full bg-brand-600 text-white grid place-items-center text-sm font-bold">
            {r.student_name.slice(0, 1)}
          </span>
          <div>
            <h3 className="font-bold leading-tight flex items-center gap-1.5">
              {r.student_name}
              {r.poster_verified && (
                <span className="text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200 px-2 py-0.5 rounded-full" title="Campus-verified with Student ID">
                  🪪 Verified Student ID
                </span>
              )}
            </h3>
            <p className="text-xs text-stone-400">📍 {r.campus_name}</p>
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
        {isRent ? (
          <>
            <span className="px-2.5 py-1 rounded-full font-bold bg-stone-100 text-stone-600">{r.duration_days} days</span>
            <span className="px-2.5 py-1 rounded-full font-bold bg-accent-50 text-accent-700">{formatPKR(r.rent_per_day_pkr)}/day</span>
            {r.deposit_pkr > 0 && (
              <span className="px-2.5 py-1 rounded-full font-bold bg-teal-50 text-teal-700">🔒 Deposit {formatPKR(r.deposit_pkr)}</span>
            )}
          </>
        ) : (
          <span className="px-2.5 py-1 rounded-full font-bold bg-violet-50 text-violet-700">🏷️ For sale · {formatPKR(r.sale_price_pkr)}</span>
        )}
        {r.handover_point && (
          <span className="px-2.5 py-1 rounded-full font-bold bg-indigo-50 text-indigo-700">📌 {r.handover_point}</span>
        )}
      </div>

      {isRent && <StatusTracker status={r.status} onAdvance={onAdvance} canAdvance={canAdvance} />}

      <div className="flex items-center justify-between mt-1 pt-3 border-t border-stone-100">
        <span className="text-sm text-stone-500">
          {isRent ? 'Total ≈ ' : 'Asking '}
          <span className="font-bold text-stone-900">{formatPKR(total)}</span>
        </span>
        <button
          onClick={onChat}
          className="px-4 py-2 rounded-full bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors"
        >
          💬 {isRent ? 'Offer Outfit & Earn' : 'Message Student'}
        </button>
      </div>
    </div>
  )
}

function ChatModal({ request, me, onClose }) {
  const [messages, setMessages] = useState([])
  const [body, setBody] = useState('')
  const [name, setName] = useState(me?.full_name || '')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let channel
    async function subscribe() {
      const { data } = await supabase.from('chat_messages').select('*').eq('request_id', request.id).order('created_at')
      if (data) setMessages(data)
      channel = supabase
        .channel(`chat-${request.id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `request_id=eq.${request.id}` },
          (payload) => setMessages((prev) => [...prev.filter((m) => m.id !== payload.new.id), payload.new])
        )
        .subscribe()
    }
    subscribe()
    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [request.id])

  async function send(e) {
    e.preventDefault()
    if (!body.trim() || !name.trim()) return
    setSending(true)
    setError(null)
    const { error: err } = await supabase.from('chat_messages').insert({
      request_id: request.id,
      sender_key: getOwnerKey(),
      sender_name: name.trim(),
      body: body.trim(),
    })
    if (err) setError('Message could not be sent. Please try again.')
    else setBody('')
    setSending(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4 animate-fade-in" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-scale-in flex flex-col"
        style={{ maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-stone-100 flex items-start justify-between">
          <div>
            <h3 className="font-display text-lg font-bold leading-tight">💬 {request.student_name}</h3>
            <p className="text-sm text-stone-500">{request.item_needed}</p>
            <p className="text-xs text-stone-400 mt-0.5">
              {request.campus_name}
              {request.handover_point ? ` · ${request.handover_point}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-900" aria-label="Close chat">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-stone-50" style={{ minHeight: 220 }}>
          {messages.length === 0 && (
            <p className="text-center text-sm text-stone-400 pt-8">
              Say salaam and agree on size, handover time and meeting spot — all without sharing phone numbers.
            </p>
          )}
          {messages.map((m) => {
            const mine = m.sender_key === getOwnerKey()
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    mine ? 'bg-brand-600 text-white rounded-br-sm' : 'bg-white border border-stone-200 text-stone-800 rounded-bl-sm'
                  }`}
                >
                  {!mine && <p className="text-[11px] font-bold text-brand-700 mb-0.5">{m.sender_name}</p>}
                  {m.body}
                </div>
              </div>
            )
          })}
        </div>

        <form onSubmit={send} className="p-4 border-t border-stone-100 flex gap-2 items-center">
          {!me && (
            <input
              type="text"
              required
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-32 px-3 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm shrink-0"
            />
          )}
          <input
            type="text"
            required
            placeholder="Type a message…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 outline-none transition text-sm"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 rounded-2xl bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors disabled:opacity-50 shrink-0"
          >
            Send
          </button>
        </form>
        {error && <p className="px-4 pb-3 text-xs text-red-600">{error}</p>}
      </div>
    </div>
  )
}
