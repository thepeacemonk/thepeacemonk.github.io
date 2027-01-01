// iPhone display profiles, recommended margins, and preview outline geometry.
const DEVICES = [
 {
  id: 'default',
  group: 'General',
  name: 'All iPhones (Default)',
  short: 'Default · 6.1–6.7"',
  screen: '6.1–6.7"',
  width: 1560,
  height: 3376,
  cutout: 'island',
  notchW: '29%',
  bezel: 6,
  radius: '14% / 6.6%',
  scale: 1,
  maxMargin: 15,
  marginRule: '< 15%',
  ideal: { margin: 13, size: 60, position: 31 },
  note: 'Balanced aspect ratio for most modern iPhones.'
 },
 {
  id: '17-pro-max',
  group: 'Dynamic Island',
  name: 'iPhone 17 / 16 Pro Max',
  short: '6.9" · Pro Max',
  screen: '6.9"',
  width: 1320,
  height: 2868,
  cutout: 'island',
  notchW: '26%',
  bezel: 4,
  radius: '15.2% / 7%',
  scale: 1.05,
  maxMargin: 12,
  marginRule: '≤ 12%',
  ideal: { margin: 10, size: 62, position: 31 },
  note: 'Large display with ultra-thin borders; tighter margins use the full width.'
 },
 {
  id: '14-pro-max',
  group: 'Dynamic Island',
  name: 'iPhone 16 Plus / 15 Plus / 14 Pro Max',
  short: '6.7" · Plus / Pro Max',
  screen: '6.7"',
  width: 1290,
  height: 2796,
  cutout: 'island',
  notchW: '27.5%',
  bezel: 5,
  radius: '14.6% / 6.7%',
  scale: 1.03,
  maxMargin: 14,
  marginRule: '< 15%',
  ideal: { margin: 12, size: 62, position: 31 },
  note: 'Keep side margins under 15% so the grid fills the 6.7" screen cleanly.'
 },
 {
  id: 'air',
  group: 'Dynamic Island',
  name: 'iPhone Air',
  short: '6.5" · Air',
  screen: '6.5"',
  width: 1260,
  height: 2736,
  cutout: 'island',
  notchW: '28%',
  bezel: 4.5,
  radius: '14.8% / 6.8%',
  scale: 1.01,
  maxMargin: 13,
  marginRule: '≤ 13%',
  ideal: { margin: 11, size: 62, position: 31 },
  note: 'Tall 6.5" canvas with slim bezels — 10–13% margin feels balanced.'
 },
 {
  id: '17-pro',
  group: 'Dynamic Island',
  name: 'iPhone 17 / 17 Pro / 16 Pro',
  short: '6.3" · 17 / Pro',
  screen: '6.3"',
  width: 1206,
  height: 2622,
  cutout: 'island',
  notchW: '28.5%',
  bezel: 4.5,
  radius: '15% / 6.9%',
  scale: 0.99,
  maxMargin: 13,
  marginRule: '≤ 13%',
  ideal: { margin: 11, size: 61, position: 31 },
  note: 'Very thin bezels let you push margins down to 10–13%.'
 },
 {
  id: '16',
  group: 'Dynamic Island',
  name: 'iPhone 16 / 15 / 15 Pro / 14 Pro',
  short: '6.1" · Dynamic Island',
  screen: '6.1"',
  width: 1179,
  height: 2556,
  cutout: 'island',
  notchW: '29.5%',
  bezel: 5.5,
  radius: '14.2% / 6.6%',
  scale: 0.96,
  maxMargin: 14,
  marginRule: '≤ 14%',
  ideal: { margin: 12, size: 61, position: 31 },
  note: 'Standard 6.1" size works well at 11–14% margin with 60–64% dots.'
 },
 {
  id: '14-plus',
  group: 'Notch',
  name: 'iPhone 14 Plus / 13 Pro Max / 12 Pro Max',
  short: '6.7" · Notch',
  screen: '6.7"',
  width: 1284,
  height: 2778,
  cutout: 'notch',
  notchW: '41%',
  bezel: 5.5,
  radius: '13.6% / 6.3%',
  scale: 1.02,
  maxMargin: 14,
  marginRule: '< 15%',
  ideal: { margin: 12, size: 62, position: 32 },
  note: 'Wide notch sits slightly higher than the Dynamic Island clock; use 31–33% top position.'
 },
 {
  id: '16e',
  group: 'Notch',
  name: 'iPhone 16e / 14 / 13 / 13 Pro / 12',
  short: '6.1" · Notch',
  screen: '6.1"',
  width: 1170,
  height: 2532,
  cutout: 'notch',
  notchW: '44%',
  bezel: 6,
  radius: '13.4% / 6.2%',
  scale: 0.96,
  maxMargin: 14,
  marginRule: '≤ 14%',
  ideal: { margin: 12, size: 61, position: 32 },
  note: 'Classic 6.1" notch frame with balanced spacing around 12–14% margin.'
 },
 {
  id: '13-mini',
  group: 'Notch',
  name: 'iPhone 13 mini / 12 mini',
  short: '5.4" · mini',
  screen: '5.4"',
  width: 1080,
  height: 2340,
  cutout: 'notch',
  notchW: '49%',
  bezel: 6.5,
  radius: '13.2% / 6.1%',
  scale: 0.88,
  maxMargin: 12,
  marginRule: '≤ 12%',
  ideal: { margin: 9, size: 66, position: 32 },
  note: 'Compact screen — smaller margins and larger dots keep every day legible.'
 },
 {
  id: 'se',
  group: 'Home button',
  name: 'iPhone SE (3rd / 2nd gen)',
  short: '4.7" · 16:9',
  screen: '4.7"',
  width: 750,
  height: 1334,
  cutout: 'home',
  notchW: '0%',
  bezel: 6,
  radius: '13% / 6.2%',
  scale: 0.84,
  maxMargin: 11,
  marginRule: '≤ 11%',
  ideal: { margin: 9, size: 64, position: 28 },
  note: 'Shorter 16:9 screen: keep position around 28% and margin ≤ 11% so the footer stays clear.'
 }
]

