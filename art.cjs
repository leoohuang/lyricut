const {chromium}=require('playwright'),fs=require('fs');
function draw(mode){
 let W=2400,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;let g=c.getContext('2d')
 let seed=300+mode,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),tab=Float32Array.from({length:65536},rand)
 function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v)
 let i=a+257*b;return (tab[i&65535]*(1-u)+tab[i+1&65535]*u)*(1-v)+(tab[i+257&65535]*(1-u)+tab[i+258&65535]*u)*v
 }
 function fbm(x,y){return noise(x,y)*.48+noise(x*2.03,y*2.03)*.25+noise(x*4.12,y*4.12)*.14+noise(x*8.15,y*8.15)*.08+noise(x*16,y*16)*.05}
 let im=g.createImageData(W,H),pix=im.data
 let night=mode==1,ink=mode==2, sx=ink?.39:night?.58:.57,sy=ink?.335:night?.29:.535
 let col=night?[[3,6,25],[10,21,62],[18,57,117],[58,120,166],[251,160,169]]:ink?[[226,216,191],[247,239,219],[247,238,218],[255,245,226],[211,206,191]]:[[34,18,35],[96,36,49],[192,54,31],[251,102,35],[255,182,79]]
 for(let j=0;j<H;j++){
 let y=j/H,z=Math.min(3.999,y/.675*4),k=Math.floor(z),f=z-k,base=col[k].map((v,i)=>v*(1-f)+f*col[k+1][i])
 for(let i=0;i<W;i++){
 let x=i/W,d=Math.hypot((x-sx)*W/H,y-sy),o=(i+j*W)*4,
 clouds=fbm(x*4,y*13+2*noise(x*3,y*2)+mode*8),haze=fbm(x*6+5,y*93+clouds*4),
 m=Math.max(0,clouds*.82+haze*.42-.62)*2.6,
 glow=Math.exp(-d*4.4),sun=Math.min(1,Math.max(0,((ink?.123:night?.062:.151)-d)*900))
 let grain=(rand()-.5)*12
 for(let q=0;q<3;q++){
 let v=base[q]
 if(ink)v+=(clouds-.5)*16
 else if(night)v+=m*[32,56,86][q]+glow*[66,108,136][q]+(haze-.45)*11
 else v+=glow*[119,73,4][q]+m*([132,54,23][q]-y*395)+(haze-.5)*13
 v=v*(1-sun)+sun*(ink?[205,56,32][q]:night?[250,250,247][q]:[255,240-(y-.38)*160,170-(y-.38)*430][q])
 pix[o+q]=v+grain
 }
 pix[o+3]=255
 }}
 g.putImageData(im,0,0)
 if(night)for(let i=0;i<2000;i++){g.fillStyle='rgba(255,255,255,'+rand()**3+')';g.beginPath();g.arc(rand()*W,rand()*H*.61,rand()**3*2+.45,0,7);g.fill()}
 function ridge(l,color,base,amp,tilt){
 g.beginPath();g.moveTo(-2,H)
 for(let i=0;i<=W;i++){
 let x=i/W,n=fbm(x*(ink?6:3)+10,l*4.5),sp=fbm(55*x,l*6),v=base-(n-.4)*amp-Math.pow(Math.abs(x-.54)*2,1.48)*tilt-sp*.023-(rand()-.5)*.004
 g.lineTo(i,H*v)
 }
 g.lineTo(W,H);g.fillStyle=color;g.fill()
 }
 let shades=ink?['#bcb8a9','#95968d','#666f6c','#374644','#192424']:night?['#434673','#2a335b','#141e41','#0d1636','#050920']:['#c34b26','#953022','#602024','#351521','#160e19']
 ridge(1,shades[0],.674,.21,.17);ridge(2,shades[1],.717,.19,.203);ridge(3,shades[2],.748,.14,.212)
 let h=Math.floor(.69*H)
 g.save();g.beginPath();g.rect(0,h,W,H-h);g.clip();g.translate(0,h*2);g.scale(1,-1);g.drawImage(c,0,0);g.restore()
 let sea=g.getImageData(0,h,W,H-h),src=sea.data.slice()
 for(let j=0;j<H-h;j++){
 let y=j/(H-h)
 for(let i=0;i<W;i++){
 let x=i/W,o=(i+j*W)*4,wave=noise(i/(12+60*y),j*.39)*.58+noise(i/(7+20*y),j*.91)*.42,dx=x-sx,
 a=Math.min(W-1,Math.max(0,Math.round(i+(wave-.5)*(45+y*350)))),b=Math.max(0,Math.min(H-h-1,Math.round(j+(wave-.5)*(13+y*137)))),o2=(b*W+a)*4
 let gl=ink?0:Math.max(0,(wave-.46-Math.abs(dx)*2.5))*2.8
 for(let q=0;q<3;q++)sea.data[o+q]=src[o2+q]*(ink?.86:(.86-.48*y))+(wave-.5)*28+gl*(night?[150,215,252]:[330,247,90])[q]+(ink?24:0)
 }}
 g.putImageData(sea,0,h)
 ridge(4,shades[3],.858,.2,.26);ridge(5,shades[4],1.037,.27,.39)
 for(let i=0;i<9;i++){
 let x=(.18+rand()*.185)*W,y=(.19+rand()*.13)*H,r=6+rand()*18
 g.save();g.translate(x,y);g.rotate(rand()*.7-.29);g.beginPath();g.moveTo(-r,-.3*r);g.quadraticCurveTo(-.25*r,-.32*r,0,0);g.quadraticCurveTo(.48*r,-.5*r,r,-.48*r);g.quadraticCurveTo(.35*r,-.27*r,0,.19*r);g.closePath();g.fillStyle=night?'#e1e4ff':'#211123';g.fill();g.restore()
 }
 im=g.getImageData(0,0,W,H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 let o=(i+j*W)*4,v=1-(ink?.075:.38)*((i/W-.5)**2*3+(j/H-.5)**2),grain=(rand()+rand()-1)*(ink?11:16)
 for(let q=0;q<3;q++)im.data[o+q]=im.data[o+q]*v+grain
 }
 g.putImageData(im,0,0);return c.toDataURL('image/jpeg',.91).split(',')[1]
}
;(async()=>{let b=await chromium.launch({channel:'chrome'});let page=await b.newPage();for(let i=0;i<3;i++)fs.writeFileSync(i+'.jpg',Buffer.from(await page.evaluate(draw,i),'base64'));await b.close()})()
