const $=id=>document.getElementById(id), now=new Date(), current=now.getFullYear()
const themes={
 Ember:['#121213','#ffffff','#ff762e','#414143'],
 Linen:['#f8f3e9','#23221f','#d74820','#d6d1c7'],
 Tide:['#102739','#d9f8ff','#51dfce','#385063'],
 Moss:['#192d24','#edf8cb','#cff863','#405845'],
 Petal:['#ffebed','#702541','#ef436e','#e4bcc8']
}
const names=['Heart','Star','Cake','Gift','Sun','Moon','Flag','Crown']
let s={year:current,device:'default',colors:[...themes.Ember],size:60,position:31,margin:13,footer:true,special:true,
 events:[['New Year’s Day','01-01',1,true],['Christmas','12-25',3,true]]}
try{
 const saved=JSON.parse(localStorage.getItem('dias-v1'))
 Object.assign(s,saved)
 if(saved?.margin==null&&s.size===72)s.size=60
}catch{}
for(const e of s.events){
 if(e[0]==='Ano Novo'&&e[1]==='01-01')e[0]='New Year’s Day'
 if(e[0]==='Natal'&&e[1]==='12-25')e[0]='Christmas'
}
function tone(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(h=>parseInt(h,16))
 return r*.299+g*.587+b*.114>145?'Light':'Dark'
}
function counterpart(colors){
 return colors.map((hex,i)=>{
  if(i===2)return hex
  const rgb=hex.slice(1).match(/../g).map(h=>parseInt(h,16))
  const sum=Math.max(...rgb)+Math.min(...rgb)
  return '#'+rgb.map(v=>(v+255-sum).toString(16).padStart(2,'0')).join('')
 })
}
s.variant ||= tone(s.colors[0])
s.mode ||= s.variant
s.other ||= counterpart(s.colors)
function paletteFor(variant){return variant===s.variant?s.colors:s.other}
function switchVariant(variant){
 if(variant!==s.variant){
  const old=s.colors;s.colors=s.other;s.other=old
  s.variant=variant
 }
}
let stage=1, selection=0, editing=-1
const day=$('day'),art=$('art'),ctx=art.getContext('2d'),hours=['08','16','22']
const index=md=>1+(Date.parse(s.year+'-'+md+'T00:00:00Z')-Date.UTC(s.year,0,1))/86400000
const iso=n=>new Date(Date.UTC(s.year,0,n)).toISOString().slice(0,10)
const valid=e=>iso(index(e[1])).slice(5)===e[1]
const button=(parent,label,fn)=>{
 const el=document.createElement('button')
 el.type='button';el.textContent=label;el.onclick=fn;$(parent).append(el);return el
}
const masks=new Map()
let draft=null
async function iconMask(svg){
  const img=new Image()
  const url=URL.createObjectURL(new Blob([svg.replace('width="24" height="24"','width="256" height="256"')],{type:'image/svg+xml'}))
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d')
  try{
   img.src=url;await img.decode();g.drawImage(img,0,0,256,256)
  }finally{img.removeAttribute('src');URL.revokeObjectURL(url)}
  const pixels=g.getImageData(0,0,256,256).data
  let l=256,t=256,r=0,b=0
  for(let i=0;i<65536;i++)if(pixels[i*4+3]){
   const x=i%256,y=i>>8;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const w=r-l+1,h=b-t+1,d=Math.max(w,h)
  if(d<=0)throw Error('Empty icon')
  return [c,l-(d-w)/2,t-(d-h)/2,d,d]
}
const ready=Promise.all(icons.map(async(svg,i)=>masks.set(i,await iconMask(svg))))
// The renderer, incremental PNG bands and date sample share pixel boundaries.
function gridLayout(){
 const {width,height}=art,scale=width/1560
 const step=Math.round(width*(1-2*s.margin/100)/18)
 const top=Math.round(height*s.position/100)
 const first=top-Math.floor(step/2)
 const footerHeight=Math.round(112*scale)
 const footerY=Math.min(first+21*step,height-footerHeight)
 return {width,height,scale,step,top,first,footerY,footerHeight,
  x:n=>Math.round(width/2+((n-1)%18-8.5)*step),
  y:n=>top+Math.floor((n-1)/18)*step}
}
function draw(n,k,ctx=art.getContext("2d"),variant=s.variant,incremental=false){
 const [bg,done,accent,future]=paletteFor(variant)
 const partial=incremental&&(n>1||k>0)
 const grid=gridLayout(),{width,height,step,footerY,footerHeight}=grid
 if(partial){
  ctx.save();ctx.beginPath()
  ctx.rect(grid.x(n)-Math.floor(step/2),grid.y(n)-Math.floor(step/2),step,step)
  if(s.footer)ctx.rect(0,footerY,width,footerHeight)
  ctx.clip()
 }
 ctx.clearRect(0,0,width,height)
 const total=+day.max,d=2*Math.round(step*s.size/200)
 const map=new Map()
 if(s.special||draft)for(const e of s.events)if(e[3]&&valid(e)&&e!==draft?.original&&masks.has(e[2]))map.set(index(e[1]),masks.get(e[2]))
 if(draft?.mask)map.set(index(draft.md),draft.mask)
 for(let i=partial?n:1;i<=(partial?n:total);i++){
  const x=grid.x(i),y=grid.y(i)
  const color=i<n||i===n&&k===2?done:future
  ctx.save()
  if(map.has(i)){
   // Color the alpha mask on a transparent tile.
   ctx.clearRect(x-d/2,y-d/2,d,d)
   ctx.imageSmoothingQuality="high";ctx.drawImage(...map.get(i),x-d/2,y-d/2,d,d)
   ctx.beginPath();ctx.rect(x-d/2,y-d/2,d,d);ctx.clip()
   ctx.globalCompositeOperation='source-atop'
  }else{
   ctx.beginPath();ctx.arc(x,y,d/2,0,2*Math.PI);ctx.clip()
  }
  ctx.fillStyle=color;ctx.fillRect(x-d/2,y-d/2,d,d)
  if(i===n&&k<2){
   ctx.fillStyle=accent;const h=d*(k+1)/3
   ctx.fillRect(x-d/2,y+d/2-h,d,h)
  }
  ctx.restore()
 }
 ctx.globalCompositeOperation='destination-over'
 if(photo.image){
  ctx.fillStyle=variant==='Dark'?'rgba(0,0,0,.46)':'rgba(255,255,255,.22)'
  ctx.fillRect(0,0,width,height)
  ctx.drawImage(photo.layer,0,0)
 }
 ctx.fillStyle=bg;ctx.fillRect(0,0,width,height)
 ctx.globalCompositeOperation='source-over'
 if(s.footer){
  ctx.textAlign='center';ctx.font=`500 ${Math.round(44*grid.scale)}px system-ui`;ctx.fillStyle=done
  const left=total-n
  ctx.fillText(left+' '+(left===1?'day left':'days left')+'    ·    '+((n-1+(k+1)/3)*100/total).toFixed(1)+'%',width/2,footerY+Math.round(76*grid.scale))
 }
 if(partial)ctx.restore()
}
let pendingPreview=0,dirty=false
function schedulePreview(saveChanges=false){
 dirty ||= saveChanges===true
 if(!pendingPreview)pendingPreview=requestAnimationFrame(()=>{
  pendingPreview=0
  if(dirty){persist();dirty=false}
  preview()
 })
}
addEventListener('pagehide',()=>{if(dirty)persist()})
function preview(){
 updateTape(day)
 $('clock').style.color=s.colors[1]
 $('dateText').textContent=new Date(iso(+day.value)+'T12:00').toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'short'})
 $('time').textContent=hours[stage]+':00'
 $('hours').style.setProperty('--slot',stage)
 Array.from($('hours').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(stage===i)))
 draw(+day.value,stage)
 if(photo.image){const t=$('thumb');t.getContext("2d").drawImage(art,0,0,t.width,t.height)}
}
function refresh(){
 day.max=index('12-31')
 document.querySelectorAll('.yr').forEach(el=>el.textContent=s.year)
 $('special').checked=s.special
 $('events').replaceChildren()
 $('events').hidden=!s.special
 for(const e of [...s.events].sort((a,b)=>a[1].localeCompare(b[1]))){
  const row=document.createElement('div');row.className='row'
  const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=e[3];toggle.ariaLabel=e[0]
  toggle.onchange=()=>{e[3]=toggle.checked;persist();preview()}
  row.append(toggle)
  const edit=document.createElement('button');edit.className='edit'
  if(typeof e[2]==='number')edit.innerHTML=icons[e[2]]
  else{
   const tile=document.createElement('canvas')
   tile.width=tile.height=64;edit.append(tile)
   customReady.then(()=>{
    const mask=masks.get(e[2])
    if(!mask)return
    const g=tile.getContext('2d');g.drawImage(...mask,0,0,64,64)
    g.globalCompositeOperation='source-in';g.fillStyle='black';g.fillRect(0,0,64,64)
   })
  }
  const info=document.createElement('div'),date=document.createElement('small')
  date.textContent=fmt.format(new Date('2000-'+e[1]+'T00:00:00Z'))+(valid(e)?'':' · Outside this year')
  info.append(e[0],date)
  edit.append(info)
  edit.ariaLabel='Edit '+e[0]+', '+date.textContent
  edit.onclick=()=>openForm(s.events.indexOf(e))
  row.append(edit)
  const remove=document.createElement('button');remove.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18M9 6V3h6v3M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7"/></svg>' ;remove.ariaLabel='Delete '+e[0]
  remove.onclick=()=>{if(confirm('Delete '+e[0]+'?')){s.events.splice(s.events.indexOf(e),1)
   if(typeof e[2]==='string'&&!s.events.some(other=>other[2]===e[2]))masks.delete(e[2])
   refresh()}}
  row.append(remove);$('events').append(row)
 }
 syncAppearance()
 syncColors()
 if(typeof syncDevice==='function')syncDevice()
 persist()
 customReady.then(preview)
}
function persist(){
 scheduleEstimate()
 try{localStorage.setItem('dias-v1',JSON.stringify(s))}catch{$('status').textContent='Unable to save preferences.'}
}
function localDay(date){
 const month=date.getMonth(),d=date.getDate()
 const last=new Date(Date.UTC(s.year,month+1,0)).getUTCDate()
 return 1+(Date.UTC(s.year,month,Math.min(last,d))-Date.UTC(s.year,0,1))/86400000
}
day.max=index('12-31')
day.value=localDay(now)
day.oninput=()=>schedulePreview()
Array.from($('hours').children).forEach((b,i)=>b.onclick=()=>{stage=i;preview()
 if(!reduced.matches)b.querySelector('svg').animate([{scale:.72},{scale:1.16,offset:.36},{scale:.97,offset:.7},{scale:1}],410)})
