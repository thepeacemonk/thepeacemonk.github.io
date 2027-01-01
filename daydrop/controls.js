// Motion adapted from the supplied DesignBookmark and Bencho examples.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const root=document.documentElement,modeSwitch=$('modeSwitch')
function setTheme(dark){
 root.classList.toggle('dark',dark); $('favicon').href=dark?'night.svg?v=2':'mark.svg?v=2'
 modeSwitch.setAttribute('aria-checked',String(dark))
}
let preference
try{preference=localStorage.getItem('daydrop-mode')}catch{}
setTheme(preference?preference==='dark':matchMedia('(prefers-color-scheme: dark)').matches)
let switching=false,desiredDark=root.classList.contains('dark')
async function transitionTheme(){
 if(switching)return
 switching=true
 try{
  while(desiredDark!==root.classList.contains('dark')){
   const dark=desiredDark
   if(!document.startViewTransition||reduced.matches){setTheme(dark);break}
   const r=modeSwitch.getBoundingClientRect()
   root.style.setProperty('--origin',(r.left+r.width/2)+'px '+(r.top+r.height/2)+'px')
   try{
    const t=document.startViewTransition(()=>setTheme(dark))
    t.ready.catch(()=>{})
    await t.finished
   }catch{setTheme(dark)}
  }
 }finally{switching=false}
}
modeSwitch.onclick=()=>{
 desiredDark=!desiredDark
 try{localStorage.setItem('daydrop-mode',desiredDark?'dark':'light')}catch{}
 transitionTheme()
}
const year=$('year'),digits=[...$('boxes').querySelectorAll('span')]
function typeYear(){
 year.value=year.value.replace(/\D/g,'').slice(0,4)
 const complete=/^[1-9]\d{3}$/.test(year.value)
 digits.forEach((el,i)=>{
  const value=year.value[i]||''
  if(el.textContent!==value){
   el.textContent=value
   if(value&&!reduced.matches)el.animate([{translate:'0 -14px',opacity:0},{translate:'0 3px',offset:.6},{translate:'0 0',opacity:1}],350)
  }
  el.classList.toggle('next',i===year.value.length)
 })
 $('boxes').classList.toggle('complete',complete)
 if(complete){
  const changed=s.year!==+year.value
  s.year=+year.value
  if(changed){day.max=index('12-31');day.value=localDay(new Date())}
  refresh()
 }
}
function selectYearDigit(i=0){
 const full=year.value.length===4
 const start=full?i:year.value.length
 year.setSelectionRange(start,full?(i?i+1:4):start)
 $('boxes').classList.remove('complete')
 digits.forEach((el,n)=>el.classList.toggle('next',n===start))
}
year.onfocus=()=>selectYearDigit()
year.onclick=e=>{
 const i=e.detail?digits.findIndex(el=>e.clientX<=el.getBoundingClientRect().right+3):0
 selectYearDigit(i<0?3:i)
}
// A mobile keyboard can collapse the selection before enforcing maxlength.
year.onbeforeinput=e=>{
 if(!e.cancelable||!e.inputType.startsWith('insert')||!e.data)return
 const text=e.data.replace(/\D/g,'').slice(0,4)
 e.preventDefault()
 if(!text)return
 const i=year.selectionStart
 if(text.length===4||year.value.length===4&&(i===4||year.selectionEnd-i===4)){
  year.value=text
 }else{
  year.setRangeText(text,i,Math.max(year.selectionEnd,i+text.length),'end')
 }
 typeYear()
 if(year.value.length===4&&i>0&&i<3&&text.length===1)selectYearDigit(i+1)
}
year.oninput=typeYear
year.onblur=()=>{year.value=s.year;typeYear()}
year.onkeydown=e=>{if(e.key==='Enter')year.blur()}
for(const key of ['special','footer']){
 const el=$(key);el.checked=s[key]
 el.onchange=()=>{s[key]=el.checked;refresh()}
}
for(const [name,palette] of Object.entries(themes)){
 const b=button('themes','',()=>{s.preset=name
  const alternate=counterpart(palette)
  const native=tone(palette[0])===s.variant
  s.colors=native?[...palette]:alternate
  s.other=native?alternate:[...palette]
  syncColors();persist();preview()})
 b.title=b.ariaLabel=name
 b.style.backgroundColor=palette[0];b.style.color=palette[1]
 const grid=document.createElement('div')
 for(let i=0;i<120;i++){
  const dot=document.createElement('span')
  dot.style.background=i===67?'linear-gradient('+palette[3]+' 34%,'+palette[2]+' 34%)':palette[i<67?1:3]
  grid.append(dot)
 }
 const caption=document.createElement('b');caption.textContent=name
 b.append(grid,caption)
}
const roles=['Background','Past','Today','Future']
let active=0
roles.forEach((role,i)=>{
 const b=button('colors',role,()=>{
  active=i;$('roleName').textContent=role;syncColors();$('picker').showModal()
 })
 b.setAttribute('aria-haspopup','dialog')
})
function syncColors(){
 Array.from($('themes').children).forEach(b=>{
  b.setAttribute('aria-pressed',String(s.preset?b.title===s.preset:String(themes[b.title])===String(s.colors)))
  if(b.dataset.variant===s.variant)return
  b.dataset.variant=s.variant
  const base=themes[b.title]
  const palette=tone(base[0])===s.variant?base:counterpart(base)
  b.style.backgroundColor=palette[0];b.style.color=palette[1]
  Array.from(b.firstChild.children).forEach((dot,i)=>{
   dot.style.background=i===67?'linear-gradient('+palette[3]+' 34%,'+palette[2]+' 34%)':palette[i<67?1:3]
  })
 })
 Array.from($('colors').children).forEach((b,i)=>{
  b.style.setProperty('--color',s.colors[i]);b.title=s.colors[i]
 })
 const value=s.colors[active]
 $('drop').style.background=value;$('hex').value=value.toUpperCase();$('custom').value=value
 Array.from($('palette').children).forEach(b=>b.ariaPressed=String(b.title===value))
}
function paint(value){
 if(s.colors[active]===value.toLowerCase())return
 s.colors[active]=value.toLowerCase();syncColors();schedulePreview(true)
}
for(const color of ['#ffffff','#edece8','#a2a2a2','#505050','#282828','#121213','#ffbdb1','#ff762e','#f4cc52','#cff863','#60d7a2','#51dfce','#f1557c','#b564db','#a398ff','#739cff','#3654ac','#173047']){
 const b=button('palette','',()=>paint(color));b.style.background=color;b.title=b.ariaLabel=color
}
$('palette').onpointermove=e=>{if(e.buttons===1&&e.target.title)paint(e.target.title)}
$('custom').oninput=e=>paint(e.target.value)
$('more').onclick=()=>$('custom').click()
$('hex').oninput=e=>{if(/^#?[a-f\d]{6}$/i.test(e.target.value))paint('#'+e.target.value.slice(-6))}
$('hex').onfocus=e=>e.target.select()
$('done').onclick=()=>$('picker').close()
$('picker').onclick=e=>{if(e.target!==$('picker'))return
 const r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}
function updateTape(input){
 const min=+input.min,max=+input.max,track=input.previousElementSibling
  const f=(input.value-min)/(max-min),diameter=input===day?18:34
  track.style.width='calc('+f*100+'% + '+(1-f)*diameter+'px)'
  track.style.setProperty('--speed',1.2-f+'s')
}
for(const [key,title,min,max,initial] of [['size','Dot size',50,92,60],['margin','Side margins',3,22,13],['position','Vertical position',28,44,31]]){
 const row=document.createElement('div')
 row.innerHTML='<div class="row"><label for="'+key+'">'+title+'</label><output></output><button aria-label="Reset '+title.toLowerCase()+'">↺ Reset</button></div><div class="tape"><div></div><input type="range" id="'+key+'" min="'+min+'" max="'+max+'"></div>'
 $('sliders').append(row)
 const input=$(key),track=input.previousElementSibling
 input.value=s[key]
 function update(){
  s[key]=+input.value
  row.querySelector('output').textContent=input.value+'%'
  updateTape(input)
 }
 input.oninput=()=>{update();if(typeof syncDeviceStatus==='function')syncDeviceStatus();schedulePreview(true)}
 row.querySelector('button').onclick=()=>{input.value=initial;input.oninput()}
 update()
}
updateTape($("zoom"));updateTape($("blur"))
const deviceAppearance=matchMedia('(prefers-color-scheme: dark)')
function followDevice(){
 if(s.mode==='Auto'&&!$('download').disabled){
  switchVariant(deviceAppearance.matches?'Dark':'Light')
  refresh()
 }
}
deviceAppearance.addEventListener('change',followDevice)
if(s.mode==='Auto')switchVariant(deviceAppearance.matches?'Dark':'Light')
function syncShortcut(){
 const auto=s.mode==='Auto'
 $('folderHint').hidden=!auto
 $('getShortcut').textContent='Download shortcut · '+(auto?'Auto':'Single')+' '+(photo.image?'JPG':'PNG')+' ↓'
 $('getShortcut').href='shortcuts/'+(auto?'auto':'single')+'/'+(photo.image?'jpg':'png')+'/Daydrop.shortcut?v=3'
}
document.querySelector('.getPack').onclick=e=>{
 e.preventDefault()
 $('download').scrollIntoView({block:'center'})
 $('download').click()
}
function syncAppearance(){
 syncShortcut()
 const auto=s.mode==='Auto'
 for(const id of ['autoPanel','autoStep','autoPath','autoTest'])$(id).hidden=!auto
 const total=packPlan().count.toLocaleString('en-US')
 document.querySelector('.autoPart').hidden=!auto
 $('fileCount').textContent=total
 $('packYear').textContent=s.year
 $('packMode').textContent=s.mode
 $('packCount').textContent=total+' images'
 $('packMath').textContent=day.max+' days × '+hours.length+' updates'+(auto?' × 2 appearances':'')+' ='
 for(const el of document.querySelectorAll('.prefix'))el.textContent=auto?'Dark/':''
 for(const id of ['appearance','variant'])for(const b of $(id).children){
  b.setAttribute('aria-pressed',String(b.textContent===(id==='appearance'?s.mode:s.variant)))
 }
}
for(const b of $('appearance').children)b.onclick=()=>{
 s.mode=b.textContent
 switchVariant(s.mode==='Auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'Dark':'Light'):s.mode)
 refresh()
}
for(const b of $('variant').children)b.onclick=()=>{switchVariant(b.textContent);refresh()}
year.value=s.year;typeYear()
matchMedia('(prefers-color-scheme: dark)').onchange=e=>{
 try{if(!localStorage.getItem('daydrop-mode')){desiredDark=e.matches;transitionTheme()}}catch{}
}
// Preserve the spring on keyboard activation and taps that finish in one frame.
document.addEventListener('change',e=>{
 const box=e.target
 if(!box.matches('input[type=checkbox]')||reduced.matches)return
 box.animate([{scale:box.checked?'.7':'.85'},{scale:'1.13',offset:.4},{scale:'.97',offset:.73},{scale:'1'}],360)
})

// Keep both directions interruptible and preserve normal anchor history.
let scrollFrame=0
function stopGlide(){cancelAnimationFrame(scrollFrame)}
for(const event of ['wheel','touchstart','pointerdown','keydown','popstate'])
 window.addEventListener(event,stopGlide,{passive:true})
for(const link of document.querySelectorAll('a[href="#guide"],a[href="#sizeGuide"],a.toEditor')){
 link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button)return
  event.preventDefault()
  stopGlide()
  const targetId=link.hash==='#'?'':link.hash.slice(1)
  const down=targetId==='guide'||targetId==='sizeGuide'
  const target=down?$(targetId):document.querySelector('header')
  if(targetId==='sizeGuide'&&target)target.open=true
  const start=scrollY
  const end=down?Math.min(document.documentElement.scrollHeight-innerHeight,start+target.getBoundingClientRect().top):0
  const duration=Math.min(860,360+Math.abs(end-start)*.26)
  const began=performance.now()
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname)
  function glide(now){
   const t=reduced.matches?1:Math.min(1,Math.max(0,(now-began)/duration))
   const eased=t*t*t*(10+t*(-15+6*t))
   window.scrollTo(0,start+(end-start)*eased)
   if(t<1)scrollFrame=requestAnimationFrame(glide)
   else target.focus({preventScroll:true})
  }
  scrollFrame=requestAnimationFrame(glide)
 })
}

