export function install({state,A,CARS,openSheet,closeSheet,carSvg,esc,fm,addMoney,save,toast,TESTS,plusActions,hap,drawSheet,revealDef,testDone,testsFor,vAuto,vTest,vSelf,inspect}){
function bid18(z){
 const km=parseInt(String(z.km).replace(/\D/g,''),10)||0;
 const cut=20+Math.min(10,Math.round(km/30000));
 return {cut,p:Math.round(z.p*(100-cut)/100)}
}
let sale18=null;
Object.assign(A,{
 quote18(k){
  const z=CARS.find(c=>c.k===k);if(!z||!state().cars?.includes(k)||inspect().travelling)return;
  sale18=k;const {cut,p}=bid18(z);
  openSheet(()=>`<h2>Продать ${esc(z.n)}?</h2>${carSvg(z,120)}<p>Цена в салоне · ${fm(z.p)}</p><p class="sub">Скидка за пробег ${z.km} км · −${cut}%</p><p>${state().car!==k?'':state().cars.length>1?'Пересядешь на другую машину из гаража.':'После продажи своей машины не останется.'}</p><button class="btn w" data-plus="sell18" data-key="${k}">Продать за ${fm(p)}</button><button class="btn s w" style="margin-top:8px" data-plus="cancel18">Отмена</button>`)
 },
 cancel18(){sale18=null;closeSheet()},
 sell18(k){
  const z=CARS.find(c=>c.k===k);
  if(!z||sale18!==k||!state().cars?.includes(k)||inspect().travelling||!inspect().sheetFn)return;
  sale18=null;state().cars=state().cars.filter(v=>v!==k);
  if(state().car===k)state().car=state().cars[0]||null;
  const {p}=bid18(z);addMoney(p,'Продажа · '+z.n,'🚗');save();closeSheet();toast(z.n+' продана · +'+fm(p),'auto')
 }
});
TESTS.phone.splice(3,0,{k:'screen18',n:'Экран и сенсор',ic:'📱',d:['scr'],ok:'Проверка пройдена. Трещин нет',bad:'На стекле трещина'});
const mini18=t=>['fid','cam','screen18'].includes(t.k);
function phone18(x,it,t,back){
 const a=inspect().test,broken=it.def.some(d=>t.d.includes(d.k)),face=/iphone/i.test(it.m)&&!/(SE| 8| 7| 6)/i.test(it.m);
 const key=t.k==='fid'?(face?'Face ID':'Отпечаток пальца'):t.n;
 const btn=(act,label)=>`<button class="btn w" style="margin-top:10px" data-plus="step18" data-key="${act}">${label}</button>`;
 let body='';
 if(t.k==='fid'){
  body=`<p>${face?'Нажми на лицо в рамке и удерживай':'Прижми палец к сканеру'} на секунду.</p>
  <style>@keyframes scan18{from{transform:scaleX(0)}to{transform:scaleX(1)}}#bio18:active i{animation:scan18 .95s linear both}</style>
  <button id="bio18" aria-label="Сканирование" style="margin:22px auto;display:grid;place-items:center;width:154px;height:154px;border-radius:${face?'36px':'50%'};background:#2187f018;color:#429aff;border:2px solid currentColor;touch-action:none;user-select:none;-webkit-touch-callout:none">
  <svg width="88" height="88" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3">${face?'<path d="M10 26V11H25 M55 11H70V26 M10 54V69H25 M55 69H70V54 M27 29V35 M53 29V35 M40 29V43H36 M27 51Q40 63 53 51"/>':'<path d="M11 33C16 1 66 2 69 36 M10 51Q14 46 15 37C18 10 60 10 63 37Q64 53 71 57 M14 60Q21 52 22 37C24 18 54 18 56 38Q57 54 65 64 M20 66Q29 55 29 38C31 26 48 27 49 39Q50 58 58 69 M28 70Q39 55 37 39 M43 40Q44 60 50 71 M36 70L40 61"/>'}</svg><i style="height:5px;width:75px;border-radius:4px;background:currentColor;transform:scaleX(0);transform-origin:left"></i></button>`
 }else if(t.k==='cam'){
  body=`<p>${a.i?'Нажми на затвор и проверь резкость снимка.':'Коснись вывески кафе, чтобы навести фокус.'}</p>
  <div style="position:relative;overflow:hidden;border-radius:20px;background:#17191c;padding:10px">
  <div style="height:200px;background:linear-gradient(#8ed6fd 42%,#9fb194 42% 76%,#746f68 76%);filter:blur(${a.i&&!broken?0:3}px);transition:filter .25s;position:relative">
  <div style="position:absolute;inset:23% 15% 16%;background:#ffe5ba;border-bottom:8px solid #975a3d"><div style="margin:52px 11% 0;height:58px;background:repeating-linear-gradient(90deg,#2c4453 0 28%,#fdcf90 28% 33%)"></div></div>
  <button data-plus="step18" data-key="focus" style="position:absolute;left:11%;width:78%;top:24%;height:44px;background:#ae392e;font:bold 22px system-ui;letter-spacing:5px;color:white">КАФЕ</button></div>
  <div style="pointer-events:none;position:absolute;top:48px;left:25%;width:50%;height:64px;border:2px solid ${a.i?'#ffdc35':'white'};border-radius:8px"></div>
  <button aria-label="Снять" data-plus="step18" data-key="shot" ${a.i?'':'disabled'} style="display:block;margin:14px auto 4px;background:white;opacity:${a.i?1:.4};width:52px;height:52px;border-radius:50%;border:4px solid #222;outline:2px solid white"></button></div>`
 }else{
  const colors=['#fa2839','#16d369','#195bff','#fff','#050505'];
  body=a.i<5?`<p>Проверь заливку экрана · ${a.i+1} из 5</p><button data-plus="step18" data-key="color" style="display:block;width:100%;height:220px;border-radius:16px;border:5px solid #34363c;background:${colors[a.i]}">${broken?'<svg width="100%" height="100%" viewBox="0 0 300 210" preserveAspectRatio="none"><path d="M0 0L42 45 37 72 102 108 126 186 M42 45L95 39 166 57 M37 72L8 156" stroke="#888" stroke-width="3" fill="none"/></svg>':''}</button>${btn('color',a.i===4?'Проверить сенсор':'Следующий цвет')}`:
  `<p>Проведи пальцем по всем клеткам · ${a.lit.length}/20</p><div id="grid18" style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;touch-action:none;user-select:none">${Array.from({length:20},(_,i)=>`<button aria-label="Сектор ${i+1}" data-plus="step18" data-key="cell${i}" style="height:clamp(38px,7vh,65px);background:${a.lit.includes(i)?'#24c788':'#8796ac55'};border-radius:6px"></button>`).join('')}</div>`
 }
 return '<h2>'+key+'</h2>'+(a.res?'<div class="card">'+esc(a.res)+'</div>':body)+back
}
function step18(action){
 const a=inspect().test;if(!a||a.res||!inspect().sheetFn||!document.querySelector('#phone18'))return;
 const x=state().market.find(v=>v.id===a.id);if(!x)return;
 const it=a.extra?x.kit?.find(i=>i.id===a.extra):x.it;if(it?.cat!=='phone')return;
 const t=testsFor(it).find(v=>v.k===a.k);if(!t||!mini18(t))return;
 if(a.k==='cam'){
  if(action==='focus'){a.i=1;hap('light');drawSheet();return}
  if(action!=='shot'||!a.i)return
 }else if(a.k==='screen18'){
  if(action==='color'&&a.i<5){a.i++;drawSheet();return}
  const n=Number(action.slice(4));if(a.i!==5||!action.startsWith('cell')||!Number.isInteger(n)||n<0||n>=20||a.lit.includes(n))return;
  a.lit.push(n);if(a.lit.length<20){drawSheet();return}
 }else if(action!=='scan')return;
 const bad=it.def.some(d=>t.d.includes(d.k));revealDef(x,it,t.d,1);
 a.res=bad?'⚠️ '+t.bad:'✅ '+t.ok;
 testDone(x,{...t,k:t.k+(a.extra||'')});hap(bad?'warn':'ok');drawSheet()
}
Object.assign(plusActions,{step18,sell18:A.sell18,cancel18:A.cancel18});
let finger18=null;
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('#bio18,#grid18');if(!el||finger18||!e.isPrimary)return;
 const a=inspect().test;el.setPointerCapture(e.pointerId);
 finger18={id:e.pointerId,el,a};
 if(el.id==='bio18')finger18.timer=setTimeout(()=>{if(inspect().test===a&&el.isConnected&&finger18?.a===a)step18('scan')},950);
 else if(e.target.dataset.key)step18(e.target.dataset.key)
});
document.addEventListener('pointermove',e=>{
 const f=finger18;if(!f||f.id!==e.pointerId||inspect().test!==f.a)return;
 const b=document.elementFromPoint(e.clientX,e.clientY);
 if(!f.el.contains(b)){clearTimeout(f.timer);return}
 if(f.el.id==='grid18'&&b.dataset.key)step18(b.dataset.key)
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
 if(finger18?.id===e.pointerId){clearTimeout(finger18.timer);finger18=null}
},true);


