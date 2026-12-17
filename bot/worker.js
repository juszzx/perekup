// Бот «Перекуп: Техника» — Cloudflare Worker
// Секрет BOT_TOKEN (токен от @BotFather), переменная ADMIN_ID (твой Telegram ID, куда слать баги)
const GAME_URL = 'https://juszzx.github.io/perekup/';
const CHANNEL_URL = 'https://t.me/perekup_tech_news';
const WELCOME_IMG = 'https://juszzx.github.io/perekup/welcome.jpg';
const BUG_ASK = '🐞 Опиши баг одним сообщением: что делал и что пошло не так. Можно приложить скриншот.';

const WELCOME = `<b>📱 Перекуп: Техника</b>

Привет! Это симулятор перекупа прямо в Телеграме 💰

🔎 Ищи телефоны, видеокарты, ноуты и консоли дешевле рынка
🗣 Торгуйся с продавцами — и не дай себя развести
🗺 Катайся за товаром по настоящей карте Москвы
💸 Продавай с наваром, качай репутацию и стань королём перекупа

Жми <b>«Играть»</b> 👇`;

const HELP = `<b>❓ Как играть</b>

1. Открой <b>Барахолку</b> и найди то, что продают дешевле рынка. Цены сверяй в приложении «Интернет».
2. Напиши или позвони продавцу, поторгуйся.
3. Доберись до него (пешком, на автобусе или такси), проверь товар и купи.
4. Почини или почисти, выстави подороже и дождись покупателя.
5. Остерегайся реплик, утопленников и мошенников с предоплатой 😉

Новости и обновления — в канале 📢`;

const kb = () => ({
  inline_keyboard: [
    [{ text: '🎮 Играть', web_app: { url: GAME_URL } }],
    [{ text: '📢 Канал с новостями', url: CHANNEL_URL }],
    [{ text: '🐞 Сообщить о баге', callback_data: 'bug' }, { text: '❓ Как играть', callback_data: 'help' }],
  ],
});

async function tg(env, method, body, signal) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...(signal?{signal}:{}),
  });
  return r.json();
}
async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}
// проверка подписи Telegram WebApp initData
async function checkInit(env, initData) {
  try {
    const p = new URLSearchParams(initData); const hash = p.get('hash'); if (!hash) return null; p.delete('hash');
    const dcs = [...p.entries()].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => `${k}=${v}`).join('\n');
    const secret = await hmac('WebAppData', env.BOT_TOKEN);
    const h = [...await hmac(secret, dcs)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (h !== hash) return null;
    return JSON.parse(p.get('user') || '{}');
  } catch (e) { return null; }
}
const esc = s => String(s || '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const who = u => `${esc([u.first_name, u.last_name].filter(Boolean).join(' '))}${u.username ? ' @' + esc(u.username) : ''} (id ${u.id})`;

async function sendWelcome(env, chat) {
  const r = await tg(env, 'sendPhoto', { chat_id: chat, photo: WELCOME_IMG, caption: WELCOME, parse_mode: 'HTML', reply_markup: kb() });
  if (!r.ok) await tg(env, 'sendMessage', { chat_id: chat, text: WELCOME, parse_mode: 'HTML', reply_markup: kb() });
}
async function askBug(env, chat) {
  await tg(env, 'sendMessage', { chat_id: chat, text: BUG_ASK, reply_markup: { force_reply: true, input_field_placeholder: 'Что сломалось?' } });
}
async function toAdmin(env, title, from, msg) {
  if (!env.ADMIN_ID) return;
  await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `${title}\nОт: ${who(from)}`, parse_mode: 'HTML' });
  if (msg) {
    const f = await tg(env, 'forwardMessage', { chat_id: env.ADMIN_ID, from_chat_id: msg.chat.id, message_id: msg.message_id });
    if (f.ok && env.DB) {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS report_replies (mid INTEGER PRIMARY KEY, uid INTEGER NOT NULL)').run();
      await env.DB.prepare('INSERT OR REPLACE INTO report_replies (mid,uid) VALUES (?,?)').bind(f.result.message_id, from.id).run();
    }
  }
}