// A light tick per 8px tape division, limited during fast swipes.
function installTapeFeedback(){
 if(typeof navigator.vibrate!=='function')return
 let drag=null
 const notch=(input,steps)=>Math.round((input.valueAsNumber-input.min)/(input.max-input.min)*steps)
 for(const input of document.querySelectorAll('.tape input[type="range"]')){
  input.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||!e.isPrimary)return
   const steps=Math.max(1,Math.round((input.clientWidth-(input===day?18:34))/8))
   drag={input,steps,id:e.pointerId,at:notch(input,steps),last:-Infinity}
  })
  input.addEventListener('input',()=>{
   if(drag?.input!==input)return
   const at=notch(input,drag.steps)
   if(at===drag.at)return
   drag.at=at
   const time=performance.now()
   if(time-drag.last<45)return
   drag.last=time
   navigator.vibrate(6)
  })
 }
 const end=e=>{if(drag?.id===e.pointerId)drag=null}
 window.addEventListener('pointerup',end,true)
 window.addEventListener('pointercancel',end,true)
 window.addEventListener('blur',()=>{drag=null})
}
installTapeFeedback()
let pathFeedback
$('copyPath').onclick=async()=>{
 const path=$('testPath').textContent
 try{
  await navigator.clipboard.writeText(path)
  $('copyPath').textContent='Copied'
  clearTimeout(pathFeedback)
  pathFeedback=setTimeout(()=>$('copyPath').textContent='Copy',1500)
 }catch{prompt('Copy test path',path)}
}

const todayButton=$('previewToday')
let deviceDate=now, midnightTimer
function updateToday(){
 const date=new Date()
 const following=+day.value===localDay(deviceDate)
 if(following&&!draft&&deviceDate.toDateString()!==date.toDateString()){
  day.value=localDay(date)
  schedulePreview()
 }
 deviceDate=date
 todayButton.textContent='Today · '+date.toLocaleDateString('en-US',{month:'short',day:'numeric'})
 clearTimeout(midnightTimer)
 midnightTimer=setTimeout(updateToday,new Date(date.getFullYear(),date.getMonth(),date.getDate()+1)-date+100)
}
todayButton.onclick=()=>{
 if($('download').disabled)return
 const date=new Date()
 year.value=date.getFullYear()
 typeYear()
 day.value=localDay(date)
 preview()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateToday()})
window.addEventListener('pageshow',updateToday)
updateToday()
populateDeviceUI()
applyDeviceCanvas()
syncDevice()
setupAssistantUI()