function save(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 if(name.endsWith('.zip')){
  a.textContent='Download ZIP again'
  a.id='retry'
  $('status').after(a)
  const expiry=setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},120000)
  a.release=()=>{clearTimeout(expiry);URL.revokeObjectURL(a.href);a.remove()}
 }else setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('share').onclick=async()=>{
 try{await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]').href);$('status').textContent='Link copied!'}catch{prompt('Copy link',document.querySelector('link[rel=canonical]').href)}
}
const encode=(canvas=art,type="image/png")=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),type,.92))
$('single').onclick=async()=>{await customReady;save(await encode(),day.value+'-'+hours[stage]+'.png')}
$('download').onclick=async()=>{
 const retry=$('retry')
 retry?.release()
 const btn=$('downloadLabel'),folder='Daydrop-'+s.year
 const controls=document.querySelectorAll('main button,main input')
 controls.forEach(c=>c.disabled=true)
 loader('working')
 $('status').textContent='Keep this tab open while your wallpapers are generated.'
 try{
  await customReady
  if(photoFrame){cancelAnimationFrame(photoFrame);photoFrame=0;renderPhoto()}
  await new Promise(resolve=>setTimeout(resolve,0))
  const chunks=[]
  const {variants,count}=packPlan()
  let completed=0,buffer=[],bytes=0
  function flush(){
   if(buffer.length)chunks.push(new Blob(buffer))
   buffer=[];bytes=0
  }
  let error
  const zip=new fflate.Zip((err,data)=>{if(err)error=err;else{buffer.push(data);bytes+=data.length;if(bytes>4194304)flush()}})
  // Use the same signed file as the standalone download. No design data leaves the device.
  const shortcutPath=$('getShortcut').href
  let included=false
  try{
   const response=await fetch(shortcutPath,{signal:AbortSignal.timeout(10000)})
   if(response.ok){
    const bytes=new Uint8Array(await response.arrayBuffer())
    if(bytes.length>20000&&String.fromCharCode(...bytes.subarray(0,4))==='AEA1'){
     const shortcut=new fflate.ZipPassThrough(folder+'/Daydrop.shortcut')
     zip.add(shortcut);shortcut.push(bytes,true)
     included=true
    }
   }
  }catch{/* Keep wallpaper export available offline. */}
  if(error)throw error
  let percent=0
  for(const variant of variants)await exportVariant(variant,(n,k,data)=>{
   const path=folder+'/'+(variants.length===2?variant+'/':'')+n+'-'+hours[k]
   const file=new fflate.ZipPassThrough(path+(photo.image?'.jpg':'.png'))
   zip.add(file);file.push(data,true)
   if(error)throw error
   const next=Math.floor(++completed*100/count)
   if(next!==percent){percent=next;btn.textContent='Generating · '+next+'%'}
  })
  zip.end();if(error)throw error;flush()
  const blob=new Blob(chunks,{type:'application/zip'})
  save(blob,folder+'.zip');loader('done')
  showActualSize(blob.size)
  if(included)$('status').textContent='ZIP ready · Wallpapers and shortcut included.'
  else{
   const link=document.createElement('a')
   link.href=shortcutPath;link.download='Daydrop.shortcut';link.textContent='Download the shortcut separately'
   $('status').replaceChildren('Wallpapers only. ',link,' when online.')
  }
 }catch(err){loader("error");console.error(err);$('status').textContent='Export failed. Try again on a computer.'}
 finally{controls.forEach(c=>c.disabled=false);preview();resumeEstimate()}
}
function updatePeek(){
 const panel=document.querySelector('.editor').getBoundingClientRect()
 document.body.classList.toggle('showPeek',panel.top<innerHeight*0.45&&panel.bottom>innerHeight*0.55)
}
addEventListener('scroll',updatePeek,{passive:true})
$('peek').onclick=()=>{
 const main=document.querySelector('main')
 const open=!document.body.classList.contains('peeking')
 main.style.paddingTop=open?(document.querySelector('.stage').offsetHeight+36)+'px':''
 document.body.classList.toggle('peeking',open)
 $('peek').textContent=open?'Back to editing':'Preview'
}
updatePeek()