const PACKS = {
  m100: { t: '100 000 ₽ в игре', st: 25 },
  m500: { t: '500 000 ₽ в игре', st: 99 },
  m2m: { t: '2 000 000 ₽ в игре', st: 299 },
  cap10: { t: 'Склад +10 мест', st: 49 },
  c_gold: { t: 'Золотой кейс', st: 15 },
  c_dia: { t: 'Алмазный кейс', st: 39 },
  bundle_start: {"t":"Начинающий перекуп","st":29},
  bundle_master: {"t":"Мастерская","st":49},
  bundle_builder: {"t":"Сборщик ПК","st":79},
  bundle_apple: {"t":"Apple Pack","st":99},
  bundle_club: {"t":"Владелец клуба","st":169},
  bundle_magnate: {"t":"Магнат","st":449},
};


const BUNDLE_IDS=["bundle_start","bundle_master","bundle_builder","bundle_apple","bundle_club","bundle_magnate"];
const isBundle=id=>BUNDLE_IDS.includes(id);
const bundlesEnabled=env=>!!env.DB && env.ENABLE_BUNDLES==='1';

async function broadcastInit(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS broadcast_users (id INTEGER PRIMARY KEY, opted_out INTEGER NOT NULL DEFAULT 0)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS broadcasts (id INTEGER PRIMARY KEY, mid INTEGER NOT NULL, cursor INTEGER DEFAULT 0, sent INTEGER DEFAULT 0, failed INTEGER DEFAULT 0, state TEXT DEFAULT \'draft\')').run();
}
const broadcastAdmin = (env,m) => !!env.ADMIN_ID && m.chat.type==='private' && String(m.from.id)===String(env.ADMIN_ID);
const broadcastButtons = (id, label) => ({inline_keyboard:[[{text:label,callback_data:'bc:go:'+id},{text:'Отмена',callback_data:'bc:stop:'+id}]]});
// Scheduled delivery: a single admin confirmation queues the entire broadcast.
const BC_BATCH=12;
async function broadcastAutoInit(env){
 await env.DB.prepare('CREATE TABLE IF NOT EXISTS broadcast_auto (id INTEGER PRIMARY KEY, next_at INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0)').run();
}
async function broadcastStep(env,q) {
 const m=q.message,chat=m.chat.id;
 if(!env.ADMIN_ID||m.chat.type!=='private'||String(q.from.id)!==String(env.ADMIN_ID))return;
 await broadcastInit(env);await broadcastAutoInit(env);
 const [,action,raw]=q.data.split(':'),id=Number(raw);
 if(!Number.isSafeInteger(id)||id<=0)return;
 if(action==='stop'){
   const stopped=await env.DB.prepare("UPDATE broadcasts SET state='cancelled' WHERE id=? AND state IN ('draft','ready','running') RETURNING sent,failed").bind(id).first();
   if(stopped)return tg(env,'sendMessage',{chat_id:chat,text:'Рассылка остановлена. Отправлено: '+stopped.sent+' · Ошибок: '+stopped.failed+'. Уже отправленные сообщения не удалены.'});
   return;
 }
 if(action!=='go')return;
 const job=await env.DB.prepare("SELECT id,state FROM broadcasts WHERE id=?").bind(id).first();
 if(!job||!['draft','ready','running'].includes(job.state))return;
 await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO broadcast_auto(id,next_at,lease_until) SELECT id,0,0 FROM broadcasts WHERE id=? AND state IN ('draft','ready')").bind(id),
   env.DB.prepare("UPDATE broadcasts SET state='ready' WHERE id=? AND state='draft' AND EXISTS(SELECT 1 FROM broadcast_auto WHERE id=?)").bind(id,id)
 ]);
 return tg(env,'sendMessage',{chat_id:chat,text:'Рассылка поставлена в очередь. Следующие партии отправятся автоматически. По завершении пришлю итог.',reply_markup:{inline_keyboard:[[{text:'Остановить рассылку',callback_data:'bc:stop:'+id}]]}});
}
async function broadcastTick(env){
 if(!env.DB||!env.ADMIN_ID)return;
 const now=Date.now(),lease=now+120000;
 let acquired;
 try{
   acquired=await env.DB.prepare("UPDATE broadcast_auto SET lease_until=?1 WHERE id=(SELECT a.id FROM broadcast_auto a JOIN broadcasts b ON b.id=a.id WHERE a.next_at<=?2 AND a.lease_until<=?2 AND b.state IN ('ready','running') ORDER BY a.id LIMIT 1) AND lease_until<=?2 RETURNING id").bind(lease,now).first();
 }catch(e){if(String(e.message||e).includes('no such table'))return;throw e}
 if(!acquired)return;
 const id=acquired.id,chat=Number(env.ADMIN_ID);
 let job,delay=60000,more=true,problem=false;
 try{
   job=await env.DB.prepare("UPDATE broadcasts SET state='running' WHERE id=? AND state IN ('ready','running') RETURNING *").bind(id).first();
   if(!job)return;
   let cursor=job.cursor,sent=job.sent,failed=job.failed;
   const rows=(await env.DB.prepare("SELECT id FROM (SELECT id FROM seen UNION SELECT id FROM broadcast_users WHERE opted_out=0) WHERE id>? AND id NOT IN (SELECT id FROM broadcast_users WHERE opted_out=1) ORDER BY id LIMIT "+(BC_BATCH+1)).bind(cursor).all()).results||[];
   more=rows.length>BC_BATCH;
   for(const row of rows.slice(0,BC_BATCH)){
     if(Date.now()>now+45000){more=true;break}
     const gate=await env.DB.prepare("SELECT b.state,COALESCE((SELECT opted_out FROM broadcast_users WHERE id=?1),0) AS opted_out FROM broadcasts b JOIN broadcast_auto a ON a.id=b.id WHERE b.id=?2 AND a.lease_until=?3").bind(row.id,id,lease).first();
     if(!gate||gate.state!=='running')return;
     if(!gate.opted_out){
       const result=await tg(env,'copyMessage',{chat_id:row.id,from_chat_id:chat,message_id:job.mid,reply_markup:{inline_keyboard:[[{text:'🎮 Играть',web_app:{url:GAME_URL}}],[{text:'Не получать рассылки',callback_data:'bc:unsubscribe'}]]}},AbortSignal.timeout(10000));
       if(result.error_code===429){more=true;delay=Math.max(60000,(Number(result.parameters?.retry_after)||1)*1000+1000);break}
       if(result.error_code>=500){more=true;delay=120000;break}
       if(result.ok)sent++;else failed++;
     }
     cursor=row.id;
     await env.DB.prepare('UPDATE broadcasts SET cursor=?,sent=?,failed=? WHERE id=?').bind(cursor,sent,failed,id).run();
   }
   if(!more){
     const done=await env.DB.prepare("UPDATE broadcasts SET state='done' WHERE id=? AND state='running' RETURNING sent,failed").bind(id).first();
     if(done)await tg(env,'sendMessage',{chat_id:chat,text:'✅ Рассылка завершена.\nОтправлено: '+done.sent+' · Ошибок: '+done.failed});
   }else{
     await env.DB.prepare("UPDATE broadcasts SET state='ready' WHERE id=? AND state='running'").bind(id).run();
   }
 }catch(e){
   problem=true;delay=120000;
   await env.DB.prepare("UPDATE broadcasts SET state='ready' WHERE id=? AND state='running'").bind(id).run();
   console.log('broadcast retry',e.name);
 }finally{
   await env.DB.prepare('UPDATE broadcast_auto SET next_at=?,lease_until=0 WHERE id=? AND lease_until=?').bind(Date.now()+delay,id,lease).run();
 }
}

