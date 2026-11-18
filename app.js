let wardrobe = JSON.parse(localStorage.getItem('studentWardrobe')) || [];
let savedOutfits = JSON.parse(localStorage.getItem('savedOutfits')) || [];
let currentUser = JSON.parse(localStorage.getItem('closetUser')) || null;
let selectedOccasion = 'Casual University Day';

const defaultRequests = [
  {
    id: 101,
    student: 'Hamza Tariq',
    item: 'Navy Blue Formal Blazer (Medium)',
    area: 'Johar Town / UMT',
    days: '2 Days (Final Presentation)',
    budget: '500',
    offers: []
  },
  {
    id: 102,
    student: 'Zainab Malik',
    item: 'Pastel Semi-Formal Kurti Set',
    area: 'Gulberg / FCCU',
    days: '1 Day (Society Seminar)',
    budget: '400',
    offers: []
  }
];

let rentRequests = JSON.parse(localStorage.getItem('rentRequests')) || defaultRequests;

function updateNavbar() {
  const userNav = document.getElementById('userNav');
  if (!userNav) return;

  if (currentUser) {
    userNav.innerHTML = `
      <span style="font-weight:600; color:#b45309;">Hi, ${currentUser.name}</span>
      <button class="btn-outline" onclick="logoutUser()" style="margin-left:10px; padding:5px 12px;">Logout</button>
    `;
  } else {
    userNav.innerHTML = `<a href="login.html" class="btn-primary" style="padding:8px 16px; color:#fff;">Login / Sign Up</a>`;
  }
}

function handleAuth(event) {
  event.preventDefault();
  const name = document.getElementById('studentName').value.trim();
  const email = document.getElementById('studentEmail').value.trim();
  const uni = document.getElementById('studentUni').value.trim();

  if (!name || !email) {
    alert('Please fill in your name and email.');
    return;
  }

  currentUser = { name, email, uni };
  localStorage.setItem('closetUser', JSON.stringify(currentUser));
  alert('Welcome ' + name + '! Your student profile is ready.');
  window.location.href = 'wardrobe.html';
}

function logoutUser() {
  localStorage.removeItem('closetUser');
  window.location.href = 'index.html';
}

function uploadClothes() {
  const fileInput = document.getElementById('imageInput');
  const category = document.getElementById('itemCategory').value;
  const files = fileInput.files;

  if (!files || files.length === 0) {
    alert('Please choose at least one clothing image first.');
    return;
  }

  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = function (e) {
      wardrobe.push({
        id: Date.now() + Math.random(),
        category: category,
        img: e.target.result
      });
      localStorage.setItem('studentWardrobe', JSON.stringify(wardrobe));
      renderWardrobe();
    };
    reader.readAsDataURL(file);
  });

  fileInput.value = '';
}

function deleteItem(id) {
  wardrobe = wardrobe.filter(item => item.id !== id);
  localStorage.setItem('studentWardrobe', JSON.stringify(wardrobe));
  renderWardrobe();
}

function renderWardrobe() {
  const grid = document.getElementById('wardrobeGrid');
  if (!grid) return;

  if (wardrobe.length === 0) {
    grid.innerHTML = '<p style="color:#6b7280;">Your wardrobe is empty. Upload tops, bottoms, and shoes above!</p>';
    return;
  }

  grid.innerHTML = wardrobe.map(item => `
    <div class="item-card">
      <button class="delete-btn" onclick="deleteItem(${item.id})">×</button>
      <img src="${item.img}" alt="${item.category}" />
      <div class="tag">${item.category}</div>
    </div>
  `).join('');
}

function selectOccasion(el, occasion) {
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('selected'));
  el.classList.add('selected');
  selectedOccasion = occasion;
}

function generateOutfits() {
  const resultsDiv = document.getElementById('outfitResults');
  if (!resultsDiv) return;

  let tops = wardrobe.filter(i => i.category === 'Top');
  const bottoms = wardrobe.filter(i => i.category === 'Bottom');
  const outerwear = wardrobe.filter(i => i.category === 'Outerwear');
  const footwear = wardrobe.filter(i => i.category === 'Footwear');

  if (tops.length === 0 && outerwear.length > 0) {
    tops = outerwear;
  }

  if (tops.length === 0 || bottoms.length === 0) {
    resultsDiv.innerHTML = '<p style="color:#b45309; font-weight:600;">Please upload at least 1 Top (or Outerwear) and 1 Bottom on the My Wardrobe page first!</p>';
    return;
  }

  const tips = {
    'Casual University Day': 'Comfortable, breathable styling ideal for daily classes and campus walks.',
    'Class Presentation': 'Clean, structured pairing to look confident in front of professors.',
    'Internship / Interview': 'Smart, polished layering that creates a strong professional impression.',
    'Semi-Formal Event': 'Balanced smart-casual outfit great for university seminars and societies.',
    'Friends Outing / Cafe': 'Relaxed, trendy combination made for hangouts and photos.',
    'Party / Dinner': 'Standout evening look styled from your own closet.'
  };

  let html = '';
  const count = Math.min(3, Math.max(tops.length, bottoms.length));

  for (let i = 0; i < count; i++) {
    const top = tops[i % tops.length];
    const bottom = bottoms[i % bottoms.length];
    const extraLayer = (outerwear.length > 0 && top.category !== 'Outerwear') ? outerwear[i % outerwear.length] : null;
    const shoe = footwear.length > 0 ? footwear[i % footwear.length] : null;

    const items = [top, bottom, extraLayer, shoe].filter(Boolean);

    html += `
      <div class="outfit-box">
        <strong>Look #${i + 1} — ${selectedOccasion}</strong>
        <p style="font-size:0.85rem; color:#4b5563;">${tips[selectedOccasion]}</p>
        <div class="outfit-images">
          ${items.map(c => `<img src="${c.img}" alt="${c.category}" />`).join('')}
        </div>
        <button class="save-btn" onclick="saveOutfit(${i})">❤️ Save This Look</button>
      </div>
    `;
    window['tempCombo_' + i] = { occasion: selectedOccasion, items: items };
  }

  resultsDiv.innerHTML = html;
}

