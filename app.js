/* Threebor: placa e simulador em 3D, mensagens do WhatsApp e rastreamento de origem. Sem dependências. */
(function(){
'use strict';
/* ===== CONFIGURAÇÃO: trocar só aqui ===== */
const CFG={
 NUMS:['5527998333563'], // WhatsApp que atende a Threebor (Luiz). Pode ter mais de um; cada visitante cai em um e fica com ele. (15/12: Fabiana saiu)
 HORARIO:'Segunda a sexta, das 7h às 16h24',  // jornada de 42 h semanais (EC 141/2026, a partir de 16/12/2026). Vazio = não aparece
 REG_URL:'',          // endereço do Apps Script da planilha de contatos. Vazio = não registra
 PIXEL_ID:'',         // Pixel da Meta da Threebor. Vazio = desligado
 GA_ID:''             // Google Analytics 4 (G-XXXX). Vazio = desligado
};
const $=i=>document.getElementById(i), $$=s=>document.querySelectorAll(s);
/* Qual WhatsApp atende este visitante: sorteia um e guarda, para a mesma pessoa falar sempre com o mesmo atendente */
const NUM=(()=>{let n='';try{n=localStorage.getItem('tb_num')||''}catch(e){}
 if(CFG.NUMS.indexOf(n)<0){n=CFG.NUMS[Math.floor(Math.random()*CFG.NUMS.length)];try{localStorage.setItem('tb_num',n)}catch(e){}}return n})();
const fmt=n=>{n=n.slice(2);return '('+n.slice(0,2)+') '+n.slice(2,-4)+'-'+n.slice(-4)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLS=['#2E8B57','#9BD54B','#FFC93C','#2F6FB8','#C8442E','#1C1F1D'];
const NAMES=['Verde','Verde-claro','Amarelo','Azul','Vermelho','Preto'];

/* ===== Origem da visita (rastreamento) ===== */
const limpa=(s,n)=>String(s||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,n);
function origemAtual(){
 const q=new URLSearchParams(location.search),ad=limpa(q.get('utm_content'),24),src=limpa(q.get('utm_source'),14);
 const pago=/paid|cpc|ads/i.test(q.get('utm_medium')||'');
 if(q.get('o'))return limpa(q.get('o'),24);              // link curto próprio: ?o=IG-BIO, ?o=GMN
 if(q.get('gclid'))return 'GADS'+(ad?'-'+ad:'');          // anúncio do Google
 if(ad&&(pago||q.get('fbclid')))return 'AD-'+ad;          // anúncio da Meta (a Meta põe o ID sozinha)
 if(pago)return 'PAGO'+(src?'-'+src:'');
 if(q.get('fbclid'))return 'META-ORG';                    // clique vindo do Facebook/Instagram sem anúncio
 if(src)return src;
 const r=document.referrer?new URL(document.referrer).hostname:'';
 if(!r||r===location.hostname)return 'DIRETO';
 if(/google\./.test(r))return 'GOOGLE';if(/instagram\./.test(r))return 'IG';if(/facebook\.|fb\./.test(r))return 'FB';if(/bing\./.test(r))return 'BING';
 return 'REF-'+limpa(r.replace(/^www\./,'').split('.')[0],12);
}
let ORIGEM='DIRETO';
try{ORIGEM=origemAtual();
 const K='tb_o',D=30*864e5,now=Date.now();
 if(ORIGEM!=='DIRETO')localStorage.setItem(K,JSON.stringify({o:ORIGEM,t:now}));
 else{const s=JSON.parse(localStorage.getItem(K)||'null');if(s&&now-s.t<D)ORIGEM=limpa(s.o,24)+'-R';else if(s)localStorage.removeItem(K)} // -R = voltou depois
}catch(e){}
const ref=b=>'TB-'+b+'-'+ORIGEM;

/* ===== Placa 3D ===== */
/* Espessuras e medidas iguais às da Kasfloor (a Threebor fabrica a mesma linha, confirmado pelo Gabriel em 14/12) */
const ESP=[[10,'Academia'],[15,'Academia'],[20,'Academia e play com brinquedo baixo'],[25,'Play com brinquedo baixo'],[30,'Play com brinquedo baixo ou alto'],[40,'Play com brinquedo alto'],[50,'Play com brinquedo alto']];
/* Medidas da placa no mesmo padrão da Kasfloor: 50 × 50 cm e 100 × 100 cm */
const TAM=[[50,'0,25 m²','4 placas'],[100,'1 m²','1 placa']];
let cm=100,mm=20,pc=0,rz=35,rx=60,auto=!calm;
const slab=$('slab');
function placa(){const t=TAM.find(e=>e[0]===cm);slab.style.setProperty('--mm',mm);slab.style.setProperty('--c',COLS[pc]);
 $('rd').textContent=mm+' mm';$('med').textContent=cm+' × '+cm+' cm × '+mm+' mm';$('area').textContent=t[1];$('pm2').textContent=t[2];
 $('ref').textContent=ESP.find(e=>e[0]===mm)[1];}
function gira(){slab.style.setProperty('--rz',rz+'deg');slab.style.setProperty('--rx',rx+'deg')}
/* espessura: régua com as marcas, igual à prévia da Kasfloor */
const espR=$('espR');espR.max=ESP.length-1;espR.value=ESP.findIndex(e=>e[0]===mm);
$('espT').innerHTML=ESP.map(e=>`<span>${e[0]}</span>`).join('');
const poeEsp=()=>{mm=ESP[+espR.value][0];espR.setAttribute('aria-valuetext',mm+' milímetros');placa();monta()};
espR.addEventListener('input',poeEsp);espR.addEventListener('change',poeEsp);
$('tam').innerHTML=TAM.map(e=>`<button type="button" aria-pressed="${e[0]===cm}" data-t="${e[0]}">${e[0]} × ${e[0]} cm</button>`).join('');
$$('#tam button').forEach(b=>b.addEventListener('click',()=>{cm=+b.dataset.t;$$('#tam button').forEach(x=>x.setAttribute('aria-pressed',x===b));placa();monta()}));
$('swp').innerHTML=COLS.map((c,i)=>`<button type="button" style="background:${c}" aria-label="${NAMES[i]}" title="${NAMES[i]}" aria-pressed="${i===pc}" data-c="${i}"></button>`).join('');
$$('#swp button').forEach(b=>b.addEventListener('click',()=>{pc=+b.dataset.c;$$('#swp button').forEach(x=>x.setAttribute('aria-pressed',x===b));placa();monta()}));
/* arrastar para girar: serve para a placa e para o simulador */
function arrasta(el,fn){let x0,y0,on=false;el.dragged=false;
 el.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;on=true;el.dragged=false});
 el.addEventListener('pointermove',e=>{if(!on)return;const dx=e.clientX-x0,dy=e.clientY-y0;if(!el.dragged&&Math.abs(dx)<5&&Math.abs(dy)<5)return;
  if(!el.dragged){el.dragged=true;try{el.setPointerCapture(e.pointerId)}catch(_){}}x0=e.clientX;y0=e.clientY;fn(dx,dy)});
 const fim=()=>{on=false};el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim);
 el.addEventListener('keydown',e=>{const k={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(k){e.preventDefault();fn(k[0],k[1])}})}
arrasta($('stage'),(dx,dy)=>{auto=false;rz-=dx*.5;rx=Math.max(28,Math.min(80,rx-dy*.35));gira()});
if(auto&&'IntersectionObserver' in window){let vis=false;new IntersectionObserver(es=>{vis=es[0].isIntersecting},{threshold:.2}).observe($('stage'));
 (function loop(){if(!auto)return;if(vis){rz-=.18;gira()}requestAnimationFrame(loop)})()}
placa();gira();

/* ===== Simulador 3D ===== */
const G=8;let c1=0,c2=2,c3=-1,pat='xadrez',mexeu=false,lay=[],bz=45;
const PATS={xadrez:['Xadrez',(r,c,n)=>(r+c)%2===0?0:(n===3&&r%2?2:1)],listras:['Listras',(r,c,n)=>c%n],
 caminho:['Caminho',(r,c,n)=>{const d=Math.abs(r-c);return n===3?(d===0?2:d===1?1:0):(d<=1?1:0)}],
 moldura:['Moldura',(r,c,n)=>{const k=Math.min(r,c,G-1-r,G-1-c);return k===0?1:(n===3&&k===1?2:0)}],liso:['Liso',()=>0]};
const nc=()=>c3>=0?3:2, col=l=>COLS[l===0?c1:l===1?c2:c3];
function setPat(k){pat=k;lay=Array.from({length:G*G},(_,i)=>PATS[k][1](Math.floor(i/G),i%G,nc()))}
function desc(){const cs=[c1,c2].concat(c3>=0?[c3]:[]).filter((v,i)=>pat!=='liso'||i===0).map(i=>NAMES[i]);const u=[...new Set(cs)];
 return PATS[pat][0]+' · '+(u.length>1?u.slice(0,-1).join(', ')+' e '+u[u.length-1]:u[0])}
const board=$('board');let bd;
function rotulo(){board.setAttribute('aria-label','Simulação do piso em 3D: '+desc()+'. Use as setas para girar.')}
function paint(onda){$$('.tile').forEach(t=>{const i=+t.dataset.i;t.style.backgroundColor=col(lay[i]);
 if(onda&&!calm){t.classList.remove('pop');void t.offsetWidth;t.style.animationDelay=((Math.floor(i/G)+i%G)*26)+'ms';t.classList.add('pop')}});rotulo()}
function mudou(){mexeu=true;monta()}
function drawBoard(){let s='<i class="gnd"></i><i class="sx a"></i><i class="sx b"></i><i class="sy a"></i><i class="sy b"></i><i class="bot"></i>';
 for(let r=0;r<G;r++)for(let c=0;c<G;c++)s+=`<div class="tile" data-i="${r*G+c}" style="left:calc(var(--t)*${c});top:calc(var(--t)*${r});background-color:${col(lay[r*G+c])}"></div>`;
 board.innerHTML=`<div class="bd" id="bd">${s}</div><span class="hint"><svg width="16" height="16" aria-hidden="true"><use href="#rot"/></svg>Arraste para girar</span>`;bd=$('bd');
 $$('.tile').forEach(t=>t.addEventListener('click',()=>{if(board.dragged)return;const i=+t.dataset.i;lay[i]=(lay[i]+1)%nc();t.style.backgroundColor=col(lay[i]);
  if(!calm){t.classList.remove('pop');void t.offsetWidth;t.style.animationDelay='0ms';t.classList.add('pop')}rotulo();mudou()}));
 const k=()=>bd.style.setProperty('--k',Math.min(1.2,board.clientWidth/480).toFixed(3));k();
 if('ResizeObserver' in window)new ResizeObserver(k).observe(board);else addEventListener('resize',k);rotulo()}
setPat(pat);drawBoard();
arrasta(board,dx=>{bz-=dx*.5;bd.style.setProperty('--bz',bz+'deg')});
$('pat').innerHTML=Object.entries(PATS).map(([k,v])=>`<button type="button" aria-pressed="${k===pat}" data-p="${k}">${v[0]}</button>`).join('');
$$('#pat button').forEach(b=>b.addEventListener('click',()=>{setPat(b.dataset.p);$$('#pat button').forEach(x=>x.setAttribute('aria-pressed',x===b));paint(true);mudou()}));
function swatches(id,get,set,opt){$(id).innerHTML=(opt?`<button type="button" class="none" aria-pressed="${get()<0}" data-c="-1" aria-label="Nenhuma (só 2 cores)" title="Nenhuma"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 19L19 5"/></svg></button>`:'')+COLS.map((c,i)=>`<button type="button" style="background:${c}" aria-label="${NAMES[i]}" title="${NAMES[i]}" aria-pressed="${i===get()}" data-c="${i}"></button>`).join('');
 $(id).querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const was=nc();set(+b.dataset.c);$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(nc()!==was)setPat(pat);paint(true);mudou()}))}
