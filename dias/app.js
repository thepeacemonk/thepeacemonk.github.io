const $=id=>document.getElementById(id), now=new Date(), current=now.getFullYear()
const themes={
 Ember:['#121213','#ffffff','#ff762e','#414143'],
 Linen:['#f8f3e9','#23221f','#d74820','#d6d1c7'],
 Tide:['#102739','#d9f8ff','#51dfce','#385063'],
 Moss:['#192d24','#edf8cb','#cff863','#405845'],
 Petal:['#ffebed','#702541','#ef436e','#e4bcc8']
}
const names=['Heart','Star','Cake','Gift','Sun','Moon','Flag','Crown']
let s={year:current,colors:[...themes.Ember],size:72,position:31,footer:true,special:true,
 events:[['New Year’s Day','01-01',1,true],['Christmas','12-25',3,true]]}
try{Object.assign(s,JSON.parse(localStorage.getItem('dias-v1')))}catch{}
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
const masks=[]
async function loadIcons(){
 for(const svg of icons){
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replaceAll('"24"','"256"'))
  await img.decode()
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d');g.drawImage(img,0,0)
  const pixels=g.getImageData(0,0,256,256).data
  let l=256,t=256,r=0,b=0
  for(let i=0;i<65536;i++)if(pixels[i*4+3]){
   const x=i%256,y=i>>8;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const w=r-l+1,h=b-t+1,d=Math.max(w,h)
  masks.push([c,l-(d-w)/2,t-(d-h)/2,d,d])
 }
}
const ready=loadIcons()
function draw(n,k,ctx=art.getContext("2d"),variant=s.variant){
 const [bg,done,accent,future]=paletteFor(variant)
 ctx.clearRect(0,0,1170,2532)
 const total=+day.max,step=56,d=2*Math.round(step*s.size/200)
 const map=new Map()
 if(s.special)for(const e of s.events)if(e[3]&&valid(e))map.set(index(e[1]),e[2])
 const top=Math.round(25.32*s.position)
 for(let i=1;i<=total;i++){
  const x=585+((i-1)%18-8.5)*step,y=top+Math.floor((i-1)/18)*step
  const color=i<n||i===n&&k===2?done:future
  ctx.save()
  if(map.has(i)){
   // Color the alpha mask on a transparent tile.
   ctx.clearRect(x-d/2,y-d/2,d,d)
   ctx.drawImage(...masks[map.get(i)],x-d/2,y-d/2,d,d)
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
  ctx.fillRect(0,0,1170,2532)
  ctx.drawImage(photo.layer,0,0)
 }
 ctx.fillStyle=bg;ctx.fillRect(0,0,1170,2532)
 ctx.globalCompositeOperation='source-over'
 if(s.footer){
  ctx.textAlign='center';ctx.font='500 34px system-ui';ctx.fillStyle=done
  const left=total-n
  ctx.fillText(left+' '+(left===1?'day left':'days left')+'    ·    '+((n-1+(k+1)/3)*100/total).toFixed(1)+'%',585,top+1210)
 }
}
function preview(){
 updateTape(day)
 $('clock').style.color=s.colors[1]
 $('dateText').textContent=new Date(iso(+day.value)+'T12:00').toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'short'})
 $('time').textContent=hours[stage]+':00'
 $('hours').style.setProperty('--slot',stage)
 Array.from($('hours').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(stage===i)))
 draw(+day.value,stage)
 if(photo.image)$('thumb').getContext("2d").drawImage(art,0,0,234,506)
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
  edit.innerHTML=icons[e[2]]
  edit.append('  '+e[1].replace('-', '/')+' · '+e[0]+(valid(e)?'':' (outside this year)'))
  edit.onclick=()=>openForm(s.events.indexOf(e))
  row.append(edit)
  const remove=document.createElement('button');remove.textContent='×';remove.ariaLabel='Delete '+e[0]
  remove.onclick=()=>{if(confirm('Delete '+e[0]+'?')){s.events.splice(s.events.indexOf(e),1);refresh()}}
  row.append(remove);$('events').append(row)
 }
 syncAppearance()
 syncColors()
 persist()
 ready.then(preview)
}
function persist(){
 try{localStorage.setItem('dias-v1',JSON.stringify(s))}catch{$('status').textContent='Unable to save preferences.'}
}
function choose(i){
 selection=i
 Array.from($('shapes').children).forEach((b,j)=>b.ariaPressed=String(i===j))
}
function openForm(i){
 editing=i
 const e=s.events[i]||['',iso(+day.value).slice(5),0]
 $('title').textContent=i<0?'Add a date':'Edit date'
 $('ename').value=e[0];$('when').min=s.year+'-01-01';$('when').max=s.year+'-12-31'
 $('when').value=s.year+'-'+e[1];$('when').setCustomValidity('')
 choose(e[2]);$('modal').showModal()
}
$('when').oninput=()=>$('when').setCustomValidity('')
$('form').onsubmit=ev=>{
 ev.preventDefault()
 const md=$('when').value.slice(5)
 if(s.events.some((e,i)=>i!==editing&&e[1]===md)){
  $('when').setCustomValidity('This date already exists. Edit it or choose another date.')
  $('when').reportValidity();return
 }
 s.events[editing<0?s.events.length:editing]=[$('ename').value.trim()||'Special date',md,selection,true]
 s.special=true;day.value=index(md);$('modal').close();refresh()
}
$('cancel').onclick=()=>$('modal').close()
$('add').onclick=()=>openForm(-1)
icons.forEach((svg,i)=>{const b=button('shapes','',()=>choose(i));b.innerHTML=svg;b.title=b.ariaLabel=names[i]})
day.max=index('12-31');day.value=index(String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'));day.oninput=preview
Array.from($('hours').children).forEach((b,i)=>b.onclick=()=>{stage=i;preview()
 if(!reduced.matches)b.querySelector('svg').animate([{scale:.72},{scale:1.16,offset:.36},{scale:.97,offset:.7},{scale:1}],410)})
function save(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 if(name.endsWith('.zip')){
  a.textContent='Download ZIP again'
  a.id='retry'
  $('status').after(a)
 }else setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('share').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href.split('#')[0]);$('status').textContent='Link copied!'}catch{prompt('Copy link',location.href)}
}
const encode=(canvas=art,type="image/png")=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),type,.86))
$('single').onclick=async()=>{await ready;save(await encode(),day.value+'-'+hours[stage]+'.png')}
$('download').onclick=async()=>{
 const retry=$('retry')
 if(retry){URL.revokeObjectURL(retry.href);retry.remove()}
 const btn=$('download'),original=btn.textContent,folder='Daydrop-'+s.year
 const controls=document.querySelectorAll('main button,main input')
 controls.forEach(c=>c.disabled=true)
 $('status').textContent='Keep this tab open while your wallpapers are generated.'
 try{
  await ready
  const output=art.cloneNode(), render=output.getContext("2d")
  const chunks=[]
  const variants=s.mode==='Auto'?['Light','Dark']:[s.mode]
  let completed=0,buffer=[],bytes=0
  function flush(){
   if(buffer.length)chunks.push(new Blob(buffer))
   buffer=[];bytes=0
  }
  let error
  const zip=new fflate.Zip((err,data)=>{if(err)error=err;else{buffer.push(data);bytes+=data.length;if(bytes>4194304)flush()}})
  for(const variant of variants)for(let n=1;n<=+day.max;n++)for(let k=0;k<3;k++){
   draw(n,k,render,variant)
   const path=folder+'/'+(variants.length===2?variant+'/':'')+n+'-'+hours[k]
   const file=photo.image?new fflate.ZipPassThrough(path+'.jpg'):new fflate.ZipDeflate(path+'.png',{level:4})
   zip.add(file);file.push(new Uint8Array(await (await encode(output,photo.image?"image/jpeg":"image/png")).arrayBuffer()),true)
   if(error)throw error
   btn.textContent='Generating · '+Math.floor(++completed*100/(day.max*3*variants.length))+'%'
  }
  zip.end();if(error)throw error;flush()
  const blob=new Blob(chunks,{type:'application/zip'})
  save(blob,folder+'.zip')
  $('status').textContent='Pack ready · '+(blob.size/1e6).toFixed(1)+' MB. Follow the instructions below.'
 }catch(err){console.error(err);$('status').textContent='Export failed. Try again on a computer.'}
 finally{controls.forEach(c=>c.disabled=false);btn.textContent=original;preview()}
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