const deviceById = id => DEVICES.find(d => d.id === id) || DEVICES[0]
const currentDevice = () => deviceById(s.device)
const deviceTag = d => `${d.screen} · ${d.width}×${d.height}`

// Detect the user's iPhone from logical screen points and pixel ratio.
const POINT_MAP = [
 { w: 440, h: 956, id: '17-pro-max' },
 { w: 430, h: 932, id: '14-pro-max' },
 { w: 420, h: 912, id: 'air' },
 { w: 402, h: 874, id: '17-pro' },
 { w: 393, h: 852, id: '16' },
 { w: 428, h: 926, id: '14-plus' },
 { w: 390, h: 844, id: '16e' },
 { w: 375, h: 812, id: '13-mini' },
 { w: 360, h: 780, id: '13-mini' },
 { w: 375, h: 667, id: 'se' }
]
function detectUserDevice(){
 const ua = navigator.userAgent || ''
 const isIPhone = /iPhone/i.test(ua) || navigator.platform === 'iPhone'
 if(!isIPhone) return null
 const sw = Math.min(screen.width || 0, screen.height || 0)
 const sh = Math.max(screen.width || 0, screen.height || 0)
 const exact = POINT_MAP.find(p => Math.abs(p.w - sw) <= 2 && Math.abs(p.h - sh) <= 2)
 if(exact) return { ...deviceById(exact.id), detectedPoints: `${sw}×${sh}` }
 // Closest iPhone profile by physical pixel aspect ratio and width.
 const dpr = window.devicePixelRatio || 1
 const pw = Math.round(sw * dpr), ph = Math.round(sh * dpr)
 const ratio = sw ? sh / sw : 0
 let best = DEVICES[1], bestScore = Infinity
 for(const d of DEVICES){
  if(d.id === 'default') continue
  const score = Math.abs(d.height / d.width - ratio) * 1000 + Math.abs(d.width - pw) * 0.25
  if(score < bestScore){ best = d; bestScore = score }
 }
 return { ...best, detectedPoints: `${pw}×${ph}` }
}
const detectedDevice = detectUserDevice()

function applyDeviceCanvas(){
 const d = currentDevice()
 if(art.width !== d.width || art.height !== d.height){
  art.width = d.width
  art.height = d.height
 }
 const thumbEl = $('thumb')
 if(thumbEl){
  const th = Math.round(thumbEl.width * d.height / d.width)
  if(thumbEl.height !== th) thumbEl.height = th
 }
 if(typeof photo !== 'undefined' && photo.image){
  photo.layer.width = d.width
  photo.layer.height = d.height
  renderPhoto()
 }
}

