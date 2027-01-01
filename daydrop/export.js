// Lossless PNG: each independently compressed band ends at a DEFLATE
// sync boundary. Only the active grid row and footer change between frames.
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1
 return n
})
function chunk(type,data){
 const out=new Uint8Array(data.length+12),view=new DataView(out.buffer)
 view.setUint32(0,data.length)
 for(let i=0;i<4;i++)out[i+4]=type.charCodeAt(i)
 out.set(data,8)
 let crc=-1
 for(let i=4;i<out.length-4;i++)crc=crcTable[(crc^out[i])&255]^(crc>>>8)
 view.setUint32(out.length-4,~crc)
 return out
}
function bandEncoder(ctx){
 const {width,height}=ctx.canvas,stride=width*4+1
 const header=new Uint8Array(13),v=new DataView(header.buffer)
 v.setUint32(0,width);v.setUint32(4,height);header.set([8,6],8)
 const ihdr=chunk('IHDR',header),end=chunk('IEND',new Uint8Array())
 const {first,step,footerY,footerHeight}=gridLayout()
 const bands=[]
 let gridIndex
 function band(y,h){
  const pixels=ctx.getImageData(0,y,width,h).data
  const raw=new Uint8Array(stride*h)
  let a=1,b=0
  for(let j=0;j<h;j++){
   const start=j*(stride-1)
   raw.set(pixels.subarray(start,start+stride-1),j*stride+1)
  }
  for(let i=0;i<raw.length;){
   const limit=Math.min(i+5552,raw.length)
   for(;i<limit;i++){a+=raw[i];b+=a}
   a%=65521;b%=65521
  }
  const parts=[]
  const def=new fflate.Deflate({level:4,mem:8},data=>parts.push(data))
  def.push(raw);def.flush(true)
  return {parts,a,b,length:raw.length}
 }
 return async n=>{
  const row=Math.floor((n-1)/18)
  if(!bands.length){
   const ranges=[]
   const pushRange=(y,h,limit=height)=>{
    const start=Math.max(0,y),end=Math.min(limit,y+h)
    if(end>start)ranges.push([start,end-start])
   }
   for(let y=0;y<first;y+=180)pushRange(y,Math.min(180,first-y),footerY)
   gridIndex=ranges.length
   for(let i=0;i<21;i++)pushRange(first+i*step,step,footerY)
   const footerIndex=ranges.length
   pushRange(footerY,footerHeight)
   for(let y=footerY+footerHeight;y<height;y+=180)pushRange(y,Math.min(180,height-y))
   let start=performance.now()
   for(const [y,h] of ranges){
    bands.push(band(y,h))
    if(performance.now()-start>10){
     await new Promise(resolve=>setTimeout(resolve,0))
     start=performance.now()
    }
   }
   bands._footerIndex=footerIndex
  }else{
   const ry=first+row*step,rh=Math.min(step,footerY-ry)
   if(rh>0&&row+gridIndex<bands._footerIndex)bands[row+gridIndex]=band(ry,rh)
   if(s.footer&&bands[bands._footerIndex])bands[bands._footerIndex]=band(footerY,footerHeight)
  }
  let a=1,b=0,len=11
  for(const block of bands){
   b=(b+block.b+(a-1)*block.length)%65521
   a=(a+block.a-1)%65521
   for(const part of block.parts)len+=part.length
  }
  const payload=new Uint8Array(len)
  payload.set([120,1])
  let offset=2
  for(const block of bands)for(const part of block.parts){payload.set(part,offset);offset+=part.length}
  payload.set([1,0,0,255,255],offset)
  new DataView(payload.buffer).setUint32(len-4,b*65536+a)
  const idat=chunk('IDAT',payload)
  const out=new Uint8Array(8+ihdr.length+idat.length+end.length)
  out.set([137,80,78,71,13,10,26,10]);out.set(ihdr,8)
  out.set(idat,8+ihdr.length);out.set(end,out.length-end.length)
  return out
 }
}
async function exportVariant(variant,write){
 const jpeg=!!photo.image
 const output=art.cloneNode()
 const render=output.getContext('2d',{willReadFrequently:!jpeg})
 const png=jpeg?null:bandEncoder(render)
 let lastYield=performance.now()
 try{
  for(let n=1;n<=+day.max;n++)for(let k=0;k<hours.length;k++){
   draw(n,k,render,variant,true)
   if(jpeg){
    const blob=await encode(output,'image/jpeg')
    write(n,k,new Uint8Array(await blob.arrayBuffer()))
   }else write(n,k,await png(n))
   if(performance.now()-lastYield>14){
    await new Promise(resolve=>setTimeout(resolve,0))
    lastYield=performance.now()
   }
  }
 }finally{output.width=output.height=0}
}
let loaderTimer,loaderReset,started
function loader(state){
 const button=$('download'),label=$('downloadLabel')
 clearTimeout(loaderReset);clearInterval(loaderTimer)
 button.dataset.state=state
 if(state==='working'){
  started=performance.now()
  label.textContent='Generating · 0%'
  $('elapsed').textContent='0.0s'
  loaderTimer=setInterval(()=>{$('elapsed').textContent=((performance.now()-started)/1000).toFixed(1)+'s'},100)
 }else{
  label.textContent=state==='done'?'Ready in':'Failed after'
  $('elapsed').textContent=((performance.now()-started)/1000).toFixed(1)+'s'
  loaderReset=setTimeout(()=>{delete button.dataset.state;label.textContent='Download Daydrop';$('elapsed').textContent=''},2200)
 }
}

