const photo={image:null,x:.5,y:.5,zoom:100,blur:0,layer:art.cloneNode(false)}
const thumb=$('thumb'),photoFile=$('photoFile')
let photoFrame=0
function crop(){
 const scale=Math.max(art.width/photo.image.naturalWidth,art.height/photo.image.naturalHeight)*photo.zoom/100
 return [photo.image.naturalWidth*scale,photo.image.naturalHeight*scale]
}
function renderPhoto(){
 scheduleEstimate()
 photoFrame=0
 if(!photo.image)return
 const [w,h]=crop(),{width:W,height:H}=art
 const g=photo.layer.getContext('2d')
 g.imageSmoothingQuality="high"
 const radius=photo.blur*.87
 g.clearRect(0,0,W,H)
 // Extend the edges before filtering to avoid transparent borders.
 const pad=Math.ceil(radius*3)
 const x=(W-w)*photo.x,y=(H-h)*photo.y
 if(!radius)g.drawImage(photo.image,x,y,w,h)
 else{
  const scratch=document.createElement('canvas')
  const factor=Math.min(1,6/radius)
  scratch.width=Math.ceil((W+pad*2)*factor);scratch.height=Math.ceil((H+pad*2)*factor)
  const c=scratch.getContext('2d')
  c.scale(factor,factor);c.translate(pad,pad)
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
   c.save();c.translate(dx>0?2*W:0,dy>0?2*H:0);c.scale(dx?-1:1,dy?-1:1)
   c.beginPath();c.rect(0,0,W,H);c.clip();c.drawImage(photo.image,x,y,w,h);c.restore()
  }
  if('filter' in g){
   g.save();g.filter='blur('+radius+'px)'
   g.drawImage(scratch,-pad,-pad,scratch.width/factor,scratch.height/factor);g.restore()
  }else{
   const tiny=document.createElement('canvas')
   tiny.width=Math.ceil(W/(radius*1.6));tiny.height=Math.ceil(H/(radius*1.6))
   tiny.getContext('2d').drawImage(scratch,pad*factor,pad*factor,W*factor,H*factor,0,0,tiny.width,tiny.height)
   g.drawImage(tiny,0,0,W,H);tiny.width=0
  }
  scratch.width=0
 }
 preview()
}
function queuePhoto(){
 cancelAnimationFrame(photoFrame)
 photoFrame=requestAnimationFrame(renderPhoto)
}
function photoUI(){
 syncShortcut()
 const on=!!photo.image
 $('photoPanel').hidden=!on
 $('upload').textContent=on?'Replace':'＋ Choose image'
 document.querySelectorAll('.ext').forEach(el=>el.textContent=on?'.jpg':'.png')
 $('photoStatus').textContent=''
 if(on)renderPhoto()
 else {preview();scheduleEstimate()}
}
$('upload').onclick=()=>photoFile.click()
photoFile.onchange=async()=>{
 const file=photoFile.files[0]
 if(!file)return
 photoFile.value=''
 const url=URL.createObjectURL(file),image=new Image()
 $('download').disabled=$('upload').disabled=true
 try{
  image.src=url;await image.decode();await ready
  if(!photo.layer.width||photo.layer.width!==art.width||photo.layer.height!==art.height){photo.layer.width=art.width;photo.layer.height=art.height}
  photo.image=image;photo.x=photo.y=.5
  photoUI()
 }catch{$('photoStatus').textContent='Unable to open this image. Try a JPG or PNG.'}
 finally{URL.revokeObjectURL(url);$('download').disabled=$('upload').disabled=false;resumeEstimate()}
}
$('removePhoto').onclick=()=>{
 cancelAnimationFrame(photoFrame);photoFrame=0;photo.image=null;photo.layer.width=0;thumb.width=234;thumb.height=Math.round(234*art.height/art.width);photoUI()
}
$('recenter').onclick=()=>{photo.x=photo.y=.5;renderPhoto()}
for(const [key,title,min,max] of [['zoom','Zoom',100,300],['blur','Blur',0,100]]){
 const row=document.createElement('div')
 row.innerHTML='<div class="row"><label for="'+key+'">'+title+'</label><output>'+min+'%</output><button>↺ Reset</button></div><div class="tape"><div></div><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" value="'+min+'"></div>'
 $('photoRanges').append(row)
 const input=$(key)
 input.oninput=()=>{
  photo[key]=+input.value
  row.querySelector('output').textContent=input.value+'%'
  updateTape(input);queuePhoto()
 }
 row.querySelector('button').onclick=()=>{input.value=min;input.oninput()}
}
for(const canvas of [thumb,art]){
 let origin
 canvas.onpointerdown=e=>{
  if(!photo.image||$('download').disabled)return
  const [w,h]=crop()
  origin={x:e.clientX,y:e.clientY,left:photo.x,top:photo.y,w:w-art.width,h:h-art.height}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!origin||!canvas.hasPointerCapture(e.pointerId)||$('download').disabled)return
  const scale=art.width/canvas.clientWidth
  const clamp=n=>Math.max(0,Math.min(1,n))
  if(origin.w>1)photo.x=clamp(origin.left-(e.clientX-origin.x)*scale/origin.w)
  if(origin.h>1)photo.y=clamp(origin.top-(e.clientY-origin.y)*scale/origin.h)
  queuePhoto()
 }
}