swatches('sw1',()=>c1,v=>c1=v);swatches('sw2',()=>c2,v=>c2=v);swatches('sw3',()=>c3,v=>c3=v,true);

/* ===== Fotos: leve inclinação 3D com o mouse ===== */
if(!calm&&matchMedia('(hover:hover) and (pointer:fine)').matches)$$('[data-tilt]').forEach(el=>{const im=el.querySelector('img');
 el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;im.style.transform=`rotateY(${x*7}deg) rotateX(${-y*7}deg) scale(1.05)`});
 el.addEventListener('pointerleave',()=>{im.style.transform=''})});

/* ===== Mensagens do WhatsApp (com o código de origem) ===== */
let usoSel='Play e parquinho';
const wa=(t,b)=>'https://wa.me/'+NUM+'?text='+encodeURIComponent(t+'\n(Site Threebor · ref '+ref(b)+')');
const COMPLETAR='\nCidade: \nÁrea aproximada (m²): ';
function formMsg(){const m=$('m2').value.match(/\d+(?:[,\.]\d+)?/),m2=m?m[0]:'',cid=$('cidade').value.replace(/[<>\u0000-\u001F]/g,' ').trim().slice(0,60);
 return 'Olá! Quero um orçamento de piso da Threebor.\nUso: '+usoSel+'\nCidade: '+cid+'\nÁrea aproximada (m²): '+m2+(mexeu?'\nDesenho que montei no site: '+desc():'')}