function packPlan(){
 const variants=s.mode==='Auto'?['Light','Dark']:[s.mode]
 return {variants,count:variants.length*Number(day.max)*hours.length}
}
const sizeLabel=$('packSize')
let estimateRevision=0,estimateTimer,estimating=false,estimateNeeded=true,nearGuide=false
function scheduleEstimate(){
 estimateRevision++
 estimateNeeded=true
 sizeLabel.title='Estimated ZIP size'
 sizeLabel.textContent='…'
 resumeEstimate()
}
function resumeEstimate(){
 clearTimeout(estimateTimer)
 if(estimateNeeded&&nearGuide&&!estimating&&!$('download').disabled)
  estimateTimer=setTimeout(estimatePack,240)
}
function showActualSize(bytes){
 estimateRevision++
 estimateNeeded=false
 clearTimeout(estimateTimer)
 sizeLabel.title='ZIP size'
 sizeLabel.textContent=(bytes/1e6).toFixed(1)+' MB'
}
new IntersectionObserver(([entry])=>{
 nearGuide=entry.isIntersecting
 resumeEstimate()
},{rootMargin:'600px'}).observe(sizeLabel)

async function estimatePack(){
 const revision=estimateRevision
 const stopped=()=>revision!==estimateRevision||!nearGuide||$('download').disabled||draft
 if(stopped())return
 estimating=true
 const canvas=art.cloneNode()
 try{
  await customReady
  const {variants,count}=packPlan()
  const jpeg=!!photo.image,ctx=canvas.getContext('2d',{willReadFrequently:!jpeg})
  let total=0
  // Sample early, middle and late in the year, with each daily fill level.
  for(const variant of variants)for(let k=0;k<hours.length;k++){
   if(stopped())return
   const n=1+Math.floor((k+.5)*day.max/hours.length)
   draw(n,k,ctx,variant)
   const bytes=jpeg?(await encode(canvas,'image/jpeg')).size:(await bandEncoder(ctx)(n)).length
   const path='Daydrop-'+s.year+'/'+(variants.length===2?variant+'/':'')+n+'-'+hours[k]+'.png'
   total+=bytes+92+2*path.length
  }
  if(stopped())return
  estimateNeeded=false
  const mb=total*count/(variants.length*hours.length)/1e6
  sizeLabel.textContent='≈ '+Math.round(mb).toLocaleString('en-US')+' MB'
 }catch{
  if(revision===estimateRevision){
   estimateNeeded=false
   sizeLabel.textContent='—'
  }
 }finally{
  canvas.width=canvas.height=0
  estimating=false
  if(!draft)resumeEstimate()
 }
}