async function onUpdate(env, u) {
  if (u.pre_checkout_query) {
    const q = u.pre_checkout_query, pk = String(q.invoice_payload || '').split('|')[0];
    let ok = Object.hasOwn(PACKS,pk) && q.currency === 'XTR' && q.total_amount === PACKS[pk].st;
    if(isBundle(pk))ok=ok&&bundlesEnabled(env)&&String(q.from.id)===String(q.invoice_payload).split('|')[1];
    if(ok)try{await dbInit(env);await env.DB.prepare('SELECT charge FROM pays LIMIT 1').first()}catch{return tg(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok:false,error_message:'Оплата временно недоступна. Попробуй позже.'})}
    return tg(env, 'answerPreCheckoutQuery', ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: 'Этот товар больше недоступен, обнови игру' });
  }
  if (u.message && u.message.successful_payment) {
    const m = u.message, sp = m.successful_payment, [pk, uid] = String(sp.invoice_payload || '').split('|');
    if(!env.DB)throw Error('Missing DB'); {
      await dbInit(env);
      const inserted=await env.DB.prepare('INSERT OR IGNORE INTO pays (charge, uid, pack, stars, ts, claimed) VALUES (?1,?2,?3,?4,?5,0)').bind(sp.telegram_payment_charge_id, Number(uid) || m.from.id, pk, sp.total_amount, Date.now()).run();
      if(inserted.meta?.changes===0)return;
    }
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: `Спасибо за поддержку! ⭐ «${PACKS[pk] ? PACKS[pk].t : pk}» уже в игре — открой её 👇`, reply_markup: kb() });
    if (env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, parse_mode: 'HTML', text: `⭐ <b>Донат ${sp.total_amount} звёзд</b>\nОт: ${who(m.from)}\nПакет: ${esc(PACKS[pk] ? PACKS[pk].t : pk)}` });
    return;
  }
  if (u.callback_query) {
    const q = u.callback_query, chat = q.message.chat.id;
    await tg(env, 'answerCallbackQuery', { callback_query_id: q.id });
    if(q.data==='bc:unsubscribe' && q.message.chat.type==='private'){
      await broadcastInit(env);
      await env.DB.prepare('INSERT INTO broadcast_users(id,opted_out) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET opted_out=1').bind(q.from.id).run();
      return tg(env,'sendMessage',{chat_id:chat,text:'Рассылки отключены. /subscribe — включить снова.'});
    }
    if(q.data.startsWith('bc:'))return broadcastStep(env,q);
    if(q.data==='admin:stats'){
      if(!env.ADMIN_ID||String(q.from.id)!==String(env.ADMIN_ID)||q.message.chat.type!=='private')return;
      const commands='\n\n<b>⚙️ Команды администратора</b>\n/stats — статистика\n/admin — админ-меню\n/broadcast текст — авторассылка (или ответ на медиа)\n/givecase ID gold|dia|okup количество — выдать кейс\n/myid — свой ID\n\nОтвет на репорт — через «Ответить».';
      return tg(env,'editMessageText',{chat_id:chat,message_id:q.message.message_id,text:await cached('admin',30000,()=>statsText(env)).catch(()=> 'Статистика временно недоступна.')+commands,parse_mode:'HTML',reply_markup:{inline_keyboard:[[{text:'🔄 Обновить статистику',callback_data:'admin:stats'}]]}});
    }
    if (q.data === 'bug') await askBug(env, chat);
    if (q.data === 'help') await tg(env, 'sendMessage', { chat_id: chat, text: HELP, parse_mode: 'HTML', reply_markup: kb() });
    return;
  }
  const m = u.message; if (!m || m.chat.type !== 'private') return;
  const chat = m.chat.id, t = (m.text || m.caption || '').trim();
  if(/^\/(start|subscribe)(?:@\w+)?(?:\s|$)/.test(t)){
    try{
      await broadcastInit(env);
      await env.DB.prepare('INSERT OR IGNORE INTO broadcast_users(id,opted_out) VALUES (?,0)').bind(m.from.id).run();
      if(t.startsWith('/subscribe')){
        await env.DB.prepare('UPDATE broadcast_users SET opted_out=0 WHERE id=?').bind(m.from.id).run();
        return tg(env,'sendMessage',{chat_id:chat,text:'Рассылки включены.'});
      }
    }catch{}
  }
  if(/^\/broadcast(?:@\w+)?(?:\s|$)/.test(t)){
    if(!broadcastAdmin(env,m))return;
    await broadcastInit(env);await dbInit(env);
    const body=t.replace(/^\/broadcast(?:@\w+)?/,'').trim();
    let mid=m.reply_to_message?.message_id;
    if(body){
      const preview=await tg(env,'sendMessage',{chat_id:chat,text:body});
      if(!preview.ok)return;
      mid=preview.result.message_id;
    }
    if(!mid)return tg(env,'sendMessage',{chat_id:chat,text:'Напиши /broadcast текст или ответь командой /broadcast на сообщение с фото или видео.'});
    const id=m.message_id;
    await env.DB.prepare('INSERT OR IGNORE INTO broadcasts(id,mid) VALUES (?,?)').bind(id,mid).run();
    const count=await env.DB.prepare('SELECT COUNT(*) AS c FROM (SELECT id FROM seen UNION SELECT id FROM broadcast_users WHERE opted_out=0) WHERE id NOT IN (SELECT id FROM broadcast_users WHERE opted_out=1)').first();
    return tg(env,'sendMessage',{chat_id:chat,text:'Подтверди рассылку. Получателей в базе: '+count.c+' (доставка не гарантирована).',reply_markup:broadcastButtons(id,'Отправить')});
  }
  if (t.startsWith('/start')) {
    if (t.includes('bug')) return askBug(env, chat);
    return sendWelcome(env, chat);
  }
  if (t.startsWith('/bug')) {
    const rest = t.replace(/^\/bug(@\w+)?/, '').trim();
    if (!rest) return askBug(env, chat);
    await toAdmin(env, '🐞 <b>Баг-репорт</b>', m.from, m);
    return tg(env, 'sendMessage', { chat_id: chat, text: 'Спасибо! Передал разработчику 🙌', reply_markup: kb() });
  }
  if (t.startsWith('/help')) return tg(env, 'sendMessage', { chat_id: chat, text: HELP, parse_mode: 'HTML', reply_markup: kb() });
  if (t.startsWith('/myid')) return tg(env, 'sendMessage', { chat_id: chat, text: `Твой ID: ${m.from.id}` });
  if (/^\/givecase(?:@\w+)?(?:\s|$)/.test(t)) {
    if (!env.ADMIN_ID || String(m.from.id) !== String(env.ADMIN_ID)) return tg(env,'sendMessage',{chat_id:chat,text:'Нет доступа.'});
    const args=t.split(/\s+/), id=Number(args[1]), qty=Number(args[3]||1);
    const types={gold:'c_gold',dia:'c_dia',okup:'c_okup'};
    const pack=Object.hasOwn(types,args[2])?types[args[2]]:null;
    if (!/^\d+$/.test(args[1]||'') || !Number.isSafeInteger(id)||id<=0||!pack||!Number.isInteger(qty)||qty<1||qty>20||args.length>4) return tg(env,'sendMessage',{chat_id:chat,text:'Формат: /givecase ID gold|dia|okup количество (1–20)'});
    try {
      await dbInit(env);
      const stmts=Array.from({length:qty},(_,i)=>env.DB.prepare('INSERT OR IGNORE INTO pays (charge,uid,pack,stars,ts,claimed) VALUES (?1,?2,?3,0,?4,0)').bind('admin:'+chat+':'+m.message_id+':'+i,id,pack,Date.now()));
      const result=await env.DB.batch(stmts);
      const added=result.reduce((n,x)=>n+(x.meta?.changes||0),0);
      return tg(env,'sendMessage',{chat_id:chat,text:'Поставлено в очередь: '+added+' / '+qty+' · '+pack+' · ID '+id+'. Игроку нужно открыть игру.'});
    } catch(e) {return tg(env,'sendMessage',{chat_id:chat,text:'Ошибка базы. Начисление не подтверждено.'});}
  }
  if (/^\/(stats|admin)(?:@\w+)?(?:\s|$)/.test(t)) {
    if (String(m.from.id) !== String(env.ADMIN_ID)) return tg(env, 'sendMessage', { chat_id: chat, text: 'Эта команда только для разработчика 🙂', reply_markup: kb() });
    const commands='\n\n<b>⚙️ Команды администратора</b>\n/stats — статистика\n/admin — админ-меню\n/broadcast текст — авторассылка (или ответ на медиа)\n/givecase ID gold|dia|okup количество — выдать кейс\n/myid — свой ID\n\nОтвет на репорт — через «Ответить».';
    return tg(env,'sendMessage',{chat_id:chat,text:await cached('admin',30000,()=>statsText(env)).catch(()=> 'Статистика временно недоступна. Проверь лимит D1.')+commands,parse_mode:'HTML',reply_markup:{inline_keyboard:[[{text:'🔄 Обновить статистику',callback_data:'admin:stats'}]]}});
  }
  if (t.startsWith('/')) return tg(env, 'sendMessage', { chat_id: chat, text: 'Не знаю такую команду 🤔\n\n/start — меню и играть\n/bug — сообщить о баге\n/help — как играть', reply_markup: kb() });
  if (String(m.from.id) === String(env.ADMIN_ID) && !(m.reply_to_message?.text || '').startsWith('🐞 Опиши баг')) {
    const reply = m.reply_to_message;
    if (!reply) return;
    const origin = reply.forward_origin;
    const header = (reply.text || '').match(/^(?:🐞 Баг-репорт|🐞 Баг из игры|💬 Сообщение боту)\nОт: [^\n]*\(id (\d+)\)(?:\n|$)/);
    let id = origin && origin.type === 'user' ? origin.sender_user.id : header && reply.from?.is_bot ? Number(header[1]) : 0;
    if (!id && env.DB) {
      try {
        const row = await env.DB.prepare('SELECT uid FROM report_replies WHERE mid=?').bind(reply.message_id).first();
        if (row) id = Number(row.uid);
      } catch {}
    }
    if (!Number.isSafeInteger(id) || id <= 0) return tg(env,'sendMessage',{chat_id:chat,text:'Ответь на заголовок репорта с ID игрока.'});
    const result = await tg(env,'copyMessage',{chat_id:id,from_chat_id:chat,message_id:m.message_id});
    return tg(env,'sendMessage',{chat_id:chat,text:result.ok?'✅ Ответ отправлен игроку.':'❌ Не удалось отправить ответ. Возможно, игрок заблокировал бота.'});
  }
  const isBug = m.reply_to_message && (m.reply_to_message.text || '').startsWith('🐞 Опиши баг');
  await toAdmin(env, isBug ? '🐞 <b>Баг-репорт</b>' : '💬 <b>Сообщение боту</b>', m.from, m);
  return tg(env, 'sendMessage', { chat_id: chat, text: isBug ? 'Спасибо! Баг передал разработчику, скоро починим 🛠' : 'Спасибо, передал разработчику 👌 А играть — тут 👇', reply_markup: kb() });
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' };

