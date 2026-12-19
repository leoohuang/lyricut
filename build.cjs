const fs=require('fs'),esbuild=require('esbuild'),lucide=require('lucide')
const read=s=>fs.readFileSync(s,'utf8'),uri=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+lucide[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const icons=Object.fromEntries(['Play','Pause','Volume2','VolumeX','AudioLines'].map(k=>[k,icon(k)]))
const assets=[...[0,1,2].map(n=>uri(n+'.jpg','image/jpeg')),uri('demo.mp3','audio/mpeg')]
const css='@font-face{font-family:Brush;src:url('+uri('node_modules/@fontsource/zhi-mang-xing/files/zhi-mang-xing-chinese-simplified-400-normal.woff2','font/woff2')+')}@font-face{font-family:Manrope;font-weight:200 800;src:url('+uri('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','font/woff2')+')}'+read('style.css')
let js=esbuild.buildSync({entryPoints:['app.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2022'}).outputFiles[0].text
let page=read('index.html').replace(/@([A-Z]\w+)/g,(_,n)=>icon(n)).replace('__STYLE__',()=>css).replace('__SCRIPT__',()=> 'const ICONS='+JSON.stringify(icons)+',ASSETS='+JSON.stringify(assets)+';'+js.replaceAll('</script','<\\/script'))
let licenses=['@fontsource/zhi-mang-xing','@fontsource-variable/manrope','lucide','yaml','mediabunny'].map(n=>n+' '+JSON.parse(read('node_modules/'+n+'/package.json')).version+'\n'+read('node_modules/'+n+'/LICENSE')).join('\n\n')
fs.writeFileSync('Lyricut.html',page+'\n<!--\nMediabunny source available at https://github.com/Vanilagy/mediabunny\n'+licenses.replaceAll('--','- -')+'\n-->')
