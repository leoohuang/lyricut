import {parse} from 'yaml'
export function timed(o){
 if(!o.hasWordSync||!o.lyricsfile)return
 try{
 let rows=parse(o.lyricsfile,{maxAliasCount:0}).lines.filter(l=>Number.isFinite(l.start_ms)).map(l=>({text:String(l.text||''),start:l.start_ms/1000,words:l.words?.filter(w=>Number.isFinite(w.start_ms)).map(w=>({s:String(w.text),t:w.start_ms/1000}))}))
 if(rows.some(l=>l.words?.length>1))return {rows,auto:false}
 }catch{}
}
export function analyze(buffer){
 if(!buffer)return null
 let a=buffer.getChannelData(0),b=buffer.getChannelData(buffer.numberOfChannels-1),step=Math.round(buffer.sampleRate/100),power=[],hits=[],last=0,low=0
 for(let i=0;i<a.length;i+=step){
 let e=0,bass=0
 for(let j=i;j<Math.min(i+step,a.length);j+=2){
 let v=(a[j]+b[j])*.5;low+=.04*(v-low);e+=v*v;bass+=low*low
 }
 let level=Math.sqrt(e/step)+Math.sqrt(bass/step)
 power.push(level);hits.push(Math.max(0,level-last));last=.6*last+.4*level
 }
 let sorted=[...hits].sort((a,b)=>a-b),norm=sorted[Math.floor(sorted.length*.97)]||1
 return {power,hits:hits.map(v=>Math.min(1,v/norm))}
}
export function plan(lines,duration,audio,offset){
 let points=[],blocks=[],block,prior=-1
 lines.forEach((l,i)=>{
 if(!l.text.trim())return
 let end=lines[i+1]?.start??duration
 if(end<=l.start)return
 let levels=audio?.power.slice(Math.max(0,Math.floor(l.start*100)),Math.max(0,Math.floor(end*100)))||[]
 let energy=levels.reduce((a,b)=>a+b,0)/Math.max(1,levels.length)
 if(!block||l.start-block.at>=7||l.start-block.at>3&&Math.abs(energy-prior)>.055){
 block={at:l.start,energy,index:blocks.length};blocks.push(block)
 }
 prior=energy;l.block=block
 let ws=l.words?.length>1?l.words:[{s:l.text,t:l.start-offset}]
 ws.forEach((w,j)=>{
 let chars=w.s.match(/[a-zA-Z0-9’']+|[^\s]/gu)||[],a=w.t+offset,b=ws[j+1]?ws[j+1].t+offset:end
 if(b<=a)return
 chars.forEach((s,k)=>{
 let gap=(b-a)/chars.length,t=a+k*gap
 if(audio&&k){
 let radius=Math.min(.14,gap*.37),best=0
 for(let h=Math.round((t-radius)*100);h<=(t+radius)*100;h++){
 let score=audio.hits[h]-.48*Math.abs(h/100-a-k*gap)/radius
 if(score>best){best=score;t=h/100}
 }
 }
 points.push({s,t,i,block})
 })
 })
 })
 let avg=blocks.reduce((a,b)=>a+b.energy,0)/Math.max(1,blocks.length),prev=-1
 for(let b of blocks){
 let m=b.energy>avg*1.08?2:b.energy<avg*.83?0:(b.index+1)%4
 if(m===prev)m=(m+1+b.index%3)%4
 b.mode=m;prev=m
 }
 lines.mv={points,audio}
}
export function frame(g,W,H,t,idx,lines,style,font){
 let {points,audio}=lines.mv||{}
 if(!points?.length||idx<0||!lines[idx].text)return
 let k=points.findLastIndex(o=>o.t<=t)
 if(k<0)return
 let o=points[k],b=o.block,m=b.mode,dt=t-o.t,h=Math.floor(t*100),pulse=0
 for(let i=0;i<24;i++)pulse=Math.max(pulse,(audio?.hits[h-i]||0)*Math.exp(-i/8))
 let u=Math.min(1,dt/Math.max(.02,Math.min(.22,((points[k+1]?.t??t+1)-o.t)*.65)))
 let cam=k-(k?Math.pow(1-u,3):0)
 let scale=Math.min(W/680,H/410)*Math.min(1.42,style.size/100)
 g.save();g.translate(W*.5,H*.5);g.scale(scale,scale)
 g.rotate(.05*Math.sin(t*.8)+(m===2?-.15:0))
 g.font=font;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 const accent=['#ffdb6b','#91f6ff','#bc3020','#ffffff'][style.theme]
 if(style.theme<2){g.shadowColor='#180f19cc';g.shadowBlur=scale*8}
 for(let d=11;d>=0;d--)for(let j of d?[k-d,k+d]:[k]){
 let q=points[j];if(!q)continue
 let r=j-cam,x=r*118,y=0,z=1,a=0
 if(m===0){y=55*Math.sin(r*.64+t);a=.23*Math.cos(r*.64+t)}
 if(m===1){x=218*Math.sin(r*.54);y=218*(1-Math.cos(r*.54))-42;a=r*.54;if(Math.abs(r)>5)continue}
 if(m===2){let row=Math.floor(j/4),cr=Math.floor(cam/4),f=cam%4,turn=Math.max(0,f-3);x=((j%4)-Math.min(f,3)+3*turn)*119;y=(row-cr-turn)*131}
 if(m===3){x=103*Math.sin(r*.8);y=r*122;z=Math.exp(-.13*r);a=-.15*r;if(Math.abs(r)>4)continue}
 let active=j===k
 g.save();g.translate(x,y);g.rotate(a)
 let w=g.measureText(q.s).width
 z*=Math.min(1,109/Math.max(1,w))*(active?1.12+.09*pulse: .88)
 g.scale(z,z);g.globalAlpha=active?1:Math.max(.12,.77-.10*Math.abs(r))
 g.fillStyle=g.strokeStyle=active?accent:style.color
 if(m===2&&!active&&Math.abs(r)>2){g.lineWidth=1.5;g.strokeText(q.s,0,0)}
 else {if(active){g.lineWidth=2;g.strokeText(q.s,0,0)}g.fillText(q.s,0,0)}
 g.restore()
 }
 g.restore()
}