function monta(){$$('.wa').forEach(a=>{const k=a.dataset.msg,u=a.dataset.uso,b=a.dataset.b||'SITE';
 a.href=wa(u?'Olá! Quero um orçamento de piso da Threebor para: '+u+'.'+COMPLETAR
  :k==='desenho'?'Olá! Quero um orçamento de piso da Threebor com este desenho: '+desc()+'.'+COMPLETAR
  :k==='placa'?'Olá! Quero um orçamento de piso da Threebor. Placa de '+cm+' × '+cm+' cm, '+mm+' mm, cor '+NAMES[pc]+'.'+COMPLETAR
  :k==='form'?formMsg():'Olá! Vim pelo site da Threebor e quero um orçamento de piso de borracha.'+COMPLETAR,b)})}
$$('.chips button').forEach(b=>b.addEventListener('click',()=>{usoSel=b.textContent;$$('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));monta()}));
['cidade','m2'].forEach(i=>$(i).addEventListener('input',monta));
$('form').addEventListener('submit',e=>{e.preventDefault();$('enviar').click()});
$$('a[href="#privacidade"]').forEach(a=>a.addEventListener('click',()=>{$('privacidade').querySelector('details').open=true}));
if('IntersectionObserver' in window){const vis={},bar=$('mbar');const io=new IntersectionObserver(es=>{es.forEach(e=>vis[e.target.id]=e.isIntersecting);bar.classList.toggle('off',!!(vis.topo||vis.orcamento))},{threshold:.1});['topo','orcamento'].forEach(i=>io.observe($(i)))}

/* ===== Registro do clique: planilha, Pixel e Analytics ===== */
$$('.wa').forEach(a=>a.addEventListener('click',()=>{const b=a.dataset.b||'SITE';
 if(CFG.REG_URL)try{navigator.sendBeacon(CFG.REG_URL,JSON.stringify({ref:ref(b),botao:b,origem:ORIGEM,uso:a.dataset.uso||(b==='FORM'?usoSel:'')}))}catch(e){}
 if(window.fbq)fbq('track','Contact',{content_name:b});
 if(window.gtag)gtag('event','generate_lead',{botao:b,origem:ORIGEM})}));
function liga(){
 if(CFG.PIXEL_ID&&!window.fbq){!function(f,b,e,v,n,t,s){n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',CFG.PIXEL_ID);fbq('track','PageView')}
 if(CFG.GA_ID&&!window.gtag){const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+CFG.GA_ID;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',CFG.GA_ID)}}
if(CFG.PIXEL_ID||CFG.GA_ID){let c=null;try{c=localStorage.getItem('tb_ck')}catch(e){}
 if(c==='s')liga();else if(c!=='n'){$('ck').hidden=false;
  $('ckS').onclick=()=>{try{localStorage.setItem('tb_ck','s')}catch(e){}$('ck').hidden=true;liga()};
  $('ckN').onclick=()=>{try{localStorage.setItem('tb_ck','n')}catch(e){}$('ck').hidden=true}}}

/* ===== Telefone e horário vêm da configuração ===== */
$('fone').textContent=CFG.NUMS.map(fmt).join(' ou ');
if(CFG.HORARIO){$('hora').textContent=' '+CFG.HORARIO+'.';const h=$('hora2');h.appendChild(document.createElement('br'));h.appendChild(document.createTextNode('Atendimento: '+CFG.HORARIO))}
monta();
})();
