const BASE_TIPS = {
  'Casual University Day': [
    'Stick to breathable cottons — Taxila summers are no joke.',
    'White sneakers go with literally any casual combo.',
    'Roll your sleeves for an effortless, put-together look.',
  ],
  'Class Presentation': [
    'Smart-casual wins: one structured piece over a simple base.',
    'Avoid loud prints — keep the focus on your slides, not your fit.',
    'Neutral tones photograph well if your presentation is recorded.',
  ],
  'Internship / Interview': [
    'When in doubt, dress one level above the company dress code.',
    'A well-fitted blazer instantly upgrades any interview outfit.',
    'Closed, polished shoes matter more than you think.',
  ],
  'Semi-Formal Event': [
    'Add one statement piece — a watch, dupatta, or pocket square.',
    'Darker shades read more formal in evening lighting.',
    'Comfortable shoes: you will be standing and mingling for hours.',
  ],
  'Friends Outing / Cafe': [
    'Layers are your friend — cafes run cold in every season.',
    'Denim-on-denim works if the washes contrast.',
    'A crossbody bag or sling keeps the look effortless.',
  ],
  'Party / Dinner': [
    'One hero piece, everything else stays quiet.',
    'Metallic or textured accents catch the light just right.',
    'Match your footwear to your most formal item in the fit.',
  ],
}

const CATEGORY_TIPS = {
  tops: 'Tuck in or half-tuck your top to define the silhouette.',
  bottoms: 'Tailored fits beat baggy ones for photos and posture.',
  outerwear: 'Throw your outer layer over shoulders for a styled, editorial feel.',
  footwear: 'Clean shoes, clean fit — wipe them before you head out.',
}

export const OCCASIONS = Object.keys(BASE_TIPS)

function pick(arr, seed) {
  return arr[Math.abs(Math.floor(seed)) % arr.length]
}

function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i)
    h |= 0
  }
  return h
}

// Deterministic combo generator: same wardrobe + occasion = same suggestion set.
export function generateOutfits(items, occasion, count = 3) {
  const tops = items.filter((i) => i.category === 'tops')
  const bottoms = items.filter((i) => i.category === 'bottoms')
  const outerwear = items.filter((i) => i.category === 'outerwear')
  const footwear = items.filter((i) => i.category === 'footwear')

  const combos = []
  const seen = new Set()
  const seedBase = hash(occasion + items.map((i) => i.id).join(''))

  for (let n = 0; n < count * 4 && combos.length < count; n++) {
    const seed = seedBase + n * 7919
    const top = tops.length ? pick(tops, seed) : null
    const bottom = bottoms.length ? pick(bottoms, seed + 1) : null
    const outer = outerwear.length ? pick(outerwear, seed + 2) : null
    const shoe = footwear.length ? pick(footwear, seed + 3) : null

    const pieces = [top, bottom, outer, shoe].filter(Boolean)
    if (!top || !bottom) continue

    const key = pieces.map((p) => p.id).join('|')
    if (seen.has(key)) continue
    seen.add(key)

    const tips = [...(BASE_TIPS[occasion] || [])]
    if (top) tips.push(CATEGORY_TIPS.tops)
    if (shoe) tips.push(CATEGORY_TIPS.footwear)

    combos.push({
      id: key,
      items: pieces,
      tip: tips[n % tips.length],
      tipAlt: tips[(n + 2) % tips.length],
    })
  }

  return combos
}
