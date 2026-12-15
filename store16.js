export function shop({M,SLOT,drawItem,mb32,hs,esc,fm,price16,jobs16,pack16,ready16,btn16,openSheet,closeSheet,render,state,tab}){
 const names={cpu:'Процессоры',mb:'Материнки',gpu:'Видеокарты',ram:'Память',ssd:'Накопители',psu:'Блоки питания',case:'Корпуса'};
 const cache=new Map(),cats=Object.keys(names).filter(c=>SLOT.includes(c));
 function pic(c,i){
  const m=M[c][i],key=c+'-'+m.n;
  if(cache.has(key))return cache.get(key);
  const a=document.createElement('canvas');a.width=416;a.height=336;
  const x=a.getContext('2d'),sd=hs(key)>>>0,r=mb32(sd);
  x.translate(16,24);
  drawItem(x,{...m,cat:c,id:key,sd,m:m.n,cond:100,def:[]},c==='psu'||(c==='case'&&i===1)?1:0,384,288,()=>.29+.42*r());
  if(c==='gpu'){
   x.resetTransform();x.globalCompositeOperation='source-atop';
   x.fillStyle=['#a72634','#568549','#65728b','#9c7951','#ba2f40','#5e7886','#b0becf'][i%7]+'38';x.fillRect(0,0,416,336);
   x.globalCompositeOperation='source-over';x.textAlign='right';x.font='bold 11px Arial';x.fillStyle='#fff';x.fillText(m.n,340,122,115);
  }
  const pixels=x.getImageData(0,0,416,336).data;
  let l=416,t=336,b=0,h=0;
  for(let n=3;n<pixels.length;n+=4)if(pixels[n]>48){
   const u=(n>>2)%416,v=Math.floor(n/1664);
   l=Math.min(l,u);t=Math.min(t,v);b=Math.max(b,u);h=Math.max(h,v)
  }
  const out=document.createElement('canvas');out.width=Math.max(1,b-l+13);out.height=Math.max(1,h-t+13);
  out.getContext('2d').drawImage(a,6-l,6-t);
  const url=out.toDataURL();cache.set(key,url);a.width=out.width=0;return url
 }
 const info=(c,m)=>({cpu:'Для платы с сокетом '+m.s+'. При подборе охлаждения учитывай тепловой пакет '+m.tdp+' Вт.',mb:'Подходит для процессоров '+m.s+' и модулей памяти '+m.t+'.',ram:'Для платы с поддержкой '+m.t+'. Частота модуля — '+m.n.split(' ').pop()+' МГц.',gpu:'Видеокарта для игровой сборки. При выборе блока питания учти потребление карты ('+m.tdp+' Вт) и процессора.',ssd:m.n.includes('SATA')?'Диск SATA для системы и программ. Подключается кабелем к плате.':'Для системы и игр. Проверь наличие слота M.2 с поддержкой NVMe.',psu:'Мощность '+m.w+' Вт. Оставь запас для пиковой нагрузки процессора и видеокарты.',case:['Базовый корпус для бюджетной сборки.','Корпус DeepCool для домашнего или игрового компьютера.','Панорамный корпус для сборки с видимыми комплектующими.'][M.case.indexOf(m)]})[c];
 const spec=m=>[m.s,m.t,m.tdp&&m.tdp+' Вт',m.w&&m.w+' Вт'].filter(Boolean).join(' · ');
 const all=cats.flatMap(c=>M[c].map((m,i)=>({c,m,i})));
 let q='',sort=0;
 function reset(){q='';sort=0}
 document.addEventListener('input',e=>{if(e.target.id==='tbquery'){q=e.target.value;render()}});
 window.addEventListener('click',e=>{
  const el=e.target.closest('[data-tb],[data-b16]');if(!el)return;
  if(/^(home|tab:|shop)/.test(el.dataset.b16||'')){reset();requestAnimationFrame(()=>{const a=document.querySelector('.tbshop');if(a)a.scrollTop=0;document.querySelector('.tbshop nav .selected')?.scrollIntoView({block:'nearest',inline:'nearest'})})}
  if(el.closest('.tbdetail')&&el.dataset.b16?.startsWith('buy:')){closeSheet();return}
  if(!el.dataset.tb)return;
  e.stopImmediatePropagation();
  if(el.dataset.tb==='sort'){sort=(sort+1)%3;render();return}
  if(el.dataset.tb==='clear'){reset();document.getElementById('tbquery').value='';render();return}
  if(el.dataset.tb==='kit'){document.getElementById('tbkit')?.scrollIntoView({behavior:'smooth'});return}
  const [c,i]=el.dataset.tb.split(':'),m=M[c][i];
  openSheet(()=>`<div class="tbdetail"><div style="background:white;border-radius:20px;padding:22px"><img style="display:block;width:100%;height:180px;object-fit:contain" src="${pic(c,i)}"></div><h2>${esc(m.n)}</h2><strong style="font-size:23px;color:#bd32ca">${fm(price16(m))}</strong><p>Новое · ${names[c]} ${spec(m)}</p><p style="line-height:1.45">${info(c,m)}</p><p>Доставка на склад через 1–2 игровых дня</p><button class="btn" style="width:100%;background:#a021ce;color:white" data-b16="buy:${c}:${i}">Купить за ${fm(price16(m))}</button></div>`)
 },true);
 return function(){
  const S=state(),k=tab(),j=jobs16(),kit=pack16(j),home=!k&&!q.trim(),active=!j.sold1&&!ready16(j,1).length;
  const list=all.filter(({m,c})=>(!k||k===c)&&q.toLowerCase().trim().split(/\s+/).every(w=>(names[c]+' '+m.n+' '+spec(m)).toLowerCase().includes(w)));
  if(sort)list.sort((a,b)=>(sort===1?1:-1)*(a.m.b-b.m.b));
  const img=(c,i)=>`<img alt="${esc(M[c][i].n)}" src="${pic(c,i)}">`;
  const gpu=Math.max(0,M.gpu.findIndex(m=>m.n.includes('4070')));
  return `<style>
.tbshop{height:100%;overflow:auto;background:#f6f6f9;color:#222;padding-bottom:48px;scroll-padding-top:165px;--grad:linear-gradient(112deg,#fc3891,#aa45f1 62%,#6533f6)}
.tbshop button{font:inherit;color:inherit;background:white;border:none;cursor:pointer;padding:0}
.tbshop header{background:linear-gradient(115deg,#cc17b2,#7a2bf5);padding:43px 13px 13px;color:white}
.tbshop header div,.tbshop .tbline{display:flex;align-items:center;justify-content:space-between;gap:6px}
.tbshop header b{font-size:25px;letter-spacing:-1px}.tbshop header span{background:#ffffff30;padding:5px 11px;border-radius:24px;font-weight:700;font-size:15px}
.tbshop label{display:flex;align-items:center;gap:9px;background:white;border-radius:13px;margin-top:10px;padding:0 12px;color:#93939f}
.tbshop #tbquery{font:inherit;color:#222;background:white;border:0;outline:0;min-width:0;width:100%;height:44px;padding:0;margin:0}
.tbshop nav{display:flex;gap:7px;overflow:auto;scrollbar-width:none;padding:11px 13px}
.tbshop nav button,.tbshop .sort{flex:none;padding:10px 12px;border-radius:12px;font-size:14px;font-weight:650;box-shadow:0 2px 6px #19142a08;white-space:nowrap}
.tbshop nav .selected{background:#232323;color:white}
.tbshop main{padding:1px 13px}.tbshop .promo{background:var(--grad);color:white;display:flex;align-items:center;width:100%;text-align:left;padding:16px;border-radius:19px;margin-bottom:12px;line-height:1.42;font-size:14px}
.tbshop .promo b{display:block;font-size:21px;line-height:1.18;margin-bottom:6px;letter-spacing:-.6px}
.tbshop .promo img{flex:0 0 38%;min-width:0;width:38%;filter:drop-shadow(0 10px 5px #30006466)}
.tbshop .tbgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tbshop .tbgrid button{border-radius:15px;padding:10px 2px 8px;font-size:clamp(11px,3.35vw,14px);font-weight:650;overflow-wrap:anywhere}
.tbshop img{display:block;object-fit:contain;width:100%;height:48px;margin:0 auto 5px;filter:drop-shadow(0 3px 2px #20203224)}
.tbshop .tbgrid:not(.two) button:last-child{grid-column:span 3;display:flex;align-items:center;justify-content:center;gap:12px}.tbshop .tbgrid:not(.two) button:last-child img{width:44px;margin:0}.tbshop .tbgrid img{width:76%}.tbshop .promo img{height:auto;max-height:92px}
.tbshop .two{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tbshop .two button{text-align:left;padding:11px;display:flex;flex-direction:column;gap:5px;font-size:14px}
.tbshop .two img{height:103px;padding:7px}.tbshop .two strong{color:#ae159f;font-size:18px}
.tbshop small{font-size:12px;font-weight:450;color:#737380;line-height:1.4}
.tbshop .two em,.tbshop #tbkit .btn{font:600 13px system-ui;color:white;background:#a223cd;border-radius:10px;padding:9px;text-align:center;width:100%;margin-top:auto}
.tbshop .tbline{margin:16px 0 11px;font-size:18px}.tbshop .sort{color:#8527b7;font-size:13px}
.tbshop #tbkit{background:white;border-radius:17px;padding:14px;margin-top:16px}.tbshop #tbkit .tbline{font-size:13px}.tbshop #tbkit .tbline button{background:#f6f2fa;color:#9226ba;padding:8px;border-radius:9px;white-space:nowrap}
</style><div class="tbshop"><header><div><b>ТехноБокс</b><span>${fm(S.money)}</span></div>
<label><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input id="tbquery" placeholder="Искать в ${k?'категории':'ТехноБоксе'}" value="${esc(q)}"><button data-tb="clear" aria-label="Очистить">${q?'×':''}</button></label></header>
<nav>${['',...cats].map(c=>`<button class="${c===k?'selected':''}" data-b16="${c?'tab:'+c:'home'}">${names[c]||'Главная'}</button>`).join('')}</nav>
<main>${home?`<button class="promo" data-b16="orders"><span><b>Мои заказы ›</b>${active?'Собери ПК за '+fm(j.budget)+' до конца дня '+j.until+'. Детали в пути занимают место на складе.':'Открой список заказов и проверь готовые сборки.'}</span></button>
<button class="promo" ${active?'data-tb="kit"':'data-b16="tab:gpu"'}><span><b>Неделя железа</b>Новые комплектующие для сборок. Доставим на склад за 1–2 дня ›</span>${img('gpu',gpu)}</button>
<div class="tbgrid">${cats.map(c=>`<button data-b16="tab:${c}">${img(c,c==='gpu'?gpu:Math.min(2,M[c].length-1))}${names[c]}</button>`).join('')}</div>` : ''}
${home&&active?`<section id="tbkit"><b>ПК на заказ · ${fm(j.budget)}</b><p><small>Сборка с деталями обойдётся в ${fm(j.cost)} · срок до конца дня ${j.until}</small></p>${j.parts.map((p,i)=>{
 const n=M[p.cat].findIndex(x=>x.n===p.m),way=S.deliv.find(d=>d.it?.m===p.m);
 return `<div class="tbline"><button data-tb="${p.cat}:${n}">${esc(p.m)}</button>${kit[i]?'✓':way?'В пути · день '+way.day:`<button data-b16="buy:${p.cat}:${n}">${fm(price16(M[p.cat][n]))}</button>`}</div>`
 }).join('')}${btn16('build','К сборке · '+kit.filter(Boolean).length+'/7',!kit.every(Boolean))}</section>` : ''}
<div class="tbline"><b>${q?'Найдено · '+list.length:names[k]||'Все товары'}</b><button class="sort" data-tb="sort">${['По цене ↕','Сначала дешевле ↑','Сначала дороже ↓'][sort]}</button></div>
<div class="tbgrid two">${list.map(({m,c,i})=>`<button data-tb="${c}:${i}">${img(c,i)}<strong>${fm(price16(m))}</strong>${esc(m.n)}<small>${spec(m)||names[c]}<br>Доставка за 1–2 дня</small><em>Подробнее</em></button>`).join('')}</div>${!list.length?'<button class="sort" data-tb="clear">Сбросить поиск</button>':''}</main></div>`
 }
}
