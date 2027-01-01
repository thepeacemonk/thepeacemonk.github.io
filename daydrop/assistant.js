// ChatGPT customization bridge — runs 100% client-side with no API key or server.
const AI_CHIPS = [
 'Minimalist & calm',
 'Warm sunset palette',
 'High contrast outdoor',
 'Match Titanium Black',
 'Match Desert Titanium',
 'Pastel soft aesthetic'
]

function buildChatGPTPrompt(goalText){
 const d = currentDevice()
 const activeEvents = s.events
  .filter(e => e[3] && valid(e))
  .map(e => `${e[0]} (${e[1]})`)
 const goal = (goalText || '').trim() || 'Suggest a refined, balanced wallpaper customization that looks great on an iPhone lock screen.'
 const currentConfig = {
  device: d.id,
  mode: s.mode,
  variant: s.variant,
  colors: s.colors,
  size: s.size,
  margin: s.margin,
  position: s.position,
  footer: s.footer
 }
 return [
  'You are helping me customize my Daydrop iPhone lock screen wallpaper (a 365-dot year progress grid).',
  '',
  `Goal / style I want: ${goal}`,
  '',
  'My current setup:',
  `- Phone: ${d.name} (${d.screen}, ${d.width}×${d.height} px, recommended margin ${d.marginRule})`,
  `- Current JSON: ${JSON.stringify(currentConfig)}`,
  `- Color order: [Background, Past days, Today accent, Future days]`,
  `- Special dates active: ${activeEvents.length ? activeEvents.join(', ') : 'none'}`,
  '',
  'Valid ranges:',
  '- mode: "Auto" | "Light" | "Dark"',
  '- colors: 4 valid 6-digit hex strings (#RRGGBB) with strong contrast between Background, Past, Today, and Future',
  '- other (optional, for Auto mode): 4 valid hex strings for the opposite Light/Dark appearance',
  '- size (dot size %): integer 50 to 92',
  `- margin (side margin %): integer 3 to 22 (keep ${d.marginRule} for ${d.screen})`,
  '- position (vertical position %): integer 28 to 44',
  '- footer (show "days left · %"): true or false',
  '',
  'Please give me:',
  '1. A short explanation of your design choices (1–2 sentences).',
  '2. A single ```json code block I can paste straight back into Daydrop with keys: mode, colors, size, margin, position, footer (and optional "other" array if mode is "Auto").'
 ].join('\n')
}