let dbReady = false;
async function dbInit(env) {
  if (dbReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY, name TEXT, profit INTEGER, sold INTEGER, lvl INTEGER, money INTEGER, ts INTEGER)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS seen (id INTEGER PRIMARY KEY, name TEXT, first INTEGER, ts INTEGER)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS pays (charge TEXT PRIMARY KEY, uid INTEGER, pack TEXT, stars INTEGER, ts INTEGER, claimed INTEGER)').run();
  for(const sql of [
    'CREATE INDEX IF NOT EXISTS seen_ts ON seen(ts)',
    'CREATE INDEX IF NOT EXISTS seen_first ON seen(first)',
    'CREATE INDEX IF NOT EXISTS scores_profit ON scores(profit DESC)',
    'CREATE INDEX IF NOT EXISTS pays_pending ON pays(uid,claimed)'
  ]) await env.DB.prepare(sql).run();
  dbReady = true;
}
const ONLINE_MS = 11 * 60 * 1000, DAY_MS = 24 * 3600 * 1000;
async function cnt(env, sql, ...a) { const r = await env.DB.prepare(sql).bind(...a).first(); return r ? r.c : 0; }
const answers=new Map();
async function cached(key,ms,read){
 const hit=answers.get(key);
 if(hit && hit.until>Date.now())return hit.value;
 const value=await read();
 answers.set(key,{value,until:Date.now()+ms});
 return value;
}
function onlineCount(env){
 return cached('online',45000,()=>cnt(env,'SELECT COUNT(*) AS c FROM seen WHERE ts > ?1',Date.now()-ONLINE_MS));
}
function counts(env){return cached('stats',60000,async()=>{
  const now = Date.now();
  return {
    online: await onlineCount(env),
    day: await cnt(env, 'SELECT COUNT(*) AS c FROM seen WHERE ts > ?1', now - DAY_MS),
    fresh: await cnt(env, 'SELECT COUNT(*) AS c FROM seen WHERE first > ?1', now - DAY_MS),
    total: await cnt(env, 'SELECT COUNT(*) AS c FROM seen WHERE id > ?1', 0),
  };
})}
async function statsText(env) {
  if (!env.DB) return 'База не подключена';
  await dbInit(env);
  const c = await counts(env);
  const don = await env.DB.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(stars),0) AS s FROM pays WHERE stars > 0').first();
  return `📊 <b>Статистика</b>\n\n🟢 Онлайн за 11 мин: <b>${c.online}</b>\n📅 За 24 часа: <b>${c.day}</b>\n🆕 Новых за 24 часа: <b>${c.fresh}</b>\n👥 Всего игроков: <b>${c.total}</b>\n⭐ Донатов: <b>${don ? don.c : 0}</b> на <b>${don ? don.s : 0}</b> звёзд`;
}
const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { ...CORS, 'content-type': 'application/json' } });
const nm = u => ((u.first_name || 'Игрок') + (u.last_name ? ' ' + u.last_name[0] + '.' : '')).slice(0, 24);

