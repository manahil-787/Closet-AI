import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStudent } from '../lib/student-context'
import { generateOutfits, OCCASIONS } from '../lib/outfit-engine'

const OCCASION_META = {
  'Casual University Day': { emoji: '🎒', hint: 'Everyday classes, labs and campus runs.' },
  'Class Presentation': { emoji: '📊', hint: 'Sharp but approachable — front-of-room ready.' },
  'Internship / Interview': { emoji: '💼', hint: 'Polished, professional, zero distractions.' },
  'Semi-Formal Event': { emoji: '🌙', hint: 'Society dinners, ceremonies and awards.' },
  'Friends Outing / Cafe': { emoji: '☕', hint: 'Relaxed, effortless, camera-ready.' },
  'Party / Dinner': { emoji: '🎉', hint: 'Statement pieces for the night out.' },
  'Festive / Cultural Events': { emoji: '🪔', hint: 'Eid, cultural days and campus festivals.' },
  'Weddings / Formal Dinner': { emoji: '💍', hint: 'Shaadi season and formal dinners.' },
}

export default function GeneratorPage() {
  const { student } = useStudent()
  const [items, setItems] = useState([])
  const [occasion, setOccasion] = useState(OCCASIONS[0])
  const [comboSeed, setComboSeed] = useState(0)
  const [saved, setSaved] = useState([])
  const [saveMsg, setSaveMsg] = useState(null)
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    ;(async () => {
      const [itemsRes, savedRes] = await Promise.all([
        supabase.from('wardrobe_items').select('*').eq('student_id', student.id).order('created_at'),
        supabase
          .from('saved_outfits')
          .select('*')
          .eq('student_id', student.id)
          .order('created_at', { ascending: false }),
      ])
      if (itemsRes.data) setItems(itemsRes.data)
      if (savedRes.data) setSaved(savedRes.data)
    })()
  }, [student.id])

  const combos = generateOutfits(items, occasion, 3).map((c, i) => ({
    ...c,
    key: `${c.id}-${comboSeed}-${i}`,
  }))

  async function saveOutfit(combo) {
    setSavingId(combo.id)
    setSaveMsg(null)
    const { data, error } = await supabase
      .from('saved_outfits')
      .insert({
        student_id: student.id,
        occasion,
        title: combo.items.map((i) => i.name).join(' + '),
        item_ids: combo.items.map((i) => i.id),
        item_names: combo.items.map((i) => i.name),
        tip: combo.tip,
      })
      .select()
      .single()
    if (error) {
      setSaveMsg('Could not save: ' + error.message)
    } else {
      setSaved((prev) => [data, ...prev])
      setSaveMsg('Saved to your looks!')
    }
    setSavingId(null)
  }

  async function deleteSaved(id) {
    const { error } = await supabase.from('saved_outfits').delete().eq('id', id)
    if (!error) setSaved((prev) => prev.filter((s) => s.id !== id))
  }

  const hasEnough = items.filter((i) => i.category === 'tops').length > 0 && items.filter((i) => i.category === 'bottoms').length > 0

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <header className="mb-8 animate-fade-up">
        <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">AI Outfit Generator</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">What are you dressing for?</h1>
        <p className="text-stone-500 leading-relaxed max-w-2xl">
          Pick an occasion and ClosetAI styles combinations from <span className="font-semibold text-stone-700">your own wardrobe</span> — with a styling tip for each look.
        </p>
      </header>

      {!hasEnough && (
        <div className="mb-8 bg-amber-50 border border-amber-200 rounded-3xl p-6 text-amber-800 text-sm leading-relaxed animate-fade-up">
          <span className="font-bold">Add more pieces first.</span> The generator needs at least one top and one
          bottom in your wardrobe. Head to <span className="font-semibold">My Wardrobe</span> to upload them.
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        {OCCASIONS.map((o) => (
          <button
            key={o}
            onClick={() => setOccasion(o)}
            className={`text-left p-5 rounded-3xl border transition-all duration-300 ${
              occasion === o
                ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-600/20 scale-[1.02]'
                : 'bg-white border-stone-200 hover:border-brand-300 hover:shadow-md'
            }`}
          >
            <span className="text-2xl">{OCCASION_META[o].emoji}</span>
            <h3 className="font-bold mt-2">{o}</h3>
            <p className={`text-xs mt-1 leading-relaxed ${occasion === o ? 'text-brand-100' : 'text-stone-500'}`}>
              {OCCASION_META[o].hint}
            </p>
          </button>
        ))}
      </div>

      {hasEnough && (
        <>
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <h2 className="font-display text-2xl font-bold">
              {OCCASION_META[occasion].emoji} Looks for {occasion}
            </h2>
            <button
              onClick={() => setComboSeed((s) => s + 1)}
              className="px-5 py-2.5 rounded-full border border-stone-300 text-sm font-semibold hover:border-stone-900 hover:bg-stone-900 hover:text-white transition-all"
            >
              ↻ Remix looks
            </button>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {combos.map((combo, idx) => (
              <OutfitCard key={combo.key} combo={combo} idx={idx} onSave={() => saveOutfit(combo)} saving={savingId === combo.id} />
            ))}
          </div>
        </>
      )}

      {saveMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-stone-900 text-white px-6 py-3 rounded-full shadow-2xl text-sm font-semibold animate-fade-up z-50">
          {saveMsg}
        </div>
      )}

      {saved.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold mb-6">Saved looks</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {saved.map((s) => (
              <div key={s.id} className="bg-white rounded-3xl border border-stone-200 p-5 flex gap-4 items-start shadow-sm">
                <div className="flex-1">
                  <p className="text-xs font-bold text-brand-600 uppercase tracking-wide">{s.occasion}</p>
                  <h3 className="font-semibold mt-1 leading-snug">{s.title}</h3>
                  {s.tip && <p className="text-sm text-stone-500 mt-2 leading-relaxed">💡 {s.tip}</p>}
                </div>
                <button
                  onClick={() => deleteSaved(s.id)}
                  className="p-2 rounded-xl text-stone-300 hover:text-red-600 transition-colors"
                  aria-label="Remove saved outfit"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function OutfitCard({ combo, idx, onSave, saving }) {
  return (
    <div
      className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 animate-fade-up flex flex-col"
      style={{ animationDelay: `${idx * 80}ms` }}
    >
      <div className="grid grid-cols-2 gap-px bg-stone-100">
        {combo.items.slice(0, 4).map((item) => (
          <div key={item.id} className="relative h-36 bg-white">
            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
            <span className="absolute bottom-2 left-2 right-2 text-[10px] font-bold bg-white/90 backdrop-blur px-2 py-1 rounded-lg truncate">
              {item.name}
            </span>
          </div>
        ))}
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap gap-1.5 mb-3">
          {combo.items.map((i) => (
            <span key={i.id} className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-stone-600">
              {i.name}
            </span>
          ))}
        </div>
        <div className="bg-brand-50 rounded-2xl p-3 text-sm text-brand-900 leading-relaxed flex-1">
          💡 {combo.tip}
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="mt-4 w-full py-3 rounded-2xl bg-stone-900 text-white font-semibold text-sm hover:bg-brand-700 transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Outfit'}
        </button>
      </div>
    </div>
  )
}