const oldKit=plusActions.topenk;
plusActions.topenk=key=>{
 const [id,k,iid]=key.split('|'),it=state().market.find(x=>x.id===id)?.kit?.find(i=>i.id===iid);
 if(it?.cat!=='phone'||!mini18({k}))return oldKit(key);
 inspect().start({id,k,extra:iid,i:0,lit:[],run:0,res:null});
 openSheet(view)
};
function view(){
 const a=inspect().test,x=a&&state().market.find(y=>y.id===a.id);
 const it=a?.extra?x?.kit?.find(i=>i.id===a.extra):x?.it;
 if(it?.cat!=='phone'||!mini18(a))return vTest();
 const t=testsFor(it).find(z=>z.k===a.k);
 const back=`<button class="btn w" style="margin-top:12px" data-plus="tself" data-key="${x.id}">Проверить дальше ›</button><button class="btn s w" style="margin-top:8px" data-plus="tback" data-key="${x.id}">‹ Назад к объявлению</button>`;
 return '<div id="phone18">'+phone18(x,it,t,back)+'</div>'
}
function auto(){
 const s=state(),cars=CARS.filter(z=>s.cars?.includes(z.k));
 const html=vAuto();if(!cars.length)return html;
 const bids=cars.map(z=>`<button class="btn s w" style="margin-top:8px;white-space:normal;height:auto" data-a="quote18" data-v="${z.k}">${esc(z.n)} · ${fm(bid18(z).p)} (−${bid18(z).cut}%)</button>`).join('');
 return html.replace('свои колёса</span></div>', 'свои колёса</span></div><div class="card"><b>Продать машину салону</b>'+bids+'</div>')
}

// Add cancellation beside the existing meeting choices.
const sheet=document.getElementById('shB');
const insertCancel=()=>{
 if(!sheet)return;
 const choice=sheet.querySelector('[data-plus="shift411"]');
 if(!choice||sheet.querySelector('[data-plus="cancelDate"]'))return;
 const chat=state().chats.find(c=>c.id===choice.dataset.key);
 if(!chat||chat.k!=='buy'||chat.st!=='meet')return;
 const button=document.createElement('button');
 button.className='btn s w';button.style.marginTop='10px';
 button.dataset.plus='cancelDate';button.dataset.key=chat.id;
 button.textContent='Отменить сделку';
 choice.closest('.cmpw')?.appendChild(button)
};
if(sheet)new MutationObserver(insertCancel).observe(sheet,{childList:true,subtree:true});
insertCancel();
return {vAuto:auto,vTest:view}
}