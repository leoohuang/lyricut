import {timed,analyze,plan} from './mv'
let rhythm
import {direct,render,pics,presets,palettes} from './render'
import {Output,BufferTarget,Mp4OutputFormat,WebMOutputFormat,CanvasSource,AudioBufferSource,canEncodeAudio,canEncodeVideo} from 'mediabunny'
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)],make=(tag,txt)=>{let o=document.createElement(tag);if(txt!=null)o.textContent=txt;return o}
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),pad=(v,n=2)=>String(v).padStart(n,'0')
function clock(t,d=0){
 let u=10**d,v=Math.max(0,Math.floor(t*u+.00001))
 return pad(Math.floor(v/(60*u)))+':'+pad(Math.floor(v/u)%60)+(d?'.'+pad(v%u,d):'')
}
let notice
function toast(s){$('notice').hidden=false;$('notice').textContent=s;clearTimeout(notice);notice=setTimeout(()=>$('notice').hidden=true,3600)}
const demo='海面收起最后的光\n晚风穿过了街巷\n你说天边有座岛\n我们沿着公路去找\n追着落日奔跑\n把影子留给浪潮\n在暮色淹没之前\n再听一次你的笑\n群星落在我肩膀\n明天去更远的地方'
let title,artist,rows=[],lines=[],duration=40,offset=0,baseDuration,auto=false,example=true,trackName='',buffer=null,audioSource=null,ctx,gain,playing=false,loop=false,pos=0,epoch=0,selected=-2,muted=false,peaks=[],busy=false,initDone=false,loading=false
let view={theme:3,...presets[3],size:100}
let screen=$('screen'),stage=$('stage'),lane=$('lane'),scroll=$('scroll')
function parse(raw){
 let s=raw.replace(/\r/g,'').trim(),out=[],plain=[],stamp=/\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
 const adjust=+(s.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000
 if(s.includes('-->')){
 for(let block of s.split(/\n\s*\n/)){
 let m=block.match(/(?:(\d+):)?(\d+):(\d+[.,]\d+)\s*-->\s*(?:(\d+):)?(\d+):(\d+[.,]\d+).*\n([\s\S]+)/)
 if(!m)continue
 let time=i=>Number(m[i]||0)*3600+Number(m[i+1])*60+Number(m[i+2].replace(',','.'))
 let start=time(1),end=time(4)
 if(out.at(-1)?.start===start)out.pop()
 out.push({start,text:m[7].replace(/\n/g,' ').trim()},{start:end,text:''})
 }
 }else{
 for(let l of s.split('\n')){
 let tags=[...l.matchAll(stamp)],text=l.replace(stamp,'').replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim()
 let words=Array.from(l.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]+)/g),m=>({s:m[3],t:+m[1]*60+ +m[2]+adjust}))
 if(words.length&&tags.length){let prefix=l.replace(stamp,'').split('<')[0];if(prefix.trim())words.unshift({s:prefix,t:+tags[0][1]*60+ +tags[0][2]+Number('0.'+(tags[0][3]||0))+adjust})}
 if(tags.length)for(let m of tags)out.push({words,start:Math.max(0,+m[1]*60+ +m[2]+Number('0.'+(m[3]||0))+adjust),text})
 else if(text&&!/^\[[a-z]+:.*\]$/i.test(text))plain.push(text)
 }
 if(out.length&&plain.length)throw Error('部分行缺少时间，请给每行加上时间或全部使用纯文本。')
 }
 if(!out.length&&plain.length)return {auto:true,rows:plain.map(text=>({text,start:0}))}
 out.sort((a,b)=>a.start-b.start)
 let cleaned=[]
 for(let a of out){
 if(a.start===cleaned.at(-1)?.start){if(a.text)cleaned.at(-1).text=[cleaned.at(-1).text,a.text].filter(Boolean).join('  ')}
 else cleaned.push(a)
 }
 if(!cleaned.some(x=>x.text))throw Error('请填入歌词，每行一句。')
 return {rows:cleaned,auto:false}
}
function rebuild(){
 duration=buffer?buffer.duration:baseDuration
 if(auto)rows.forEach((v,i)=>v.start=i*duration/rows.length)
 lines=rows.map(o=>({...o,origin:o.start,start:o.start+offset}))
 plan(lines,duration,rhythm,offset);direct(lines,duration,title)
 $('song').textContent=title;$('artist').textContent=artist+' · '+(auto?'均分时间':rows.some(l=>l.words?.length>1)?'含词级时间':'字时估算')
 $('count').textContent=rows.filter(v=>v.text).length+' 行'
 $('shift').textContent=(offset>0?'+':'')+offset.toFixed(1)+' s'
 $('audioName').textContent=buffer?trackName:'添加音频'
 $('end').textContent=clock(duration);$('lyrics').replaceChildren();$('clips').replaceChildren()
 lines.forEach(({start,text},i)=>{
 let b=make('button');b.className='verse';b.title=text||'间奏';b.innerHTML=ICONS.AudioLines
 b.prepend(make('time',clock(start,1)),make('span',text||'· · ·'));b.onclick=()=>jumpLine(i)
 $('lyrics').append(b)
 let clip=make('div',text);clip.title=text+(lines[i].label?' · '+lines[i].label:'')
 let left=clamp(start/duration,0,1)*100,right=clamp((lines[i+1]?.start??duration)/duration,0,1)*100
 clip.style.left=left+'%';clip.style.width='calc('+(right-left)+'% - 3px)'
 if(!text||right<=left)clip.hidden=true
 $('clips').append(clip)
 })
 selected=-2;pos=clamp(pos,0,duration);timeline();paint();updateCover()
}
function ctxInit(){
 if(!ctx){ctx=new AudioContext({sampleRate:44100});gain=ctx.createGain();gain.connect(ctx.destination);volume()}
 return ctx
}
function volume(){
 let v=+$('volume').value
 if(gain)gain.gain.value=muted?0:v/100
 $('mute').innerHTML=ICONS[muted||!v?'VolumeX':'Volume2']
}
function setBuffer(b,name){
 rhythm=analyze(b);buffer=b;trackName=name;peaks=[]
 if(!b)return
 const data=b.getChannelData(0),stride=Math.max(1,Math.floor(data.length/30000))
 for(let i=0;i<data.length;i+=stride){
 let v=0
 for(let j=i;j<Math.min(data.length,i+stride);j+=4)v=Math.max(v,Math.abs(data[j]))
 peaks.push(v)
 }
}
async function reset(){
 pause();loading=true
 try{
 title='落日引力';artist='Lyricut';example=true;auto=false;offset=0;pos=16.95;baseDuration=40
 rows=demo.split('\n').map((text,i)=>({text,start:i*4}))
 let bytes=await (await fetch(ASSETS[3])).arrayBuffer()
 setBuffer(await new OfflineAudioContext(2,1,44100).decodeAudioData(bytes),'落日引力 · 原创伴奏')
 }catch{setBuffer(null,'');toast('示例音频载入失败，可手动导入音乐。')}
 finally{loading=false;rebuild()}
}
function useSong(data,name,by,seconds,keepDemo=false){
 pause()
 if(example&&!keepDemo)setBuffer(null,'')
 example=keepDemo&&example;rows=data.rows;auto=data.auto;title=name||'未命名';artist=by||'未知歌手';offset=0
 baseDuration=Math.max(seconds||0,auto?seconds||rows.length*4:rows.at(-1).start+(rows.at(-1).text?4:0),1)
 let i=rows.findIndex(o=>o.text)
 pos=auto?Math.min(.95,(buffer?.duration||baseDuration)/rows.length*.5):Math.min(rows[i].start+.9,(rows[i].start+(rows[i+1]?.start??baseDuration))/2)
 $('zoom').value=0;rangeStyle($('zoom'));scroll.scrollLeft=0;rebuild()
 if(buffer&&!auto&&Math.abs(baseDuration-duration)>4)toast('当前音频与歌词时长有差异，请检查音频版本。')
 else if(!buffer)toast(auto?'纯文本已均分时间，导入音乐后会重新分配。':'歌词已载入，导入对应音频即可合成有声视频。')
 else if(lines.some(x=>x.start>=duration&&x.text))toast('部分歌词超出音频时长，导出时将截断。')
}
function timeNow(){return playing?ctx.currentTime-epoch:pos}
function pause(){
 if(!playing)return
 pos=clamp(timeNow(),0,duration);playing=false
 if(audioSource){audioSource.stop();audioSource.disconnect();audioSource=null}
 $('play').innerHTML=ICONS.Play;paint()
}
function play(){
 if(!initDone||loading||busy||playing)return
 ctxInit();ctx.resume()
 if(pos>=duration-.01)pos=0
 if(buffer){audioSource=ctx.createBufferSource();audioSource.buffer=buffer;audioSource.connect(gain);audioSource.start(0,pos)}
 epoch=ctx.currentTime-pos;playing=true;$('play').innerHTML=ICONS.Pause
}
function seek(t){let resume=playing;pause();pos=clamp(t,0,duration);paint();if(resume)play()}
function tick(){
 if(playing){
 pos=timeNow()
 if(pos>=duration){pause();if(loop)play()}else paint()
 }
 requestAnimationFrame(tick)
}
function paint(){
 if(!lines.length)return
 let idx=lines.findLastIndex(l=>l.start<=pos)
 if(idx!==selected){
 for(let group of [$('lyrics'),$('clips')]){
 group.children[selected]?.classList.remove('active');group.children[idx]?.classList.add('active')
 }
 let l=$('lyrics'),b=l.children[idx]
 if(b)l.scrollTop+=b.getBoundingClientRect().top-l.getBoundingClientRect().top-l.clientHeight*.42
 selected=idx
 }
 render(screen,pos,idx,lines,duration,view)
 $('now').textContent=clock(pos,1);$('needle').style.left='min(calc(100% - 2px), '+pos/duration*100+'%)'
 let x=pos/duration*lane.clientWidth
 if(!dragging&&(x>scroll.scrollLeft+scroll.clientWidth||x<scroll.scrollLeft))scroll.scrollLeft=Math.max(0,x-scroll.clientWidth*.3)
}
function updateCover(){
 const c=$('cover'),g=c.getContext('2d')
 if(view.theme===3)render(c,1,0,[{text:'♫',start:0}],4,{...view,size:160},true)
 else g.drawImage(pics[view.theme],-66,0,286,160)
}
function dims(h){
 let [x,y]=$('ratio').value.split(':').map(Number)
 return x>=y?[Math.round(h*x/y/2)*2,h]:[h,Math.round(h*y/x/2)*2]
}
function fit(){
 let [w,h]=dims(720),k=Math.min(stage.clientWidth/w,stage.clientHeight/h)
 if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h;paint()}
 screen.style.width=w*k+'px';screen.style.height=h*k+'px'
}
function timeline(){
 if(!lines.length)return
 let w=scroll.clientWidth,zoom=1+(Math.max(duration/7,4)-1)*Math.pow($('zoom').value/100,1.65)
 lane.style.width=Math.floor(Math.min(60000,w*zoom))+'px'
 w=lane.clientWidth
 let step=[.1,.2,.5,1,2,5,10,15,20,30,60,120,300,600,3600].find(x=>x*w/duration>=72)||3600
 $('ticks').style.setProperty('--step',step*w/duration/5+'px');$('ticks').replaceChildren()
 for(let n=0;n*step/duration*w<w-39;n++){let label=make('span',clock(n*step,step<1?1:0));label.style.left=n*step/duration*100+'%';$('ticks').append(label)}
 const c=$('wave'),g=c.getContext('2d');c.width=Math.min(16000,w*2);c.height=150
 g.fillStyle='#ae9bf4'
 let k=c.width/w
 for(let x=0;x<w;x+=3){
 let v=0,count=0
 for(let i=Math.floor(x/w*peaks.length);i<(x+3)/w*peaks.length;i++){v+=(peaks[i]||0)**2;count++}
 let h=peaks.length?Math.min(143,5+Math.sqrt(v/count)*173):3
 g.fillRect(x*k,75-h/2,1.8*k,h)
 }
}
let dragging=false,resume=false
function scrub(e){seek((e.clientX-lane.getBoundingClientRect().left)/lane.clientWidth*duration)}
lane.onpointerdown=e=>{dragging=true;resume=playing;pause();lane.setPointerCapture(e.pointerId);scrub(e)}
lane.onpointermove=e=>{if(dragging)scrub(e)}
lane.onlostpointercapture=()=>{dragging=false;if(resume)play()}
function rangeStyle(el){el.style.setProperty('--pos',(el.value-el.min)/(el.max-el.min)*100+'%')}
function styleUI(){
 for(let [i,b] of all('.tile').entries())b.classList.toggle('selected',view.theme===i)
 for(let key of ['motion','font'])$(key).selectedIndex=view[key]
 for(let key of ['size','dim']){$(key).value=view[key];rangeStyle($(key));$(key+'Val').value=view[key]+'%'}
 for(let [i,b] of all('#colors button').entries())b.classList.toggle('selected',view.color===palettes[i])
 $('custom').value=view.color;$('custom').parentNode.classList.toggle('selected',!palettes.includes(view.color));updateCover();paint()
}
function setupStyles(){
 presets.forEach((preset,i)=>{
 let b=make('button'),c=make('canvas');b.className='tile';c.width=432;c.height=243
 let s={...preset,theme:i,size:100}
 render(c,1,0,[{text:['落日余晖','星夜微光','水墨留白','RHYTHM'][i],start:0}],4,s,true)
 b.append(c,make('span',preset.title));b.onclick=()=>{view={...s};styleUI()};$('presets').append(b)
 })
 palettes.forEach(color=>{let b=make('button');b.style.background=color;b.setAttribute('aria-label','字色 '+color);b.onclick=()=>{view.color=color;styleUI()};$('colors').append(b)})
 $('custom').oninput=e=>{view.color=e.target.value;styleUI()}
 $('defaults').onclick=()=>all('.tile')[view.theme].click()
 for(let key of ['font','motion'])$(key).onchange=e=>{view[key]=e.target.selectedIndex;paint()}
 for(let key of ['size','dim'])$(key).oninput=e=>{view[key]=+e.target.value;styleUI()}
 styleUI()
}
const results=$('results'),cache=new Map()
let request
function message(msg){results.replaceChildren(make('p',msg));results.hidden=false}
$('search').onsubmit=async e=>{
 e.preventDefault()
 let q=$('query').value.trim()
 if(!q)return
 request?.abort();request=new AbortController()
 const controller=request
 let timeout=setTimeout(()=>controller.abort('timeout'),17000)
 message('正在搜索 LRCLIB…')
 try{
 let songs=cache.get(q)
 if(!songs){
 const r=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(q),{headers:{'X-User-Agent':'Lyricut v1.0 (file:///Lyricut.html)'},signal:controller.signal,credentials:'omit'})
 if(!r.ok)throw Error('HTTP '+r.status)
 songs=(await r.json()).filter(o=>o.syncedLyrics||o.plainLyrics).sort((a,b)=>!!b.syncedLyrics-!!a.syncedLyrics)
 cache.set(q,songs)
 }
 if(controller.signal.aborted)return
 if(!songs.length){message('没有找到歌词，试试只输入歌名，或点「编辑」导入 LRC。');return}
 message('来自 LRCLIB · 选择版本载入歌词，歌曲音频需自行导入')
 for(let o of songs){
 let b=make('button');b.type='button'
 let d=make('div');d.className='grow';d.append(make('b',o.trackName),make('small',o.artistName+' · '+(o.albumName||'单曲')))
 b.append(d,make('span',clock(o.duration||0)+(o.syncedLyrics?'  同步':'  纯文本')))
 b.onclick=()=>{
 try{
 let data
 try{data=timed(o)||parse(o.syncedLyrics||o.plainLyrics)}catch{data=parse(o.plainLyrics||'')}
 useSong(data,o.trackName,o.artistName,+o.duration)
 results.hidden=true;$('query').value=''
 }catch{toast('该版本的歌词无法解析，请换一个版本。')}
 }
 results.append(b)
 }
 }catch(err){
 if(controller.signal.reason==='timeout')message('搜索超时，请重试。')
 else if(!controller.signal.aborted)message('暂时无法访问 LRCLIB，请检查网络或点「编辑」导入歌词。')
 }finally{clearTimeout(timeout)}
}
function closeResults(){request?.abort();results.hidden=true}
$('query').oninput=closeResults
document.addEventListener('pointerdown',e=>{if(!$('search').contains(e.target))closeResults()})
$('audioBtn').onclick=$('audioName').onclick=()=>$('audioFile').click()
$('audioFile').onchange=async e=>{
 let f=e.target.files[0];if(!f||loading)return
 e.target.value='';pause();loading=true;toast('正在读取音频…')
 try{
 let b=await ctxInit().decodeAudioData(await f.arrayBuffer())
 if(b.numberOfChannels>2){let offline=new OfflineAudioContext(2,b.length,b.sampleRate),src=offline.createBufferSource();src.buffer=b;src.connect(offline.destination);src.start();b=await offline.startRendering()}
 setBuffer(b,f.name);pos=0
 if(example){example=false;title=f.name.replace(/\.[^.]+$/,'');artist='本地音频';rows=[{text:title,start:0}];auto=true;offset=0;$('query').value=title;toast('已载入音频，按回车搜索同名歌词，或点「编辑」粘贴歌词。');$('query').focus()}
 else toast(!auto&&Math.abs(baseDuration-b.duration)>4?'音频与歌词时长有差异，请检查对应版本及偏移。':'音频已载入')
 rebuild()
 }catch{toast('无法解码音频，请使用 MP3、M4A 或 WAV。')}
 finally{loading=false}
}
function lrc(source){return source.map(l=>'['+clock(l.start,2)+']'+(l.words?.length>1?l.words.map(w=>'<'+clock(w.t+l.start-(l.origin??l.start),3)+'>'+w.s).join(''):l.text)).join('\n')}
$('edit').onclick=()=>{
 pause()
 $('titleText').value=title;$('artistText').value=artist
 $('raw').value=auto?rows.map(l=>l.text).join('\n'):lrc(rows)
 document.querySelector('#editor .err').textContent='';$('editor').showModal()
}
$('clear').onclick=()=>{$('raw').value='';$('raw').focus()}
$('load').onclick=()=>$('lyricFile').click()
$('lyricFile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 e.target.value='';let text=await f.text()
 if(text.includes('�'))text=new TextDecoder('gb18030').decode(await f.arrayBuffer())
 $('raw').value=text;$('titleText').value=text.match(/\[ti:(.*?)\]/i)?.[1]||f.name.replace(/\.[^.]+$/,'')
 $('artistText').value=text.match(/\[ar:(.*?)\]/i)?.[1]||''
}
$('apply').onclick=()=>{
 try{
 let data=parse($('raw').value),old=offset
 if(example&&$('raw').value.trim()!==lrc(rows).trim())setBuffer(null,'')
 useSong(data,$('titleText').value.trim(),$('artistText').value.trim(),example&&!buffer?0:baseDuration,example&&!!buffer)
 if(old){offset=old;rebuild()}
 $('editor').close()
 }catch(e){document.querySelector('#editor .err').textContent=e.message}
}
$('reset').onclick=()=>{if(!loading&&(example||confirm('恢复原创示例会替换当前音频和歌词，继续吗？')))reset()}
for(let id of ['minus','shift','plus'])$(id).onclick=()=>{offset=id==='shift'?0:Math.round((offset+(id==='plus'?.1:-.1))*10)/10;rebuild()}
function jumpLine(i){
 if(!lines[i])return seek(i<0?0:duration)
 let a=lines[i].start,b=lines[i+1]?.start??duration
 seek(a+(playing?0:Math.min((b-a)*.52,view.motion===6?2.2:.95)))
}
$('play').onclick=screen.onclick=()=>playing?pause():play()
$('next').onclick=()=>jumpLine(selected+1)
$('prev').onclick=()=>jumpLine(selected-1)
$('loop').onclick=()=>{$('loop').classList.toggle('on',loop=!loop)}
$('mute').onclick=()=>{muted=!muted;volume()}
$('volume').oninput=()=>{muted=false;volume()}
$('zoom').oninput=()=>{timeline();scroll.scrollLeft=pos/duration*lane.clientWidth-scroll.clientWidth/2}
$('ratio').onchange=fit
$('full').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if($('center').requestFullscreen)await $('center').requestFullscreen().catch(()=>$('center').classList.toggle('expanded'))
 else $('center').classList.toggle('expanded')
}
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'){closeResults();$('center').classList.remove('expanded')}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('query').focus();return}
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('play').click()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(pos+(e.key==='ArrowLeft'?-1:1))}
}
for(let b of all('.close'))b.onclick=()=>b.closest('dialog').close()
for(let b of all('input[type=range]')){rangeStyle(b);b.addEventListener('input',()=>rangeStyle(b))}
const out=$('out'),fmt=$('format'),res=$('res'),err=document.querySelector('#out .err')
let stop=false
function refresh(){
 let movie=['mp4','webm'].includes(fmt.value)
 $('resRow').hidden=!movie&&fmt.value!=='png';$('soundRow').hidden=!movie||!buffer
 $('info').textContent=movie?clock(duration)+' · 30 fps · '+(buffer&&$('sound').checked?'含音频（按原音量）':'无声视频')+'\n请使用有权使用的音频和歌词。导出时请保持页面打开。':fmt.value==='png'?'保存预览中的当前帧。':'只导出歌词文字'+(fmt.value==='txt'?'。':'和调整后的时间。')
 err.textContent=''
}
$('export').onclick=()=>{
 if(!initDone||loading){toast('请稍等，素材正在加载');return}
 pause();res.replaceChildren()
 for(let n of [720,1080])res.append(new Option(dims(n).join(' × '),n))
 $('sound').checked=!!buffer;refresh();out.showModal()
}
fmt.onchange=$('sound').onchange=refresh
out.oncancel=e=>{if(busy){e.preventDefault();stop=true}}
$('cancel').onclick=()=>{if(busy)stop=true;else out.close()}
function download(blob,ext){
 const a=make('a');a.href=URL.createObjectURL(blob);a.download=(title||'Lyricut').replace(/[\\/:*?"<>|]/g,'_')+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function subs(ext){
 const visible=lines.filter((l,i)=>l.start<duration&&(lines[i+1]?.start??duration)>0)
 let data=''
 if(ext==='lrc')data=lrc(visible)
 else if(ext==='txt')data=rows.filter(l=>l.text).map(l=>l.text).join('\n')
 else{
 const stamp=t=>{let s=pad(Math.floor(Math.max(0,t)/3600))+':'+clock(Math.max(0,t)%3600,3);return ext==='srt'?s.replace('.',','):s}
 let n=0
 data=(ext==='vtt'?'WEBVTT\n\n':'')+visible.map((o,i)=>o.text?++n+'\n'+stamp(o.start)+' --> '+stamp(visible[i+1]?.start??duration)+'\n'+o.text+'\n\n':'').join('')
 }
 if(!data.trim()||data.trim()==='WEBVTT')throw Error('没有可导出的歌词，请检查偏移和时长。')
 return new Blob([data],{type:'text/plain;charset=utf-8'})
}
async function movie(c,mp4,sound){
 const fps=30,frames=Math.ceil(duration*fps),codec=mp4?'avc':'vp9',ac=mp4?'aac':'opus',bitrate=+res.value===1080?7500000:4000000
 if(!await canEncodeVideo(codec,{width:c.width,height:c.height,bitrate}))throw Error('浏览器不支持此视频编码，请使用最新版 Chrome 或换一种格式。')
 if(sound&&!await canEncodeAudio(ac,{sampleRate:buffer.sampleRate,numberOfChannels:buffer.numberOfChannels,bitrate:160000}))throw Error('当前浏览器不支持该音频编码，请使用 Chrome 或切换格式。')
 const target=new BufferTarget(),output=new Output({format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target})
 const video=new CanvasSource(c,{codec,bitrate,keyFrameInterval:2})
 output.addVideoTrack(video,{frameRate:fps})
 let audio
 if(sound){audio=new AudioBufferSource({codec:ac,bitrate:160000});output.addAudioTrack(audio)}
 await output.start()
 try{
 if(sound){$('status').textContent='正在编码音频…';await audio.add(buffer);audio.close()}
 let idx=-1
 for(let f=0;f<frames;f++){
 if(stop)throw Error('已取消')
 let t=f/fps
 while(lines[idx+1]?.start<=t)idx++
 render(c,t,idx,lines,duration,view)
 await video.add(t,1/fps)
 if(f%10===0){
 out.querySelector('progress').value=f/frames
 $('status').textContent='正在生成视频  '+Math.floor(100*f/frames)+'%  ·  '+clock(t)+' / '+clock(duration)
 await new Promise(resolve=>setTimeout(resolve,0))
 }
 }
 video.close();$('status').textContent='正在封装文件…';await output.finalize()
 return new Blob([target.buffer],{type:mp4?'video/mp4':'video/webm'})
 }catch(e){if(output.state!=='finalized')await output.cancel().catch(()=>{});throw e}
}
$('start').onclick=async()=>{
 let ext=fmt.value,blob;stop=false;busy=true;err.textContent=''
 for(let el of out.querySelectorAll('select,input,.close,#start'))el.disabled=true
 try{
 if(['mp4','webm','png'].includes(ext)){
 const c=make('canvas');[c.width,c.height]=dims(+res.value)
 if(ext==='png'){render(c,pos,selected,lines,duration,view);blob=await new Promise(r=>c.toBlob(r))}
 else{
 $('busy').hidden=false;out.querySelector('progress').value=0;$('status').textContent='正在准备…'
 blob=await movie(c,ext==='mp4',buffer&&$('sound').checked)
 }
 }else blob=subs(ext)
 if(!stop){download(blob,ext);toast('已生成 '+ext.toUpperCase()+'，请查看浏览器下载列表。')}
 out.close()
 }catch(e){if(stop)out.close();else err.textContent='导出失败。'+e.message}
 finally{busy=false;$('busy').hidden=true;for(let el of out.querySelectorAll('select,input,.close,#start'))el.disabled=false}
}
async function setup(){
 await Promise.all([...pics.map(i=>i.decode()),document.fonts.load('400 100px Brush'),document.fonts.load('700 16px Manrope')])
 setupStyles();fit();await reset()
 new ResizeObserver(fit).observe(stage);new ResizeObserver(timeline).observe(scroll)
 initDone=true;tick()
}
setup().catch(e=>{console.error(e);toast('加载失败，请用新版 Chrome 重新打开。')})
