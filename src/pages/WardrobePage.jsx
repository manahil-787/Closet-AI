import { useEffect, useRef, useState } from 'react'
import { supabase, getOwnerKey } from '../lib/supabase'
import { useStudent } from '../lib/student-context'

export const CATEGORIES = ['tops', 'bottoms', 'outerwear', 'footwear', 'jewellery']
export const CATEGORY_META = {
  tops: { label: 'Tops', emoji: '👕', badge: 'bg-sky-100 text-sky-700' },
  bottoms: { label: 'Bottoms', emoji: '👖', badge: 'bg-emerald-100 text-emerald-700' },
  outerwear: { label: 'Outerwear', emoji: '🧥', badge: 'bg-amber-100 text-amber-700' },
  footwear: { label: 'Footwear', emoji: '👟', badge: 'bg-rose-100 text-rose-700' },
  jewellery: { label: 'Jewellery', emoji: '💎', badge: 'bg-purple-100 text-purple-700' },
}

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']

export default function WardrobePage() {
  const { student } = useStudent()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState({ name: '', category: 'tops', file: null, preview: '' })
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      const { data, error: err } = await supabase
        .from('wardrobe_items')
        .select('*')
        .eq('student_id', student.id)
        .order('created_at', { ascending: false })
      if (!cancelled) {
        if (err) setError(err.message)
        else setItems(data || [])
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [student.id])

  function pickFile(file) {
    setError(null)
    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please choose a JPG, PNG or WebP photo.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('That photo is too large — please keep it under 5 MB.')
      return
    }
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }))
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!form.file || !form.name.trim()) return
    setSaving(true)
    setError(null)
    try {
      const ownerKey = getOwnerKey()
      const ext = form.file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${ownerKey}/${crypto.randomUUID()}.${ext}`
      const { error: upErr } = await supabase.storage.from('wardrobe').upload(path, form.file, {
        contentType: form.file.type,
        upsert: false,
      })
      if (upErr) throw upErr

      const { data: urlData } = supabase.storage.from('wardrobe').getPublicUrl(path)
      const image_url = urlData?.publicUrl
      if (!image_url) throw new Error('Could not get the photo link after upload.')

      const { data, error: insErr } = await supabase
        .from('wardrobe_items')
        .insert({
          student_id: student.id,
          category: form.category,
          name: form.name.trim(),
          image_url,
        })
        .select()
        .single()
      if (insErr) throw insErr

      setItems((prev) => [data, ...prev])
      setForm({ name: '', category: form.category, file: null, preview: '' })
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      setError(err.message || 'Something went wrong while adding the item.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    const { error: err } = await supabase.from('wardrobe_items').delete().eq('id', id)
    if (err) setError(err.message)
    else setItems((prev) => prev.filter((i) => i.id !== id))
  }

  const shown = filter === 'all' ? items : items.filter((i) => i.category === filter)

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <header className="mb-8 animate-fade-up">
        <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">Digital Wardrobe</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">Your closet, in your pocket</h1>
        <p className="text-stone-500 leading-relaxed max-w-2xl">
          Upload photos of what you own — ClosetAI builds outfits from them and lists anything you're ready to lend.{' '}
          <span className="text-stone-700 font-medium">
            Signed in as {student.full_name} · {student.campus_name}.
          </span>
        </p>
      </header>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
          <CategoryFilter filter={filter} setFilter={setFilter} />
          {loading ? (
            <p className="text-stone-400 mt-8">Loading your closet…</p>
          ) : shown.length === 0 ? (
            <EmptyState filter={filter} />
          ) : (
            <div className="grid sm:grid-cols-2 gap-5 mt-6">
              {shown.map((item, idx) => (
                <ItemCard key={item.id} item={item} idx={idx} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-24">
          <form
            onSubmit={handleUpload}
            className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm animate-fade-up"
          >
            <h2 className="font-display text-xl font-bold mb-4">Add an item</h2>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-stone-300 rounded-2xl p-4 mb-4 hover:border-brand-400 hover:bg-brand-50/50 transition-colors group"
            >
              {form.preview ? (
                <img src={form.preview} alt="Selected" className="w-full h-44 object-cover rounded-xl" />
              ) : (
                <div className="py-6 text-center">
                  <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">📷</div>
                  <p className="text-sm font-semibold text-stone-700">Tap to add a photo</p>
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
                className="text-xs text-stone-400 hover:text-red-600 mb-4 transition-colors"
              >
                Choose a different photo
              </button>
            )}

            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Item name</label>
            <input
              type="text"
              required
              placeholder="Oxford blue shirt"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-300 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none transition text-sm mb-4"
            />
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Category</label>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, category: c })}
                  className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    form.category === c ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={saving || !form.file}
              className="w-full py-3 rounded-2xl bg-stone-900 text-white font-semibold hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Uploading…' : 'Add to wardrobe'}
            </button>
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
          </form>
        </aside>
      </div>
    </div>
  )
}

function CategoryFilter({ filter, setFilter }) {
  const tabs = [{ key: 'all', label: 'All', emoji: '✨' }, ...CATEGORIES.map((c) => ({ key: c, ...CATEGORY_META[c] }))]
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => setFilter(t.key)}
          className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
            filter === t.key ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
          }`}
        >
          {t.emoji} {t.label}
        </button>
      ))}
    </div>
  )
}

function EmptyState({ filter }) {
  return (
    <div className="mt-6 border-2 border-dashed border-stone-300 rounded-3xl p-12 text-center">
      <div className="text-4xl mb-3">🪡</div>
      <h3 className="font-display text-xl font-bold mb-2">
        {filter === 'all' ? 'Your wardrobe is empty' : 'Nothing in this category yet'}
      </h3>
      <p className="text-stone-500 text-sm">Add your first piece using the form — tops, bottoms, outerwear or footwear.</p>
    </div>
  )
}

function ItemCard({ item, idx, onDelete }) {
  const meta = CATEGORY_META[item.category] || { label: item.category, emoji: '🧺', badge: 'bg-stone-100 text-stone-600' }
  return (
    <div
      className="group bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-up"
      style={{ animationDelay: `${Math.min(idx, 8) * 60}ms` }}
    >
      <div className="relative h-52 overflow-hidden bg-stone-100">
        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold ${meta.badge}`}>
          {meta.emoji} {meta.label}
        </span>
      </div>
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold truncate">{item.name}</h3>
          <p className="text-xs text-stone-400">Added {new Date(item.created_at).toLocaleDateString()}</p>
        </div>
        <button
          onClick={() => onDelete(item.id)}
          className="shrink-0 p-2 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          aria-label={`Delete ${item.name}`}
          title="Delete item"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