export default {
  async scheduled(controller,env,ctx){if(controller.cron==='* * * * *')await broadcastTick(env)},
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const secret = (await sha256hex('wh:' + env.BOT_TOKEN)).slice(0, 48);
    if (url.pathname === '/news-reward' && req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const data = body?.initData;
      const user = typeof data === 'string' && await checkInit(env, data);
      const age = Date.now()/1000 - Number(new URLSearchParams(data || '').get('auth_date'));
      if (!Number.isSafeInteger(user?.id) || user.id <= 0 || !Number.isFinite(age) || age < -60 || age > 86400)
        return J({ok:false,error:'auth'},401);
      const key = body.requestId;
      if (typeof key !== 'string' || !/^[0-9a-f]{32}$/.test(key)) return J({ok:false,error:'request'},400);
      if (!env.DB) return J({ok:false,error:'db'},503);
      try {
        const db=env.DB;
        await db.prepare('CREATE TABLE IF NOT EXISTS news_rewards (uid INTEGER PRIMARY KEY, receipt TEXT NOT NULL, ts INTEGER NOT NULL)').run();
        const read = () => db.prepare('SELECT receipt FROM news_rewards WHERE uid=?1').bind(user.id).first();
        const answer = row => J({ok:true,status:row.receipt===key?'credited':'already',amount:row.receipt===key?3000:0});
        const prev=await read();
        if(prev) return answer(prev);
        const result=await tg(env,'getChatMember',{chat_id:'@perekup_tech_news',user_id:user.id});
        if(!result.ok || result.result?.user?.id!==user.id) return J({ok:false,error:'telegram'},503);
        const m=result.result;
        if(!['member','administrator','creator'].includes(m.status) && !(m.status==='restricted' && m.is_member===true))
          return J({ok:true,status:'missing'});
        await db.prepare('INSERT OR IGNORE INTO news_rewards (uid,receipt,ts) VALUES (?1,?2,?3)').bind(user.id,key,Date.now()).run();
        return answer(await read());
      } catch {return J({ok:false,error:'unavailable'},503)}
    }
    // Telegram webhook
    if (url.pathname === '/tg' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== secret) return new Response('no', { status: 403 });
      const update=await req.json();
      try{await onUpdate(env,update)}catch(e){
        if(update.message?.successful_payment)return new Response('Retry',{status:503});
        console.log('update failed',e.name);
      }
      return new Response('ok');
    }
    // баг-репорт прямо из игры
    if (url.pathname === '/bug' && req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const user = await checkInit(env, b.initData || '');
      if (!user) return new Response(JSON.stringify({ ok: false, error: 'auth' }), { status: 401, headers: { ...CORS, 'content-type': 'application/json' } });
      const text = String(b.text || '').slice(0, 1500), info = String(b.info || '').slice(0, 800);
      if (env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, parse_mode: 'HTML', text: `🐞 <b>Баг из игры</b>\nОт: ${who(user)}\n\n${esc(text)}\n\n<i>${esc(info)}</i>` });
      return new Response(JSON.stringify({ ok: true }), { headers: { ...CORS, 'content-type': 'application/json' } });
    }
    // однократная настройка: вебхук + команды
    if (url.pathname === '/score' && req.method === 'POST') return J({ok:true,disabled:true});
    if (url.pathname === '/ping' && req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const user = await checkInit(env, b.initData || ''); if (!user || !user.id) return J({ ok: false, error: 'auth' }, 401);
      if (!env.DB) return J({ ok: false, error: 'db' }, 500);
      await dbInit(env);
      const now = Date.now();
      const beat=await env.DB.prepare('INSERT INTO seen (id,name,first,ts) VALUES (?1,?2,?3,?3) ON CONFLICT(id) DO UPDATE SET name=excluded.name, ts=excluded.ts WHERE seen.ts <= excluded.ts-480000').bind(user.id, nm(user), now).run();
      return J({ok:true,recorded:beat.meta?.changes!==0});
    }

    if (url.pathname === '/bundle-catalog' && req.method === 'GET') {
      return J({ok:bundlesEnabled(env),version:2,prices:Object.fromEntries(BUNDLE_IDS.map(id=>[id,PACKS[id].st]))});
    }
    if (url.pathname === '/bundle-claim' && req.method === 'POST') {
      const b=await req.json().catch(()=>({})),user=await checkInit(env,b.initData||'');
      if(!user||!user.id)return J({ok:false,error:'auth'},401);
      if(!env.DB)return J({ok:false,error:'db'},503);
      await dbInit(env);
      const rows=(await env.DB.prepare("SELECT charge,pack FROM pays WHERE uid=?1 AND claimed=0 AND substr(pack,1,7)='bundle_' ORDER BY ts LIMIT 25").bind(user.id).all()).results||[];
      return J({ok:true,items:rows.filter(row=>isBundle(row.pack))});
    }
    if (url.pathname === '/bundle-ack' && req.method === 'POST') {
      const b=await req.json().catch(()=>({})),user=await checkInit(env,b.initData||'');
      if(!user||!user.id)return J({ok:false,error:'auth'},401);
      if(!env.DB)return J({ok:false,error:'db'},503);
      if(!Array.isArray(b.charges)||b.charges.length>25||b.charges.some(c=>typeof c!=='string'||!c.length||c.length>256))return J({ok:false,error:'charges'},400);
      await dbInit(env);
      for(const charge of new Set(b.charges))await env.DB.prepare("UPDATE pays SET claimed=1 WHERE uid=?1 AND charge=?2 AND substr(pack,1,7)='bundle_'").bind(user.id,charge).run();
      return J({ok:true});
    }

    // донат: счёт на оплату звёздами
    if (url.pathname === '/invoice' && req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const user = await checkInit(env, b.initData || ''); if (!user || !user.id) return J({ ok: false, error: 'auth' }, 401);
      const p = Object.hasOwn(PACKS,b.pack)?PACKS[b.pack]:null; if (!p || (isBundle(b.pack)&&!bundlesEnabled(env))) return J({ ok: false, error: 'pack' }, 400);
      if(isBundle(b.pack)&&b.expectedPrice!==p.st)return J({ok:false,error:'price_changed',price:p.st},409);
      const r = await tg(env, 'createInvoiceLink', { title: 'Перекуп: Техника', description: p.t, payload: `${b.pack}|${user.id}|${Date.now()}`, currency: 'XTR', prices: [{ label: p.t, amount: p.st }] });
      return r.ok ? J({ ok: true, link: r.result }) : J({ ok: false, error: r.description || 'tg' }, 500);
    }
    // донат: забрать оплаченное
    if (url.pathname === '/claim' && req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const user = await checkInit(env, b.initData || ''); if (!user || !user.id) return J({ ok: false, error: 'auth' }, 401);
      if (!env.DB) return J({ ok: false, error: 'db' }, 500);
      await dbInit(env);
      const rows=(await env.DB.prepare("UPDATE pays SET claimed=1 WHERE uid=?1 AND claimed=0 AND substr(pack,1,7)!='bundle_' RETURNING charge,pack").bind(user.id).all()).results||[];

      return J({ ok: true, items: rows });
    }
    if (url.pathname === '/top' && req.method === 'POST') return J({ok:true,disabled:true,me:null,total:0,top:[]});
    if (url.pathname === '/setup') {
      const wh = await tg(env, 'setWebhook', { url: `${url.origin}/tg`, secret_token: secret, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'], drop_pending_updates: true });
      const cmd = await tg(env, 'setMyCommands', { commands: [
        { command: 'start', description: '🎮 Играть и меню' },
        { command: 'bug', description: '🐞 Сообщить о баге' },
        { command: 'help', description: '❓ Как играть' },
      ] });
      return new Response(JSON.stringify({ webhook: wh, commands: cmd, admin: !!env.ADMIN_ID }, null, 2), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('Перекуп: Техника bot ✔');
  },
};
