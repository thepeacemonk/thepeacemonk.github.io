// Read geometry only. Pasted markup never enters the document.
function cleanIcon(source){
 if(source.length>65536||/<!DOCTYPE|<!ENTITY/i.test(source))throw Error()
 const doc=new DOMParser().parseFromString(source.trim(),'image/svg+xml')
 const root=doc.documentElement
 if(root.localName!=='svg'||doc.querySelector('parsererror')||doc.querySelectorAll('*').length>500)throw Error()
 const ns='http://www.w3.org/2000/svg'
 const attrs=new Set('d points x y x1 y1 x2 y2 cx cy r rx ry width height transform fill fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset opacity fill-opacity stroke-opacity'.split(' '))
 function copy(node,depth){
  if(depth>24||!['svg','g','path','circle','ellipse','rect','polygon','polyline','line'].includes(node.localName))throw Error()
  const el=document.createElementNS(ns,node.localName)
  for(const a of node.attributes){
   if(!attrs.has(a.name))continue
   if(/url|[\\<>]/i.test(a.value))throw Error()
   el.setAttribute(a.name,a.value)
  }
  for(const child of node.children)if(!['title','desc','metadata'].includes(child.localName))el.append(copy(child,depth+1))
  return el
 }
 const out=copy(root,0)
 const view=root.getAttribute('viewBox')||'0 0 '+(parseFloat(root.getAttribute('width'))||24)+' '+(parseFloat(root.getAttribute('height'))||24)
 const bounds=view.trim().split(/[\s,]+/).map(Number)
 if(bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]<=0||bounds[3]<=0)throw Error()
 out.setAttribute('viewBox',bounds.join(' '))
 out.setAttribute('width','256');out.setAttribute('height','256')
 return new XMLSerializer().serializeToString(out)
}
const customReady=ready.then(async()=>{
 for(const e of s.events)if(typeof e[2]==='string'){
  try{masks.set(e[2],await iconMask(cleanIcon(e[2])))}catch{$('status').textContent='A saved icon could not be loaded. Edit the date to replace it.'}
 }
})
const modal=$('modal'),month=$('month'),code=$('svgCode')
const fmt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
for(let i=0;i<12;i++)month.add(new Option(new Date(2024,i,1).toLocaleString('en-US',{month:'long'}),i))
for(const name of ['Su','Mo','Tu','We','Th','Fr','Sa']){
 const el=document.createElement('small');el.textContent=name;$('week').append(el)
}
function occupied(md){return s.events.some(e=>e!==draft.original&&e[1]===md)}
function calendar(direction=0){ showMonth();
 const m=+month.value,grid=$('dates')
 $('prev').disabled=m===0;$('next').disabled=m===11
 grid.replaceChildren()
 const count=new Date(Date.UTC(s.year,m+1,0)).getUTCDate()
 for(let n=1;n<=count;n++){
  const date=new Date(Date.UTC(s.year,m,n)),md=date.toISOString().slice(5,10)
  const b=button('dates',n,()=>{
   draft.md=md;calendar();live()
   $('dates').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  })
  if(n===1)b.style.gridColumnStart=date.getUTCDay()+1
  b.setAttribute('aria-pressed',String(md===draft.md))
  b.ariaLabel=fmt.format(date)
  if(occupied(md)){b.className='taken';b.title='Already in use'}
  if(s.year===current&&m===now.getMonth()&&n===now.getDate())b.setAttribute('aria-current','date')
 }
 if(direction&&!reduced.matches)grid.animate([{opacity:.25,translate:18*Math.sign(direction)+'px 0'},{opacity:1,translate:'0 0'}],{duration:240,easing:'ease-out'})
}
function moveMonth(m){
 const old=+draft.md.slice(0,2)-1
 const n=Math.min(+draft.md.slice(3),new Date(Date.UTC(s.year,m+1,0)).getUTCDate())
 month.value=m;draft.md=new Date(Date.UTC(s.year,m,n)).toISOString().slice(5,10)
 calendar(m-old);live()
}
month.onchange=()=>moveMonth(+month.value)
$('prev').onclick=()=>moveMonth(+month.value-1)
$('next').onclick=()=>moveMonth(+month.value+1)
function live(){
 const n=index(draft.md)
 day.value=n;preview()
 $('selectedDay').textContent=fmt.format(new Date(iso(n)))
 const x=585+((n-1)%18-8.5)*56,y=Math.round(25.32*s.position)+Math.floor((n-1)/18)*56
 $('sample').getContext('2d').drawImage(art,x-84,y-28,168,56,0,0,168,56)
 const error=occupied(draft.md)?'This day already has an event. Choose another date.':draft.error
 $('issue').textContent=error||''
 $('saveDate').disabled=!!error||!draft.mask
}
let revision=0
async function updateIcon(custom){
 const request=++revision
 $('gallery').setAttribute('aria-pressed',String(!custom))
 $('paste').setAttribute('aria-pressed',String(custom))
 code.hidden=!custom;$('shapes').hidden=custom
 Array.from($('shapes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(!custom&&i===selection)))
 draft.error=''
 if(!custom){draft.icon=selection;draft.mask=masks.get(selection);live();return}
 draft.mask=null;live()
 try{
  const svg=cleanIcon(code.value)
  const mask=await iconMask(svg)
  if(request!==revision)return
  draft.icon=code.value.trim();draft.mask=mask
 }catch{
  if(request!==revision)return
  draft.error=code.value.trim()?'Use a visible SVG with basic shapes or paths, without scripts, styles or links.':'Paste an SVG to preview it in your wallpaper colors.'
 }
 live()
}
icons.forEach((svg,i)=>{
 const b=button('shapes','',()=>{selection=i;updateIcon(false)})
 b.innerHTML=svg;b.title=b.ariaLabel=names[i]
})
$('gallery').onclick=()=>updateIcon(false)
$('paste').onclick=()=>{updateIcon(true);code.focus()}
code.oninput=()=>updateIcon(true)
async function openForm(i){
 await customReady
 if(modal.open)return
 editing=i
 const original=s.events[i]
 draft={original,previous:day.value,md:original&&valid(original)?original[1]:iso(+day.value).slice(5)}
 if(!original)for(let step=0;step<+day.max&&occupied(draft.md);step++){
  draft.md=iso((+day.value+step)%day.max+1).slice(5)
 }
 const custom=typeof original?.[2]==='string'
 selection=custom?0:original?.[2]??0
 code.value=custom?original[2]:''
 $('title').textContent=i<0?'Add a date':'Edit date'
 $('ename').value=original?.[0]||''
 $('calYear').textContent=s.year
 month.value=+draft.md.slice(0,2)-1
 calendar();updateIcon(custom)
 modal.showModal();modal.scrollTop=0
 if(!reduced.matches)modal.animate([
  {opacity:0,transform:'translateY(18px) scale(.94)'},
  {opacity:1,transform:'translateY(-2px) scale(1.008)',offset:.69},
  {opacity:1,transform:'none'}
 ],{duration:340,easing:'cubic-bezier(.22,.8,.32,1)'})
}
async function closeDate(saved){
 if(!modal.open||modal.classList.contains('closing'))return
 revision++
 modal.classList.add('closing')
 $('form').inert=true
 if(!reduced.matches){
  const exit=modal.animate([
   {opacity:0,transform:'translateY(12px) scale(.96)'}
  ],{duration:180,easing:'cubic-bezier(.4,0,.8,.5)',fill:'forwards'})
  await exit.finished.catch(()=>{})
  exit.cancel()
 }
 if(!saved)day.value=draft.previous
 draft=null
 modal.close()
 modal.classList.remove('closing')
 $('form').inert=false
 if(saved)refresh()
 else{preview();resumeEstimate()}
}
function dismiss(){
 closeDate(false)
}
modal.oncancel=e=>{e.preventDefault();dismiss()}
$('cancel').onclick=dismiss
$('add').onclick=()=>openForm(-1)
$('form').onsubmit=e=>{
 e.preventDefault()
 if(!draft?.mask||modal.classList.contains("closing")||occupied(draft.md))return
 const item=[$('ename').value.trim()||'Special date',draft.md,draft.icon,true]
 const old=draft.original?.[2]
 if(typeof draft.icon==='string')masks.set(draft.icon,draft.mask)
 s.events[editing<0?s.events.length:editing]=item
 if(typeof old==='string'&&!s.events.some(e=>e[2]===old))masks.delete(old)
 s.special=true;closeDate(true)
}

// Spring Dropdown adapted from DesignBookmark for the calendar.
const monthBox=document.createElement('div')
monthBox.className='monthBox'
monthBox.innerHTML='<button type="button" id="monthTrigger" role="combobox" aria-label="Month" aria-expanded="false" aria-controls="monthMenu"><b></b><svg viewBox="0 0 20 20"><path d="m5 8 5 5 5-5"/></svg></button><div id="monthMenu" role="listbox" aria-label="Months"><div class="monthHover"></div></div>'
month.after(monthBox)
const trigger=$('monthTrigger'),menu=$('monthMenu'),highlight=menu.firstChild
let pointed=0,closeTimer
const isOpen=()=>trigger.getAttribute('aria-expanded')==='true'
function showMonth(){
 const label=trigger.firstChild,name=month.selectedOptions[0].text
 if(name!==label.textContent){
  label.textContent=name
  if(modal.open&&!reduced.matches)label.animate([{translate:'0 16px',opacity:0},{translate:'0 -2px',offset:.7},{translate:'0 0',opacity:1}],320)
 }
 monthItems.forEach((item,i)=>item.setAttribute('aria-selected',String(i===month.selectedIndex)))
}
function pointMonth(i,scroll=true){
 pointed=Math.min(11,Math.max(0,i))
 const item=monthItems[pointed]
 trigger.setAttribute('aria-activedescendant',item.id)
 highlight.style.transform='translateY('+item.offsetTop+'px)'
 if(scroll){
  if(item.offsetTop<menu.scrollTop+6)menu.scrollTop=item.offsetTop-6
  if(item.offsetTop+44>menu.scrollTop+menu.clientHeight)menu.scrollTop=item.offsetTop+44-menu.clientHeight
 }
}
function dropdown(open){
 clearTimeout(closeTimer)
 trigger.setAttribute('aria-expanded',String(open))
 menu.inert=!open
 if(!open){trigger.removeAttribute('aria-activedescendant');return}
 const room=modal.getBoundingClientRect().bottom-trigger.getBoundingClientRect().bottom-18
 menu.style.maxHeight=Math.min(278,Math.max(105,room))+'px'
 menu.scrollTop=month.selectedIndex*38-90
 pointMonth(month.selectedIndex)
 if(!reduced.matches)monthItems.forEach(item=>{
  const y=item.offsetTop-menu.scrollTop
  if(y>=-38&&y<menu.clientHeight)item.animate([{opacity:0,translate:'0 -14px'},{opacity:1,translate:'0 0'}],{duration:310,delay:Math.max(0,y)*.65,easing:'cubic-bezier(.22,1.3,.34,1)',fill:'backwards'})
 })
}
function selectMonth(i){
 moveMonth(i)
 trigger.focus({preventScroll:true})
 if(!reduced.matches)trigger.animate([{scale:.955},{scale:1.03},{scale:1}],290)
 clearTimeout(closeTimer)
 closeTimer=setTimeout(()=>dropdown(false),reduced.matches?0:210)
}
const monthItems=Array.from(month.options,(opt,i)=>{
 const item=button('monthMenu',opt.text,()=>selectMonth(i))
 item.id='monthOpt'+i;item.tabIndex=-1;item.setAttribute('role','option')
 item.insertAdjacentHTML('beforeend','<svg viewBox="0 0 20 20"><path d="m3 10 5 5 9-10"/></svg>')
 item.onpointermove=e=>{if(e.pointerType==='mouse')pointMonth(i,false)}
 item.onmousedown=e=>e.preventDefault()
 return item
})
dropdown(false)
trigger.onclick=()=>dropdown(!isOpen())
trigger.onkeydown=e=>{
 if(!isOpen()&&!['ArrowDown','ArrowUp'].includes(e.key))return
 if(e.key==='Tab'){dropdown(false);return}
 if(!['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(e.key))return
 e.preventDefault()
 if(!isOpen())return dropdown(true)
 if(e.key==='Escape')return dropdown(false)
 if(['Enter',' '].includes(e.key))return selectMonth(pointed)
 pointMonth(e.key==='Home'?0:e.key==='End'?11:pointed+(e.key==='ArrowUp'?-1:1))
}
modal.addEventListener('pointerdown',e=>{if(!monthBox.contains(e.target))dropdown(false)})
modal.addEventListener('close',()=>dropdown(false))