const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim())
const clampInt = (v, min, max, fallback) => {
 const n = Math.round(Number(v))
 return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

function extractJsonObject(raw){
 const trimmed = String(raw || '').trim()
 if(!trimmed) throw new Error('Paste the JSON block from ChatGPT first.')
 const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
 const candidate = fenced ? fenced[1].trim() : trimmed
 try{
  const parsed = JSON.parse(candidate)
  if(parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
 }catch{}
 // Fall back to the outermost {...} object if extra prose surrounds it.
 const start = candidate.indexOf('{')
 const end = candidate.lastIndexOf('}')
 if(start >= 0 && end > start){
  const parsed = JSON.parse(candidate.slice(start, end + 1))
  if(parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
 }
 throw new Error('Could not find valid JSON. Copy the ```json block from ChatGPT.')
}

function parseChatGPTDesign(raw){
 const obj = extractJsonObject(raw)
 const next = {}
 if(Array.isArray(obj.colors)){
  if(obj.colors.length !== 4 || !obj.colors.every(isHex)){
   throw new Error('colors must be an array of 4 hex codes (e.g. ["#121213","#ffffff","#ff762e","#414143"]).')
  }
  next.colors = obj.colors.map(c => c.trim().toLowerCase())
 }
 if(Array.isArray(obj.other) && obj.other.length === 4 && obj.other.every(isHex)){
  next.other = obj.other.map(c => c.trim().toLowerCase())
 }
 if(['Auto', 'Light', 'Dark'].includes(obj.mode)){
  next.mode = obj.mode
 }
 if(obj.size != null) next.size = clampInt(obj.size, 50, 92, s.size)
 if(obj.margin != null) next.margin = clampInt(obj.margin, 3, 22, s.margin)
 if(obj.position != null) next.position = clampInt(obj.position, 28, 44, s.position)
 if(typeof obj.footer === 'boolean') next.footer = obj.footer
 if(typeof obj.device === 'string' && DEVICES.some(d => d.id === obj.device)){
  next.device = obj.device
 }
 if(!Object.keys(next).length){
  throw new Error('No supported Daydrop fields found (expected colors, mode, size, margin, position, or footer).')
 }
 return next
}

function setupAssistantUI(){
 const dialog = $('aiModal')
 const openBtn = $('aiOpen')
 if(!dialog || !openBtn) return

 const goal = $('aiGoal')
 const chips = $('aiChips')
 const openChatGPT = $('aiLaunch')
 const copyPrompt = $('aiCopy')
 const paste = $('aiPaste')
 const apply = $('aiApply')
 const status = $('aiStatus')
 const previewBar = $('aiSwatches')
 const closeBtn = $('aiClose')
 let pendingDesign = null
 let copyTimer

 if(chips){
  chips.replaceChildren()
  for(const text of AI_CHIPS){
   const b = document.createElement('button')
   b.type = 'button'
   b.textContent = text
   b.onclick = () => {
    goal.value = text
    goal.focus({ preventScroll: true })
   }
   chips.append(b)
  }
 }

 function showAiStatus(msg, kind = ''){
  status.textContent = msg
  status.className = kind ? `aiStatus ${kind}` : 'aiStatus'
 }

 function renderSwatches(design){
  previewBar.replaceChildren()
  const palette = design?.colors
  if(!palette){
   previewBar.hidden = true
   return
  }
  const labels = ['Background', 'Past', 'Today', 'Future']
  const relLum = hex => {
   const [r, g, b] = hex.slice(1).match(/../g).map(h => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
   })
   return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  palette.forEach((hex, i) => {
   const chip = document.createElement('span')
   chip.className = 'aiSwatch'
   chip.style.setProperty('--sw', hex)
   chip.style.setProperty('--sw-ink', relLum(hex) > 0.179 ? '#191919' : '#ffffff')
   chip.title = `${labels[i]}: ${hex.toUpperCase()}`
   chip.textContent = hex.toUpperCase()
   previewBar.append(chip)
  })
  previewBar.hidden = false
 }

 function validatePaste(){
  const raw = paste.value.trim()
  if(!raw){
   pendingDesign = null
   renderSwatches(null)
   apply.disabled = true
   showAiStatus('')
   return
  }
  try{
   pendingDesign = parseChatGPTDesign(raw)
   renderSwatches(pendingDesign)
   apply.disabled = false
   const summary = [
    pendingDesign.colors ? 'colors' : '',
    pendingDesign.mode ? `mode ${pendingDesign.mode}` : '',
    pendingDesign.margin != null ? `margin ${pendingDesign.margin}%` : '',
    pendingDesign.size != null ? `dots ${pendingDesign.size}%` : '',
    pendingDesign.position != null ? `pos ${pendingDesign.position}%` : ''
   ].filter(Boolean).join(' · ')
   showAiStatus(`Ready to apply: ${summary}`, 'ok')
  }catch(err){
   pendingDesign = null
   renderSwatches(null)
   apply.disabled = true
   showAiStatus(err.message, 'warn')
  }
 }

 openBtn.onclick = () => {
  validatePaste()
  dialog.showModal()
 }
 closeBtn.onclick = () => dialog.close()

 // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari).
 if(!('closedBy' in HTMLDialogElement.prototype)){
  let pressedOutside = false
  const outside = e => {
   const r = dialog.getBoundingClientRect()
   return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  dialog.addEventListener('pointerdown', e => { pressedOutside = outside(e) })
  dialog.addEventListener('pointerup', e => { if(pressedOutside && outside(e)) dialog.close() })
 }

 openChatGPT.onclick = () => {
  const promptText = buildChatGPTPrompt(goal.value)
  const url = 'https://chatgpt.com/?q=' + encodeURIComponent(promptText)
  window.open(url, '_blank', 'noopener,noreferrer')
  showAiStatus('ChatGPT opened in a new tab. Copy its JSON reply and paste it below.', 'ok')
 }

 copyPrompt.onclick = async () => {
  const promptText = buildChatGPTPrompt(goal.value)
  try{
   await navigator.clipboard.writeText(promptText)
   copyPrompt.textContent = 'Copied!'
   clearTimeout(copyTimer)
   copyTimer = setTimeout(() => { copyPrompt.textContent = 'Copy prompt' }, 1600)
   showAiStatus('Prompt copied — paste it into ChatGPT (or any AI assistant).', 'ok')
  }catch{
   window.prompt('Copy prompt for ChatGPT:', promptText)
  }
 }

 paste.oninput = validatePaste

 apply.onclick = () => {
  if(!pendingDesign) return
  if(pendingDesign.device) s.device = pendingDesign.device
  if(pendingDesign.colors){
   delete s.preset
   s.colors = [...pendingDesign.colors]
   s.variant = tone(s.colors[0])
   s.other = pendingDesign.other ? [...pendingDesign.other] : counterpart(s.colors)
  }
  if(pendingDesign.mode){
   s.mode = pendingDesign.mode
   if(s.mode !== 'Auto') switchVariant(s.mode)
  }else if(pendingDesign.colors && s.mode !== 'Auto'){
   s.mode = s.variant
  }
  if(typeof pendingDesign.footer === 'boolean'){
   s.footer = pendingDesign.footer
   $('footer').checked = s.footer
  }
  for(const key of ['size', 'margin', 'position']){
   if(pendingDesign[key] != null){
    s[key] = pendingDesign[key]
    const input = $(key)
    if(input){
     input.value = pendingDesign[key]
     input.dispatchEvent(new Event('input', { bubbles: true }))
    }
   }
  }
  applyDeviceCanvas()
  refresh()
  paste.value = ''
  pendingDesign = null
  renderSwatches(null)
  apply.disabled = true
  dialog.close()
  $('status').textContent = 'ChatGPT design applied!'
 }
}