function populateDeviceUI(){
 try{
  const savedRaw = JSON.parse(localStorage.getItem('dias-v1'))
  if(!savedRaw?.device && detectedDevice) s.device = detectedDevice.id
 }catch{
  if(detectedDevice) s.device = detectedDevice.id
 }
 const select = $('device')
 if(!select) return
 select.replaceChildren()
 const groups = new Map()
 for(const d of DEVICES){
  if(!groups.has(d.group)) groups.set(d.group, [])
  groups.get(d.group).push(d)
 }
 for(const [label, items] of groups){
  const og = document.createElement('optgroup')
  og.label = label
  for(const d of items){
   const isDetected = detectedDevice && d.id === detectedDevice.id
   const text = isDetected
    ? `Recommended · ${d.name} (${d.screen})`
    : d.id === 'default' && !detectedDevice
     ? `Recommended · All iPhones (${d.screen})`
     : `${d.name} (${d.screen})`
   const opt = new Option(text, d.id)
   og.append(opt)
  }
  select.append(og)
 }
 select.value = currentDevice().id
 select.onchange = () => {
  s.device = select.value
  applyDeviceCanvas()
  syncDevice()
  persist()
  customReady.then(preview)
 }

 const applyBtn = $('applyDevice')
 if(applyBtn){
  applyBtn.onclick = () => {
   const d = currentDevice()
   for(const key of ['margin', 'size', 'position']){
    const input = $(key)
    if(!input) continue
    input.value = d.ideal[key]
    input.dispatchEvent(new Event('input', { bubbles: true }))
   }
   syncDeviceStatus()
  }
 }

 // Populate reference size guide table inside #guide.
 const tbody = $('sizeTableBody')
 if(tbody){
  tbody.replaceChildren()
  for(const d of DEVICES){
   if(d.id === 'default') continue
   const tr = document.createElement('tr')
   const useBtn = document.createElement('button')
   useBtn.type = 'button'
   useBtn.className = 'useModel'
   useBtn.textContent = 'Use'
   useBtn.setAttribute('aria-label', `Select ${d.name}`)
   useBtn.onclick = () => {
    s.device = d.id
    select.value = d.id
    for(const key of ['margin', 'size', 'position']){
     const input = $(key)
     if(input){
      input.value = d.ideal[key]
      input.dispatchEvent(new Event('input', { bubbles: true }))
     }
    }
    applyDeviceCanvas()
    syncDevice()
    persist()
    customReady.then(preview)
    document.querySelector('header')?.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' })
   }
   const cells = [
    d.name,
    d.screen,
    `${d.width}×${d.height}`,
    d.marginRule,
    `${d.ideal.size}% / ${d.ideal.position}%`
   ]
   for(const text of cells){
    const td = document.createElement('td')
    td.textContent = text
    tr.append(td)
   }
   const actionTd = document.createElement('td')
   actionTd.append(useBtn)
   tr.append(actionTd)
   tbody.append(tr)
  }
 }
}

function syncDevice(){
 const d = currentDevice()
 const shell = $('phoneShell')
 const phone = document.querySelector('.phone')
 if(shell){
  shell.dataset.cutout = d.cutout
  shell.dataset.device = d.id
  shell.style.setProperty('--phone-scale', String(d.scale))
  shell.style.setProperty('--phone-bezel', d.bezel + 'px')
  shell.style.setProperty('--phone-radius', d.radius)
  shell.style.setProperty('--notch-w', d.notchW)
 }
 if(phone){
  phone.style.aspectRatio = `${d.width} / ${d.height}`
 }
 const select = $('device')
 if(select && select.value !== d.id) select.value = d.id
 const previewTag = $('previewDevice')
 if(previewTag) previewTag.textContent = `${d.short} · ${d.width}×${d.height}`
 const sizeGuideBadge = $('packRes')
 if(sizeGuideBadge) sizeGuideBadge.textContent = `${d.width}×${d.height}`
 syncDeviceStatus()
}

function syncDeviceStatus(){
 const d = currentDevice()
 const isDetected = detectedDevice && d.id === detectedDevice.id
 const statusEl = $('deviceFit')
 const applyBtn = $('applyDevice')
 const isExact = s.margin === d.ideal.margin && s.size === d.ideal.size && s.position === d.ideal.position
 const overMargin = s.margin > d.maxMargin
 const tightSe = d.id === 'se' && s.position > 32
 const prefix = isDetected ? `Detected · ${d.screen}` : d.screen
 if(statusEl){
  statusEl.className = 'fitBadge'
  if(overMargin){
   statusEl.classList.add('warn')
   statusEl.textContent = `${prefix} · margin ${s.margin}% > ${d.marginRule}`
  }else if(tightSe){
   statusEl.classList.add('warn')
   statusEl.textContent = `${prefix} · position ≤ 32%`
  }else if(isExact){
   statusEl.classList.add('ok')
   statusEl.textContent = `✓ Optimal · ${prefix}`
  }else{
   statusEl.classList.add('ok')
   statusEl.textContent = `${prefix} · ideal ${d.marginRule}`
  }
 }
 if(applyBtn){
  applyBtn.disabled = isExact
  applyBtn.textContent = isExact ? `Applied · ${d.screen}` : `Recommended · ${d.screen}`
 }
}
