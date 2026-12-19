import {frame} from './mv'
export const pics=[0,1,2].map(n=>{const img=new Image();img.src=ASSETS[n];return img})
export const palettes=['#ffffff','#d2fa78','#ffdc6a','#ff9991','#a6d9ff','#c6abff']
export const presets=[
 {title:'落日余晖',font:0,motion:11,color:'#ffffff',dim:16},
 {title:'星夜微光',font:1,motion:11,color:'#ffffff',dim:4},
 {title:'水墨留白',font:0,motion:11,color:'#251f1b',dim:0},
 {title:'Rhythm 大屏',font:3,motion:12,color:'#cbff21',dim:0}
]
const fonts=['400 100px Brush,Manrope,STKaiti,serif','500 100px "Songti SC","STSong",Georgia,serif','600 100px Manrope,"PingFang SC",sans-serif','900 100px Manrope,"PingFang SC",sans-serif']
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3
const segmenter=new Intl.Segmenter('zh',{granularity:'grapheme'})
function split(s){return Array.from(segmenter.segment(s),q=>q.segment)}
function linesFor(g,text,limit){
 const rows=[];let row='',w=0
 for(let word of text.match(/[a-zA-Z0-9'’]+\s?|./gu)||[]){
  let width=g.measureText(word).width
  if(width>limit&&word.length>1){
   for(let c of split(word)){let size=g.measureText(c).width;if(w+size>limit&&row){rows.push(row.trim());row='';w=0}row+=c;w+=size}
   continue
  }
  if(w+width>limit&&row){rows.push(row.trim());row='';w=0}
  row+=word;w+=width
 }
 if(row.trim())rows.push(row.trim())
 return rows.length?rows:['']
}
export function render(canvas,t,idx,lines,duration,style,thumb=false){
 if(style.motion===12)return rhythm(canvas,t,idx,lines,duration,style,thumb)
 const g=canvas.getContext('2d',{alpha:false}),W=canvas.width,H=canvas.height,portrait=H>W
 const {theme,font,color,dim,motion,size}=style
 let line=lines[idx],text=line?.text||'',start=line?.start||0,len=Math.max(.05,(lines[idx+1]?.start??duration)-start),p=clamp((t-start)/len),dt=t-start
 const inTime=Math.min(.57,len*.34),entry=ease(dt/inTime),fade=clamp((len-dt)/Math.min(.3,len*.19))
 g.save()
 if(theme===3&&motion>=7){atmosphere(g,W,H,t,theme)}else if(theme===3){
 g.fillStyle='#101113';g.fillRect(0,0,W,H)
 g.save();g.translate(W*.5,H*.5);g.rotate(-.11);g.font=fonts[3];g.scale(W/410,W/410);g.textAlign='center';g.textBaseline='middle'
 let word=text||'',stride=g.measureText(word).width+44
 g.strokeStyle=color+'52';g.lineWidth=.85
 for(let r=-6;r<=6;r++){
 if(!r&&motion!==6)continue
 for(let k=-2;k<=2;k++)g.strokeText(word,k*stride+(r%2?1:-1)*((t*33)%stride),r*104)
 }
 g.restore()
 }else{
 let img=pics[theme],scale=Math.max(W/img.width,H/img.height)*(1.21+.105*Math.sin(t*.88)),w=img.width*scale,h=img.height*scale
 g.drawImage(img,(W-w)*.5+(W-w)*.39*Math.cos(t*.56),(H-h)*(.5+.32*Math.sin(t*.61)),w,h)
 }
 if(theme!==3)atmosphere(g,W,H,t,theme)
 g.fillStyle='rgba(0,0,0,'+dim/100+')';g.fillRect(0,0,W,H)
 if(theme<3&&!thumb){
 for(let i=0;i<70;i++){
 let x=((i*.618+t*.004+.009*Math.sin(t*.45+i))%1)*W,y=(1-((i*.327+t*(.012+.004*(i%4)))%1))*H
 g.fillStyle=theme===2?'#563a27':theme===1?'#e7faff':'#ffe6a4'
 g.globalAlpha=(.46+.33*Math.sin(i+t*1.6))*(theme===2?.35:1)
 g.beginPath();g.arc(x,y,W*(.00045+.00045*(i%4)),0,Math.PI*2);g.fill()
 }
 }
 g.globalAlpha=1
 if(!text){g.restore();return}
 if(motion===11&&!thumb){frame(g,W,H,t,idx,lines,style,fonts[font]);g.restore();return}
 if(motion>=7&&!thumb){flow(g,W,H,t,idx,lines,duration,style);g.restore();return}
 if(motion===6&&!thumb){poster(g,W,H,t,idx,lines,duration,style,thumb);g.restore();return}
 g.textBaseline='middle';g.font=fonts[font];g.fillStyle=color
 let base=(font===0? .133:.097)*W*(portrait?1.58:1)*(thumb?1.22:size/100)
 let rows=linesFor(g,text,Math.max(360, W*.88/base*100)),mx=Math.max(...rows.map(s=>g.measureText(s).width),1)
 let scale=Math.min(base/100,W*.87/mx,H*(motion===2?.45:.74)/(rows.length*115))
 let angle=font===0?-.067:0
 if(motion===5)angle=idx%2? .05:-.086
 g.translate(W/2,H*(font===0?.493:.505));g.rotate(angle);g.scale(scale,scale)
 if(motion===2&&!thumb){
 g.save();g.textAlign='center';g.globalAlpha=.38*fade*entry;g.font=fonts[font]
 for(let side of [-1,1]){
 let s=lines[idx+side]?.text;if(!s)continue
 let h=Math.min(.54,W*.72/scale/Math.max(1,g.measureText(s).width))
 g.save();g.translate(0,side*(rows.length*57+61)-p*12);g.scale(h,h);g.fillText(s,0,0);g.restore()
 }
 g.restore()
 }
 if(motion===3){let z=.64+entry*.33+p*.08;g.scale(z,z)}
 if(motion===1)g.translate(0,25*(1-entry)-9*p)
 if(motion===2)g.translate(0,85*(1-entry)-45*(1-fade)-p*12)
 if(motion===5){let z=.8+.2*entry;g.scale(z,z)}
 if(!thumb&&theme<2&&color!=='#251f1b'){
 g.shadowColor='rgba(22,9,13,.58)';g.shadowBlur=scale*9;g.shadowOffsetY=scale*3
 }
 const glyphs=rows.map(split),total=glyphs.flat().length
 let n=0
 for(let r=0;r<rows.length;r++){
 let s=rows[r],w=g.measureText(s).width,y=(r-(rows.length-1)/2)*112
 let x=-w/2
 if(motion===5)x+=(r%2?1:-1)*Math.min(44,(mx-w)/2)
 if(thumb||![0,4,5].includes(motion)){
 g.globalAlpha=thumb?1:fade*entry
 g.fillText(s,x,y);continue
 }
 for(let ch of glyphs[r]){
 let width=g.measureText(ch).width,j=n/Math.max(1,total-1)
 let u=ease((dt-j*Math.min(.65,len*.30))/Math.min(.39,len*.25)),end=clamp((len-dt-(1-j)*Math.min(.12,len*.06))/Math.min(.23,len*.15))
 g.save();g.translate(x+width/2,y)
 if(motion===0){
 g.globalAlpha=u*end;g.translate((1-u)*30,(1-u)*65-(1-end)*43+Math.sin(j*4+t*2)*2.1);g.rotate((1-u)*.19)
 let z=.73+.27*u+.04*p;g.scale(z,z)
 }else if(motion===4){
 g.globalAlpha=entry*fade*(.37+.63*clamp((p*1.17-j)*total+1))
 }else{
 let a=ease((dt-j*Math.min(.48,len*.25))/Math.min(.26,len*.23))
 g.globalAlpha=a*fade;g.translate((1-a)*(idx%2?-1:1)*170,(1-a)*(n%2?75:-75))
 let z=1+.14*Math.sin(Math.PI*a);g.scale(z,z)
 }
 if(font===3){g.lineWidth=3;g.strokeStyle=color;g.strokeText(ch,-width/2,0)}
 g.fillText(ch,-width/2,0);g.restore();n++;x+=width
 }
 }
 g.restore()
}

// Break short phrases into groups before composing the camera movement.
const wordSeg=new Intl.Segmenter('zh',{granularity:'word'})
let lastGroups={}
function phraseGroups(text,tall){
 if(lastGroups.text===text&&lastGroups.tall===tall)return lastGroups.value
 const spaced=/\s/.test(text.trim()),units=spaced?text.trim().split(/\s+/):Array.from(wordSeg.segment(text.trim()),s=>s.segment)
 const len=text.length
 let n=units.length,count=Math.min(n,len<=3?1:tall&&len>=5?3:2)
 if(n>70){
 const slices=linesForLongText(units,spaced,count)
 lastGroups={text,tall,value:slices}
 return slices
 }
 let best=Infinity,value=[text]
 const join=(i,j)=>units.slice(i,j).join(spaced?' ':'')
 const score=part=>{
 let cost=(part.length-len/count)**2
 if(/^[了着的地得过吗吧呀啊呢，。！？、]/.test(part))cost+=9
 if(/(的|你|我|把|再|在|沿着|有|和|向|更|一|给我)$/.test(part))cost+=2
 if(part.length===1)cost+=3
 return cost
 }
 function consider(parts){
 const cost=parts.reduce((sum,p)=>sum+score(p),0)+(parts[0].length-parts.at(-1).length)*.16
 if(cost<best){best=cost;value=parts}
 }
 if(count===2)for(let i=1;i<n;i++)consider([join(0,i),join(i,n)])
 if(count===3)for(let i=1;i<n-1;i++)for(let j=i+1;j<n;j++)consider([join(0,i),join(i,j),join(j,n)])
 lastGroups={text,tall,value}
 return value
}
function linesForLongText(units,spaced,count){
 return Array.from({length:count},(_,i)=>units.slice(Math.round(i*units.length/count),Math.round((i+1)*units.length/count)).join(spaced?' ':''))
}
function poster(g,W,H,t,idx,lines,duration,style,thumb){
 const {font,color,size,theme}=style
 let line=lines[idx],dt=t-line.start,length=(lines[idx+1]?.start??duration)-line.start
 const p=clamp(dt/length),rotation=idx%2?-.08:.052
 const tall=H>W
 g.font=fonts[font];g.textBaseline='middle'
 const pieces=phraseGroups(line.text,tall),count=pieces.length
 const zoom=Math.min(1.14,size/100)
 const metrics=pieces.map((word,i)=>{
 const width=g.measureText(word).width
 const weight=(i===count-1?1:i===0?.73:.88)
 return {word,width,scale:Math.min(W*.81*weight/Math.max(1,width),H*.8/count/100*(i===0&&count>1?.75:1))*zoom}
 })
 let full=metrics.reduce((v,m)=>v+m.scale*107,0),y=-full/2
 let beat=clamp(p/.23),exit=clamp((p-.87)/.13),pivot=ease(beat)
 g.save();g.translate(W*.5,H*.5);g.rotate(rotation+.035*(p-.5))
 g.translate((idx%2?1:-1)*W*exit**3,H*(.5-p)*.035)
 let z=1+(1-pivot)*.29+.048*Math.sin(Math.PI*p)
 g.scale(z,z);g.fillStyle=color;g.lineJoin='round'
 if(theme<2){g.shadowColor='#0009';g.shadowBlur=W*.012}
 for(let i=0;i<count;i++){
 const {word,width,scale}=metrics[i],h=scale*107
 const right=(i+idx)%2===1,dir=right?1:-1
 const progress=ease((p-i/count*.49)/.19)
 let target=dir*(W*.397*zoom-width*scale/2)*(count>1?1:0)
 g.save()
 g.translate(target+(1-progress)*dir*W*.55,y+h/2+(1-progress)*H*.09)
 g.globalAlpha=progress*(1-exit**3)
 g.scale(scale,scale)
 g.rotate((1-progress)*dir*.28)
 if(font===3){
 g.lineWidth=3.1;g.strokeStyle=color;g.strokeText(word,-width/2,0)
 }
 g.fillText(word,-width/2,0)
 if(i===count-1&&count>1){
 g.fillRect(-width/2,52,width*ease((p-.47)/.21),3.7)
 }
 g.restore();y+=h
 }
 g.restore()
}
let cacheFlow={}
function flow(g,W,H,t,idx,lines,duration,style){
 const {motion,font,color,size}=style
 g.save();g.font=fonts[font];g.textBaseline='middle';g.textAlign='center'
 if(cacheFlow.lines!==lines||cacheFlow.font!==font||cacheFlow.motion!==motion||cacheFlow.duration!==duration){
 let points=[],x=0,y=0,dist=0,last=0,prevAngle=0
 lines.forEach((l,i)=>{
 if(!l.text.trim())return
 let parts=phraseGroups(l.text,true).flatMap(s=>s.length>10&&s.includes(' ')?s.split(' '):[s])
 let end=lines[i+1]?.start??duration
 parts.forEach((s,j)=>{
 let k=points.length,a=motion===10?Math.floor(k/3)%2*Math.PI/2:0
 let width=g.measureText(s).width,scale=Math.min(1,370/Math.max(1,width)),half=width*scale/2
 let gap=a===prevAngle?25:103
 x+=(last+gap)*Math.cos(prevAngle)+half*Math.cos(a);y+=(last+gap)*Math.sin(prevAngle)+half*Math.sin(a)
 dist+=last+half+28
 points.push({x,y,a,s,scale,dist,i,time:l.start+(end-l.start)*j/parts.length,end:l.start+(end-l.start)*(j+1)/parts.length})
 last=half;prevAngle=a
 })
 })
 cacheFlow={lines,font,motion,duration,points}
 }
 const pts=cacheFlow.points
 let k=pts.findLastIndex(o=>o.time<=t)
 if(k<0||pts[k].i!==idx){g.restore();return}
 let cur=pts[k],next=pts[k+1]||cur,p=clamp((t-cur.time)/(cur.end-cur.time)),u=next===cur||next.time>cur.end+.01?0:p
 let v=.38*u+.62*(1-Math.cos(Math.PI*clamp((u-.39)/.61)))/2
 let mix=key=>cur[key]+(next[key]-cur[key])*v
 let unit=Math.min(W/555,H/320)*Math.min(1.38,size/100)
 g.translate(W/2,H/2);g.scale(unit,unit)
 if(motion===10){
 g.rotate(-mix('a')-.07);g.translate(-mix('x')+35,-mix('y'))
 }
 let indices=[]
 for(let j=Math.max(0,k-8);j<=Math.min(pts.length-1,k+9);j++)indices.push(j)
 for(let j of indices.sort((a,b)=>Math.abs(b-k-v)-Math.abs(a-k-v))){
 const o=pts[j],r=j-k-v,d=o.dist-mix('dist'),abs=Math.abs(r)
 let a=0,x=0,y=0,z=1,opacity=Math.max(.16,1-abs*.6)
 if(motion===7){
 x=d+25;y=66*Math.sin(x/209+t*1.25);a=Math.atan(.316*Math.cos(x/209+t*1.25));opacity=Math.max(.3,1-abs*.48)
 }else if(motion===8){
 if(r< -1.4)continue
 z=Math.exp(-r*.53);x=Math.sin(r*1.6+t*.37)*Math.min(160,abs*123);y=-146*r*z-26*r;a=r*.145
 opacity=clamp(1-abs*.28)*clamp((r+1.4)*1.6)
 }else if(motion===9){
 x=-r*123;y=40*Math.sin(r*1.3+t*.88);a=.06
 }else{x=o.x;y=o.y;a=o.a;opacity=Math.max(.22,1-abs*.58)}
 g.save();g.translate(x,y);g.rotate(a);g.scale(z*o.scale,z*o.scale)
 g.globalAlpha=opacity;g.fillStyle=color;g.strokeStyle=color;g.lineJoin='round'
 if(style.theme<2){g.shadowColor='#080310da';g.shadowBlur=7*unit;g.shadowOffsetY=3*unit}
 function write(s,x,y){
 if(motion===10&&abs>.85){g.lineWidth=1.6;g.strokeText(s,x,y);return}
 if(font===3){g.lineWidth=3;g.strokeText(s,x,y)}
 g.fillText(s,x,y)
 }
 if(motion===9){
 let chars=split(o.s);let f=Math.min(1,390/(chars.length*100));g.scale(f,f)
 chars.forEach((s,b)=>write(s,0,(b-(chars.length-1)/2)*102))
 if(abs<.55){g.fillStyle='#be331f';g.fillRect(60,-chars.length*49,4,chars.length*98)}
 }else write(o.s,0,0)
 g.restore()
 }
 g.restore()
}
function atmosphere(g,W,H,t,theme){
 g.save()
 if(theme===3){
 g.fillStyle='#0c1012';g.fillRect(0,0,W,H)
 g.translate(W/2,H/2);g.rotate(.15*Math.sin(t*.7))
 for(let i=0;i<32;i++){
 let z=((i+t*2)%32)/32,w=z*z*Math.max(W,H)
 g.strokeStyle='rgba(155,205,121,'+(.28*z)+')';g.lineWidth=1.5
 g.strokeRect(-w,-w*.74,w*2,w*1.48)
 }
 }else if(theme===1){
 g.globalCompositeOperation='screen'
 for(let i=0;i<250;i++){
 let z=((i*.618+t*.19)%1),a=i*3.23+t*.08,r=z*z*Math.max(W,H)*.8
 g.strokeStyle='rgba(199,226,255,'+(.75*z)+')';g.lineWidth=.6+z*1.7
 g.beginPath();g.moveTo(W/2+r*Math.cos(a),H/2+r*Math.sin(a));g.lineTo(W/2+r*1.045*Math.cos(a),H/2+r*1.045*Math.sin(a));g.stroke()
 }
 }else if(theme===2){
 for(let i=0;i<55;i++){
 g.save();g.translate(((i*.618+t*.042)%1)*W,((i*.43+t*.067)%1)*H);g.rotate(i+t*2)
 g.fillStyle=i%3?'#ae38285a':'#62231344';g.beginPath();g.ellipse(0,0,W*.006,W*.002,0,0,7);g.fill();g.restore()
 }
 }else{
 g.globalCompositeOperation='screen'
 for(let i=0;i<3;i++){
 let x=W*(.52+.4*Math.sin(t*.57+i*2)),y=H*(.4+.22*Math.cos(t*.8+i))
 let grad=g.createRadialGradient(x,y,0,x,y,W*.32);grad.addColorStop(0,'#ff63004a');grad.addColorStop(1,'#ff451000')
 g.fillStyle=grad;g.fillRect(0,0,W,H)
 }
 }
 g.restore()
}

const shots=['日轮','斜切','轨道','透视','疾速','波浪','百叶','唱片','星爆','收束']
export function direct(lines,duration,title){
 const audio=lines.mv.audio,used=[],hooks=new Map()
 lines.mv.title=title
 const levels=lines.map((l,i)=>{
 let a=Math.max(0,Math.floor(l.start*100)),b=Math.floor(Math.min(duration,lines[i+1]?.start??duration)*100)
 let sum=0
 if(audio)for(let h=a;h<b;h++)sum+=(audio.power[h]||0)+.16*(audio.hits[h]||0)
 return sum/Math.max(1,b-a)
 })
 const avg=levels.reduce((a,b)=>a+b,0)/Math.max(1,levels.length)
 lines.forEach((l,i)=>{
 let s=l.text.trim(),end=Math.min(duration,lines[i+1]?.start??duration)
 if(!s||end<=l.start)return
 let fast=levels[i]>avg*1.07,hash=0
 for(let c of s)hash=(hash*31+c.codePointAt(0))>>>0
 let options=fast?[4,8,1,3,7,5,2,6,0,9]:[0,6,2,5,7,9,3,8,1,4]
 let theme=[/日|光|sun/i,/风|街|wind/i,/岛|天边|orbit/i,/路|远方|road/i,/奔|跑|run/i,/海|浪|水|wave/i,/暮|夜|暗|night/i,/听|笑|声音|music/i,/星|闪|star/i,/明天|未来|tomorrow/i].findIndex(r=>r.test(s))
 if(/奔跑|冲刺|run/i.test(s))theme=4
 if(/浪潮|wave/i.test(s))theme=5
 let order=[...options.slice(0,5).sort((a,b)=>(hash%(a+13))-(hash%(b+13))),...options.slice(5)]
 if(theme>=0)order.unshift(theme)
 if(hooks.has(s))order.unshift(hooks.get(s))
 if(!used.length)order.unshift(0)
 let shot=order.find(n=>!used.slice(-5).includes(n))
 if(used.length&&hooks.has(s)&&used.at(-1)!==hooks.get(s))shot=hooks.get(s)
 used.push(shot);hooks.set(s,shot)
 l.shot=shot;l.label=shots[shot];l.loud=fast;l.alt=hash%3
 })
}
function rhythm(canvas,t,idx,lines,duration,style,thumb){
const g=canvas.getContext('2d'),K='#10110f',L=style.color,B='#3731ee',P='#f6f3e7',tau=2*Math.PI
let row=lines[idx],text=row?.text.trim()||'',intro=!text
let title=lines.mv?.title||'RHYTHM'
if(intro)text=title
const end=Math.min(duration,lines[idx+1]?.start??duration),start=row?.start??0,len=Math.max(.08,end-start)
let i=thumb?8:row?.shot??0
let s=4*clamp((t-start)/len),hit=0,sin=Math.sin,cos=Math.cos
let audio=lines.mv?.audio
if(audio){for(let j=0;j<24;j++)hit=Math.max(hit,(audio.hits[Math.floor(t*100)-j]||0)*Math.exp(-j/7))}
else hit=Math.exp(-7*(t*2%1))
let words=text.split(/\s+/),spaced=words.length>1
let parts=spaced?words:split(text),n=parts.length
let get=(a,b)=>parts.slice(a,b).join(spaced?' ':'')
let mid=Math.ceil(n/2)
if(n>3&&!spaced){
 let best=999
 for(let w of wordSeg.segment(text)){let j=split(text.slice(0,w.index)).length;if(j>0&&Math.abs(j-n/2)<best){best=Math.abs(j-n/2);mid=j}}
}
let A=get(0,mid),D=get(mid),q=Math.max(1,Math.round(n/3)),a=get(0,q),b=get(q,n-q),c=get(n-q)
let groups=phraseGroups(text,true)
if(groups.length===3){[a,b,c]=groups}
let pair=phraseGroups(text,false)
if(pair.length===2&&Math.min(...pair.map(x=>x.length))>=2){[A,D]=pair}
if(n<4&&[1,3,4,7,8].includes(i))i=6
if((n<5||mid!==Math.ceil(n/2))&&i===2)i=0
if(n===1){i=0;A=text;D=''}
const punch=1+hit*(row?.loud?.048:.022)

function e(a,d=.36){return 1-(1-clamp((s-a)/d))**4}
function tr(x,y,a,fn){g.save();g.translate(x,y);g.rotate(a);fn();g.restore()}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x-w/2,y-h/2,w,h)}
function bg(c){box(0,0,2200,1400,c)}
function dot(x,y,r,c,l=0){g.beginPath();g.arc(x,y,Math.max(0,r),0,tau);if(l){g.strokeStyle=c;g.lineWidth=l;g.stroke()}else{g.fillStyle=c;g.fill()}}
function txt(str,x,y,w,h,c,out=0,sl=0){
 if(!str?.trim()||w<1||h<1)return
 tr(x,y,0,()=>{
 g.font=fonts[style.font].replace('100px','160px');g.textAlign='center';g.textBaseline='alphabetic'
 let m=g.measureText(str)
 let aspect=m.width/155
 w=Math.min(w,h*aspect*1.75);h=Math.min(h,w/Math.max(.4,aspect)*1.8)
 const factor=Math.min(1.075,style.size/100)
 w*=factor;h*=factor
 g.transform(1,0,sl,1,0,0);g.scale(w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
 let a=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,b=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
 g.lineJoin='round';g.strokeStyle=g.fillStyle=c;g.lineWidth=out||5
 if(!out){
 if(c===P||c===L||c===B){g.strokeStyle=K;g.lineWidth=11;g.strokeText(str,a,b);g.strokeStyle=c;g.lineWidth=5}
 g.fillText(str,a,b)
 }
 g.strokeText(str,a,b)
 })
}
function star(x,y,r,c,a=0,n=12){tr(x,y,a,()=>{for(let j=0;j<n;j++){g.rotate(Math.PI/n);box(0,0,r*.135,r*2,c)}})}
function ribbon(str,y,w,h,c,f,a){tr(0,y,a,()=>{box(0,0,3600,h,c);txt(str,0,0,w,h*.76,f)})}
function clip(x,y,w,h,f){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore()}
function sun(y,r,c){for(let j=-22;j<=22;j++){let v=j/23;box(0,y+v*r,2*r*Math.sqrt(1-v*v),r/23*(.72-.28*v),c)}}
function wave(str,y,amp,col,outline=0){
 if(!/^[\u3400-\u9fff]+$/u.test(str)){txt(str,0,y+amp*sin(t*3),1320,outline?194:360,col,outline);return}
 let w=1300/str.length
 Array.from(str).forEach((a,j)=>{let x=(j-(str.length-1)/2)*w,f=x/258+t*3.1+y*.004;tr(x,y+amp*sin(f),.25*cos(f),()=>txt(a,0,0,w*.91,Math.min(520,w*1.04),col,outline))})
}
g.save();g.translate(canvas.width/2,canvas.height/2)
let v=canvas.height/canvas.width
g.scale(canvas.width/1600*punch,canvas.height/900*punch)
if(intro||thumb||n===1){
 bg(K);sun(0,330+hit*32,B);star(605,-295,87,L,t)
 txt(text,0,0,1330,335,P)
}else if(v>.72||n>18||text.length>36){
 bg([K,L,B,K,L,B,K,B,K,L][i])
 let ink=[K,B].includes([K,L,B,K,L,B,K,B,K,L][i])?P:K
 if(i%3===0)for(let j=0;j<20;j++)dot(0,0,(j*60+t*150)%1180,ink,2)
 else if(i%3===1)star(0,0,630+hit*70,B,t*.7,15)
 else for(let j=0;j<12;j++)box(0,((t*93+j*90)%1080)-540,1800,26,K)
 let count=Math.min(n,Math.max(v>1.3&&n>=5?3:2,Math.ceil(n/6))),dh=750/count
 tr(0,0,(i%2?1:-1)*.056,()=>{
 for(let j=0;j<count;j++){
 let phrase=count===2?[A,D][j]:count===groups.length?groups[j]:get(Math.round(j*n/count),Math.round((j+1)*n/count)),y=(j-(count-1)/2)*dh
 let dir=(j%2?1:-1),x=dir*(1-e(j/count*1.24,.61))*1660
 let w=Math.min(1270,dh*v*1.95*phrase.length)*punch
 if(i%3===1)box(x,y,1510,dh*.93,j%2?L:K)
 g.save();g.translate(x,y);g.scale(1,.5625/v)
 txt(phrase,0,0,w,dh*1.49*v,i%3===1?(j%2?K:P):ink,0,i%3===2?-.12:0);g.restore()
 }
 })
}else 
if(i===0){
 bg(K);sun(70-160*e(0,1.8)+s*34,300*e(0,1),B)
 for(let j=0;j<20;j++)box(100*sin(j*6+t*3),135+j*19,620*(1-j/21),4,L)
 if(idx===0&&s<.84&&len>2.8){txt(title,0,0,960*e(.12),220*e(.15),P);}
 else{
 tr(0,0,-.055,()=>{txt(A,0,-155,1320,295*e(idx===0&&len>2.8?.84:0),P);txt(D,0,165,1320*e(idx===0&&len>2.8?1.26:.7),295,P)})
 star(655,-329,82*e(2),L,t)
 }
}else if(i===1){
 bg(L)
 tr(0,0,-.19+.13*sin(t),()=>{
 for(let j=-4;j<=4;j++)for(let n=-2;n<=2;n++)txt(a,n*1250+((s*390)%1250)*(j%2?1:-1),j*228,1190,191,K,2)
 box(0,0,2600,496,K)
 for(let n=0;n<6;n++)txt(a,-690+n*129-1250*(1-e(n*.08)),0,550,402,n===5?P:L,n===5?0:2,-.18)
 txt(b,414+1400*(1-e(.84)),0,594,238,L,0,-.22)
 })
 if(s>=2){tr(0,0,.09*(1-e(2)),()=>{box(0,0,2000,1100*e(2),B);txt(c,0,0,1430*e(2),735-60*e(2.5),P);ribbon(a+(spaced?" ":"")+b,30,670,158*e(2.6),L,K,-.14)})}
}else if(i===2){
 bg(B)
 for(let j=0;j<20;j++){let r=((j*53+t*104)%1060);dot(0,80,r,P,1.6)}
 dot(0,80,254+hit*16,K);star(0,80,196,L,t*.45,8)
 txt(get(0,Math.round(n/4)),-458,-235,510,266*e(0),P)
 txt(get(Math.round(n/4),mid),438,-232,530,267*e(.54),P)
 txt(get(mid,Math.round(n*.75)),-438,185,550,365*e(1.1),P)
 txt(get(Math.round(n*.75)),362,120,600*e(1.55),561*e(1.55),L)
 for(let n=0;n<5;n++)star(705-120*n,373,38*e(2+n*.14),P,t,4)
}else if(i===3){
 bg(K)
 tr(0,-95+60*sin(s*2),.11*sin(s*2),()=>{
 for(let j=-10;j<=10;j++){g.beginPath();g.moveTo(0,0);g.lineTo(j*260,1000);g.strokeStyle=L;g.lineWidth=2;g.stroke()}
 for(let j=0;j<18;j++){let y=700*((j/18+s*.62)%1)**3;box(0,y,3200,2+y*.006,L)}
 txt(a,0,-159,1270,238*e(0),P)
 txt(b,0,166,1210*e(.8),284,L,0,-.2)
 })
 if(s>=2){for(let j=6;j>=0;j--)txt(c,0,0,(1+j*.29)*990*e(2,.68),(1+j*.29)*410*e(2,.68),j?P:L,j?2:0)
 if(s>2.42){box(0,0,2000,1000,K);for(let j=0;j<7;j++)txt(c,0,0,1450-j*96+hit*85,803-j*83+hit*56,j===6?L:P,j===6?0:2,-.16)}}
}else if(i===4){
 bg(L);tr(0,0,-.13,()=>{
 for(let r=-3;r<=3;r++)for(let j=-1;j<=1;j++)txt(b,j*1300+(r%2?1:-1)*(t*560%1300),r*245,1240,212,K,3,-.24)
 })
 dot(0,0,388+hit*32,K)
 sun(-40,295,B)
 if(s<2){txt(a,-320,-103,690,360*e(0),P,0,-.23);txt(b,320,100,710,368*e(.65),P,0,-.23)}
 else{
 for(let j=9;j>=0;j--)txt(c,-j*54+1350*(1-e(2)),0,1190,560,j?K:P,j?3:0,-.26)
 ribbon(a+(spaced?" ":"")+b,276,480,118*e(2.7),B,P,-.13)}
}else if(i===5){
 bg(B)
 for(let j=-3;j<=3;j++)wave(D.repeat(Math.max(1,Math.ceil(6/D.length))),j*244,79,j===0?P:L,j===0?0:2)
 if(s<2.6)ribbon(A,-38+65*sin(s*3),998,220*e(0),K,P,-.09)
 else{dot(0,0,525*e(2.6),L);wave(D,0,46,K)}
}else if(i===6){
 bg(P)
 for(let j=0;j<22;j++){let h=1000*e(.05*j,1.3);box(j*76-800,450-h/2,77,h,K)}
 sun(-10,312,L)
 txt(A,0,-155,1290,280*e(.1),B)
 txt(D,0,160,1320,271*e(.96),P)
 for(let j=0;j<17;j++){
 let y=530-1090*e(2.45+j*.045,1.3)
 box(-760+j*95,y+500,96,1000,B)
 }
}else if(i===7){
 bg(B)
 for(let j=1;j<=15;j++){dot(-415,0,(j*49+180*t)%735,L,2)}
 dot(-415,0,263,L);dot(-415,0,207,K);dot(-415,0,54,P)
 tr(-415,0,t*2,()=>box(0,-135,6,118,L))
 txt(a,320,-185,728,298*e(0),P)
 txt(b,320,160,720,306*e(.55),L)
 if(s>=2){dot(0,0,990*e(2,.6),L);txt(c,0,-48,1310*e(2.12),415,K)
 g.beginPath();g.arc(0,-230,553,.68,2.46);g.strokeStyle=K;g.lineWidth=24*e(2.5)+1;g.stroke()
 star(600,265,87*e(2.6),B,t,6)}
}else if(i===8){
 bg(K)
 for(let j=0;j<92;j++){
 let a=j*2.4,r=(j*31+t*128)%1060
 star(cos(a+s*.13)*r,sin(a+s*.13)*r,5+r*.042,j%2?B:L,a+t,4)
 }
 star(0,0,392+45*hit,B,t*.45,13)
 tr(0,0,-.12+.05*sin(t*3),()=>{
 txt(a,-315,-167,596,304*e(0),P);txt(b,332,-161,600,303*e(.6),L)
 txt(c,0,158,1214,302*e(1.32),P)})
}else{
 bg(L)
 if(end<duration||s<2.7||len<2.7){
 tr(0,0,-.06,()=>{txt(A,-165,-171,1010,291*e(0),K);star(552,-178,161,K,t,7)
 txt(D,0,157,1410,269*e(.67),K)})
 }else{bg(K);sun(0,324*(1-e(3.35,.8)),B);txt(title,0,0,1042,242*(1-e(3.5,.55)),P)}
}
if(!thumb&&end<duration&&s>3.74){let q=(s-3.74)/.26;tr(0,0,-.16,()=>{for(let j=0;j<5;j++)box(-1600+q*2020-j*92,-440+j*220,2100,223,j%2?K:i%2?B:L)})}
if(style.dim)box(0,0,1800,1100,'rgba(0,0,0,'+style.dim/100+')')
g.restore()
}