function saveOutfit(index) {
  const combo = window['tempCombo_' + index];
  if (!combo) return;
  savedOutfits.push(combo);
  localStorage.setItem('savedOutfits', JSON.stringify(savedOutfits));
  renderSavedOutfits();
  alert('Outfit saved!');
}

function renderSavedOutfits() {
  const grid = document.getElementById('savedGrid');
  if (!grid) return;

  if (savedOutfits.length === 0) {
    grid.innerHTML = '<p style="color:#6b7280;">No outfits saved yet.</p>';
    return;
  }

  grid.innerHTML = savedOutfits.map((o, idx) => `
    <div class="outfit-box">
      <strong>#${idx + 1} — ${o.occasion}</strong>
      <div class="outfit-images">
        ${o.items.map(c => `<img src="${c.img}" alt="${c.category}" />`).join('')}
      </div>
    </div>
  `).join('');
}

function postRentRequest(event) {
  event.preventDefault();
  const item = document.getElementById('reqItem').value.trim();
  const area = document.getElementById('reqArea').value;
  const budget = document.getElementById('reqBudget').value.trim();
  const days = document.getElementById('reqDays').value.trim();
  const studentName = currentUser ? currentUser.name : 'Student User';

  const newReq = {
    id: Date.now(),
    student: studentName,
    item,
    area,
    days,
    budget,
    offers: []
  };

  rentRequests.unshift(newReq);
  localStorage.setItem('rentRequests', JSON.stringify(rentRequests));
  event.target.reset();
  renderRentRequests();
  alert('Aapki request post ho gayi hai!');
}

function offerToRent(reqId) {
  const req = rentRequests.find(r => r.id === reqId);
  if (!req) return;

  const lenderName = currentUser ? currentUser.name : prompt('Apna naam likhein:');
  if (!lenderName) return;

  const contact = prompt('Apna WhatsApp ya Instagram handle likhein:');
  if (!contact) return;

  req.offers.push({ lender: lenderName, contact: contact });
  localStorage.setItem('rentRequests', JSON.stringify(rentRequests));
  renderRentRequests();
  alert('Offer sent! Student ko aapka contact mil gaya hai.');
}

function renderRentRequests() {
  const grid = document.getElementById('requestsGrid');
  if (!grid) return;

  const filterEl = document.getElementById('filterArea');
  const selectedArea = filterEl ? filterEl.value : 'ALL';

  const filtered = selectedArea === 'ALL'
    ? rentRequests
    : rentRequests.filter(r => r.area === selectedArea);

  if (filtered.length === 0) {
    grid.innerHTML = '<p style="color:#6b7280;">Is area mein abhi koi active request nahi hai.</p>';
    return;
  }

  grid.innerHTML = filtered.map(r => `
    <div class="outfit-box" style="display:flex; flex-direction:column; justify-content:space-between;">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span class="tag" style="margin:0;">📍 ${r.area}</span>
          <strong style="color:#059669;">Rs. ${r.budget}/day</strong>
        </div>
        <h3 style="margin:8px 0 6px; font-size:1.1rem;">${r.item}</h3>
        <p style="font-size:0.88rem; color:#4b5563; margin:4px 0;"><strong>Requested by:</strong> ${r.student}</p>
        <p style="font-size:0.88rem; color:#4b5563; margin:4px 0 12px;"><strong>Duration:</strong> ${r.days}</p>
      </div>
      <div>
        ${r.offers.length > 0 ? `
          <div style="background:#ecfdf5; border:1px solid #a7f3d0; padding:8px; border-radius:6px; font-size:0.82rem; margin-bottom:10px;">
            <strong>Offers Received (${r.offers.length}):</strong><br/>
            ${r.offers.map(o => `• ${o.lender} (${o.contact})`).join('<br/>')}
          </div>
        ` : ''}
        <button class="save-btn" onclick="offerToRent(${r.id})">🤝 Offer My Outfit & Earn</button>
      </div>
    </div>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  updateNavbar();
  renderWardrobe();
  renderSavedOutfits();
  renderRentRequests();
});
