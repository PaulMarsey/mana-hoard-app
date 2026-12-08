{
/* ================= SHOP SETTINGS — edit these ================= */
const CONFIG={
  shopEmail:'hello@manahoard.co.uk',      // where basket orders and enquiries go
  stockFile:'data/stock.json',            // the published stock the shop reads
  checkoutUrl:'',                         // your checkout worker's address (see README: Card payments). Empty = email orders only
  demoBanner:null,                        // null = automatic message, '' = hide, or your own text
  cardImages:true,                        // show Scryfall card images (false = drawn card frames only)
  // postage shown to shoppers: keep in step with SHIPPING / FREE_SHIP_OVER in checkout-worker/wrangler.toml
  freePostageOver:3000,                   // pence: free postage on baskets of £30+ (0 = off)
  postage:[{name:'Royal Mail Letter',price:110,days:'2–4 working days, untracked, up to 3 single cards',maxCards:3},{name:'Royal Mail 2nd Class',price:195,days:'2–4 working days'},{name:'Royal Mail Tracked 48',price:395,days:'2–3 working days, tracked'},{name:'Royal Mail Tracked 24',price:450,days:'usually next working day, tracked'}],
  minOrder:200,                           // pence: smallest basket you'll post (0 = off). Keep in step with MIN_ORDER in wrangler.toml
  splash:true,                            // little opening animation when the site or app starts
  dispatchPromise:'Order by 2pm Mon–Fri, posted the same day',
  packingPromise:['Every single comes sleeved and in a Toploader','Condition checked by hand','Posted from the UK by Royal Mail','Same-day dispatch before 2pm'],
  // reviews: add your links when you have them (shown as buttons; nothing is invented)
  reviews:{trustpilotUrl:'',googleReviewsUrl:''},
  // who you are: shown on the Policies page (UK online sellers must show a name and postal address)
  business:{name:'ManaHoard',owner:'',address:'',vatNumber:''}
};
/* ============================================================== */
const IN_APP=/ManaHoardApp\//.test(navigator.userAgent)&&!!window.ManaHoardApp; // running inside the Android app
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gbp=p=>'£'+(Math.max(0,p||0)/100).toFixed(2);
const isFoil=f=>/^(foil|etched)/i.test(f||'');
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
// big things (the manager's working copy of thousands of cards) live in IndexedDB: localStorage only holds ~5 MB
const idb=(()=>{let p=null;const db=()=>p||(p=new Promise((ok,no)=>{const r=indexedDB.open('manahoard',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=(mode,fn)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)}));
  return {get:k=>tx('readonly',s=>s.get(k)).catch(()=>undefined),set:(k,v)=>tx('readwrite',s=>s.put(v,k))}})();
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

const CONDS={MT:'Mint',NM:'Near Mint',EX:'Excellent',GD:'Good',LP:'Light Played',PL:'Played',PO:'Poor'};
const CONDDESC={MT:'Flawless, straight from the pack.',NM:'Practically perfect. At most the faintest surface marks.',EX:'Very light wear, such as a touch of edge whitening.',GD:'Light wear on edges or surface. Looks lovely in a sleeve.',LP:'Clearly played: scuffs or whitening, but no bends.',PL:'Heavy wear from play. Still fine for a sleeved deck.',PO:'Badly worn or damaged: bends, creases or stains.'};
const LANGS={en:'English',de:'German',fr:'French',it:'Italian',es:'Spanish',pt:'Portuguese',ja:'Japanese',ko:'Korean',ru:'Russian',zhs:'Chinese (S)',zht:'Chinese (T)'};
const condTone=c=>({MT:'g',NM:'g',EX:'l',GD:'a',LP:'a',PL:'o',PO:'r'}[c]||'a');
const CATS=['Singles','Commander','Sealed','Accessories'];
const DEFAULTS={markup:30,foil:1.5,min:10,floor:{common:10,uncommon:20,rare:50,mythic:150,special:100},cond:{MT:1,NM:1,EX:.9,GD:.8,LP:.7,PL:.55,PO:.35},pt:{rate:0.85,priceMode:'keep',zeroMissing:true,newLive:true,last:null},
 collections:[
  {id:'budget-commander',name:'Budget Commander',hue:42,cats:['Commander'],max:300},
  {id:'staples-2',name:'Staples under £2',hue:140,cats:['Singles','Commander'],max:200},
  {id:'foil-treasures',name:'Foil treasures',hue:300,finish:'Foil'},
  {id:'mythic-vault',name:'Mythic vault',hue:18,rarity:'mythic'},
  {id:'marvel',name:'Marvel Super Heroes',hue:200,set:'MSH'},
  {id:'sealed',name:'Sealed treasures',hue:265,cats:['Sealed']},
  {id:'deal-of-the-week',name:'Deal of the week',hue:350,ids:['msh-4']},
  {id:'hoard-sale',name:'Hoard sale',hue:5,sale:true}]};
const DEMO=[{"id":"d1","name":"Captain America, Super-Soldier","set":"MSH","setName":"Marvel Super Heroes","num":"387","finish":"Foil","rarity":"mythic","cond":"NM","lang":"en","qty":1,"price":4675,"cost":3900,"cat":"Singles","live":true,"added":8},
 {"id":"d2","name":"The Mind Stone","set":"MSH","setName":"Marvel Super Heroes","num":"21","finish":"Non-foil","rarity":"mythic","cond":"NM","lang":"en","qty":2,"price":3995,"cost":3100,"cat":"Commander","live":true,"added":7},
 {"id":"d3","name":"Mjölnir, Hammer of Thor","set":"MSH","setName":"Marvel Super Heroes","num":"146","finish":"Non-foil","rarity":"mythic","cond":"NM","lang":"en","qty":3,"price":1595,"cost":1250,"cat":"Commander","live":true,"added":6},
 {"id":"d4","name":"Thor, God of Thunder","set":"MSH","setName":"Marvel Super Heroes","num":"156","finish":"Non-foil","rarity":"mythic","cond":"NM","lang":"en","qty":2,"price":875,"cost":700,"cat":"Singles","live":true,"added":5},
 {"id":"d5","name":"Captain America, Super-Soldier","set":"MSH","setName":"Marvel Super Heroes","num":"9","finish":"Non-foil","rarity":"mythic","cond":"NM","lang":"en","qty":3,"price":315,"cost":250,"cat":"Singles","live":true,"added":4},
 {"id":"d6","name":"Gathering Place","set":"MSH","setName":"Marvel Super Heroes","num":"266","finish":"Non-foil","rarity":"rare","cond":"NM","lang":"en","qty":6,"price":145,"cost":110,"cat":"Commander","live":true,"added":3},
 {"id":"d7","name":"Marvel Super Heroes Play Booster Box","set":"MSH","setName":"Marvel Super Heroes","num":"","finish":"Booster box","rarity":"special","cond":"MT","lang":"en","qty":2,"price":13999,"cost":0,"cat":"Sealed","live":true,"added":2},
 {"id":"d8","name":"Dragon Shield Sleeves","set":"ACC","setName":"Accessories","num":"","finish":"Matte","rarity":"special","cond":"MT","lang":"en","qty":12,"price":995,"cost":0,"cat":"Accessories","live":true,"added":1}];
const SAMPLE_CSV=`Name,Set code,Set name,Collector number,Foil,Rarity,Quantity,ManaBox ID,Scryfall ID,Purchase price,Misprint,Altered,Condition,Language,Purchase price currency
"Thor, God of Thunder",MSH,Marvel Super Heroes,156,normal,mythic,1,201,,7.00,false,false,near_mint,en,GBP
"Black Widow, Super Spy",MSH,Marvel Super Heroes,89,foil,mythic,1,202,,2.40,false,false,near_mint,en,GBP
Avengers Assemble!,MSH,Marvel Super Heroes,6,normal,mythic,2,203,,1.10,false,false,excellent,en,GBP
Gathering Place,MSH,Marvel Super Heroes,266,foil,rare,1,204,,2.20,false,false,near_mint,en,GBP
"Ultron, Artificial Malevolence",MSH,Marvel Super Heroes,252,normal,mythic,1,205,,6.60,false,false,light_played,en,GBP
"Quake, Agent of S.H.I.E.L.D.",MSH,Marvel Super Heroes,,normal,,1,206,,0.80,false,false,near_mint,en,GBP
Hero in Training,MSH,Marvel Super Heroes,,normal,,4,207,,0.10,false,false,near_mint,en,GBP
Death to Our Enemies,MSH,Marvel Super Heroes,,normal,,2,208,,0.25,false,false,near_mint,en,GBP`;

let S={items:[],settings:structuredClone(DEFAULTS),dirty:false,loaded:false,canManage:true};
let PUB={items:[],settings:structuredClone(DEFAULTS),updated:null,ok:false};
let basket=store.get('mh-basket',[]);
const SHOP0={sale:false,col:'',q:'',cat:'All',stock:false,sort:'newest',finish:'All',cond:'All',set:'All',lang:'All',rarity:'All',max:0,shown:48};
let shop={...SHOP0};
let mgr={pt:null,tab:'import',preview:null,q:'',filter:'all',shown:100};

const catalogue=()=>{if(!PUB.ok)return {list:DEMO,demo:true};return {list:PUB.items.filter(i=>i.live),demo:false}};
const byId=id=>catalogue().list.find(i=>i.id===id);
const rk=r=>{r=String(r||'').toLowerCase();return r.startsWith('myth')?'mythic':r.startsWith('rare')?'rare':r.startsWith('unc')?'uncommon':r.startsWith('com')?'common':'special'};

const photoUrl=u=>typeof u==='string'&&(/^https:\/\/[^\s"'<>]+$/i.test(u)||/^assets\/products\/[\w\-./ ]+\.(jpe?g|png|webp|avif)$/i.test(u))&&!u.includes('..')?u:'';
const prodArt=l=>window.MHProducts?MHProducts.productArt(l):'';
function art(l,big){
  const ph=photoUrl(l.photo);
  if(ph||l.cat==='Sealed'||l.cat==='Accessories')return `<div class="pframe">${prodArt(l)}${ph?`<img class="pphoto" src="${esc(encodeURI(ph))}" alt="${esc(l.name)}" loading="lazy" decoding="async" onerror="this.remove()">`:''}</div>`;
  const h=hash(l.name+'|'+(l.set||''))%360,sealed=l.cat==='Sealed'||l.cat==='Accessories';
  const glyph=sealed?(l.cat==='Sealed'?'◈':'❖'):['✦','✧','❂','✺','✶','☽'][hash(l.name)%6];
  const foil=isFoil(l.finish||'');
  const frame=`<div class="cart${foil?' foil':''}${sealed?' sealed':''}" style="--h:${h}" aria-hidden="true">
  <div class="tbar"><span>${esc(l.name)}</span></div><div class="ill">${glyph}</div>
  <div class="tline"><span>${esc(l.setName||l.set||'')}</span><i class="gem ${rk(l.rarity)}"></i></div>
  <div class="txt">${esc(CONDS[l.cond]||l.cond||'')} · ${esc(l.finish||'')}${l.num?' · #'+esc(l.num):''}</div></div>`;
  const src=CONFIG.cardImages?(big&&sfImg(l.imgL))||sfImg(l.img):'';
  return src?`<div class="cwrap${foil?' isfoil':''}">${frame}<img class="cimg" src="${esc(src)}" alt="${esc(l.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`:frame}
const sfImg=u=>typeof u==='string'&&/^https:\/\/[a-z0-9.-]+\.scryfall\.io\//i.test(u)?u:'';

function pcard(l){
  const st=l.qty<=0?['out','Sold out']:l.qty<=2?['low',`Only ${l.qty} left`]:['in','In stock'];
  const sealed=l.cat==='Sealed'||l.cat==='Accessories';
  const inB=(basket.find(b=>b.id===l.id)||{}).qty||0,full=inB>=l.qty;
  const qa=l.qty<=0?`<button class="btn sm qadd" disabled aria-label="${esc(l.name)} is sold out">Sold out</button>`:`<button class="btn gold sm qadd" data-qadd="${esc(l.id)}" aria-label="Add ${esc(l.name)} to basket"${full?' disabled':''}>${full?'In basket ✓':'Add to basket'}</button>`;
  return `<div class="pcell"><button class="pcard${l.qty<=0?' soldout':''}${onSale(l)?' onsale':''}" data-open="${esc(l.id)}" aria-label="${esc(l.name)}, ${esc(l.set)}, ${gbp(l.price)}">
  <div class="pimg">${art(l)}</div>
  <div class="pbody"><h3>${esc(l.name)}</h3>
  <div class="badges"><span class="setcode">${esc(l.set||'—')}</span>${sealed?`<span class="badge">${esc(l.cat)}</span>`:`<span class="cond c-${condTone(l.cond)}" title="${esc(CONDS[l.cond]||l.cond)}">${esc(l.cond)}</span><span class="badge">${esc((l.lang||'en').toUpperCase())}</span>`}${isFoil(l.finish)?`<span class="badge foil">${esc(l.finish)}</span>`:''}</div>
  <div class="prow"><span class="pricewrap">${onSale(l)?`<s class="was">${gbp(l.was)}</s>`:''}<span class="price">${gbp(l.price)}</span></span><span class="stock ${st[0]}">${st[1]}</span></div></div>${onSale(l)?`<span class="salebadge">Sale −${Math.round((1-l.price/l.was)*100)}%</span>`:''}</button>${qa}</div>`}
const isDemoItem=i=>/^(msh|demo)-/.test(i.id)||i.id==='msc-deck'||i.id==='acc-sleeves';
const onSale=l=>(+l.was||0)>(+l.price||0)&&l.price>0;

/* ---------- promise, postage, reviews ---------- */
const PROMISE_ICONS=['<path d="M7 3h10v18H7z"/><path d="M9 6h6"/>','<path d="M20 6 9 17l-5-5"/>','<path d="M3 7h13v10H3z"/><path d="M16 10h4l1 3v4h-5"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>','<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'];
function promiseItems(){return (CONFIG.packingPromise||[]).map((t,i)=>`<li><svg viewBox="0 0 24 24" aria-hidden="true">${PROMISE_ICONS[i%PROMISE_ICONS.length]}</svg><span>${esc(t)}</span></li>`).join('')}
function postageBar(sub){
  const f=+CONFIG.freePostageOver||0;if(!f)return '';
  const pct=Math.min(100,Math.round(sub/f*100));
  return `<div class="shipbar${sub>=f?' done':''}"><div class="shiptext">${sub>=f?'<b>You’ve unlocked free 2nd Class postage!</b>':`<b>${gbp(f-sub)}</b> away from free postage`}</div><div class="shiptrack" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div></div>`}
function letterHint(lines,sub){
  const L=(CONFIG.postage||[]).find(p=>p.maxCards>0);if(!L||(CONFIG.freePostageOver&&sub>=CONFIG.freePostageOver))return '';
  const n=lines.reduce((s,{b,l})=>s+((l.cat==='Sealed'||l.cat==='Accessories')?99:b.qty),0);
  return n<=L.maxCards?`Just ${n===1?'one card':n+' cards'}? Letter post is ${gbp(L.price)} (untracked). `:''}
function reviewsBand(){
  const r=CONFIG.reviews||{};if(!r.trustpilotUrl&&!r.googleReviewsUrl)return '';
  return `<section class="band wrap reviews"><div class="box" style="text-align:center;display:grid;gap:10px;justify-items:center"><h2>What adventurers say</h2><p class="muted" style="margin:0">Read honest reviews from people who’ve shopped the hoard, or leave your own.</p><div class="row" style="justify-content:center">${r.trustpilotUrl?`<a class="btn gold" href="${esc(r.trustpilotUrl)}" target="_blank" rel="noopener">Reviews on Trustpilot</a>`:''}${r.googleReviewsUrl?`<a class="btn ghost" href="${esc(r.googleReviewsUrl)}" target="_blank" rel="noopener">Reviews on Google</a>`:''}</div></div></section>`}

/* ---------- deck builder: paste a decklist ---------- */
const BASICS=new Set(['plains','island','swamp','mountain','forest','wastes','snowcoveredplains','snowcoveredisland','snowcoveredswamp','snowcoveredmountain','snowcoveredforest']);
const deckNorm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function parseDeck(text){
  const want=new Map();let skipped=0;
  for(let raw of String(text||'').split(/\r?\n/)){
    let line=raw.trim();if(!line)continue;
    if(/^(\/\/|#)/.test(line)||/^(commander|companion|deck|main(board)?|side(board)?|maybe(board)?|considering|tokens?|lands?|creatures?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|battles?)\b\s*:?\s*(\(\d+\))?$/i.test(line))continue;
    line=line.replace(/^SB:\s*/i,'');
    const m=line.match(/^(\d+)\s*x?\s+(.+)$/i);let qty=1,rest=line;
    if(m){qty=Math.min(99,parseInt(m[1],10)||1);rest=m[2]}
    let set='',num='';const foil=/\*(F|E)\*|\(foil\)|\bfoil\b/i.test(rest);
    rest=rest.replace(/\s*\[[^\]]*\]/g,'').replace(/\s*\^[^^]*\^/g,'').replace(/\s*\*[A-Z]\*\s*/gi,' ').replace(/\s*\(foil\)/i,'');
    const sm=rest.match(/^(.*?)\s+\(([A-Za-z0-9]{2,6})\)\s*([A-Za-z0-9★\-]+)?\s*$/);
    if(sm){rest=sm[1];set=sm[2].toUpperCase();num=sm[3]||''}
    const name=rest.split(' // ')[0].replace(/\s+/g,' ').trim();if(!name){skipped++;continue}
    const k=deckNorm(name);const ex=want.get(k);
    if(ex)ex.qty+=qty;else want.set(k,{name,qty,set,num,foil})}
  return {lines:[...want.values()],skipped}}
const deckState={text:store.get('mh-deck',''),pref:'cheap',basics:true,result:null,page:0};
function matchDeck(){
  const {list}=catalogue(),pool=list.filter(p=>p.qty>0);const used=new Map(basket.map(b=>[b.id,b.qty])),inB=new Map(used);
  const parsed=parseDeck(deckState.text);const rows=[];
  for(const w of parsed.lines){
    const k=deckNorm(w.name);
    if(deckState.basics&&BASICS.has(k)){rows.push({w,picks:[],held:[],got:0,skippedBasic:true});continue}
    let cands=pool.filter(p=>deckNorm(String(p.name).split(' // ')[0])===k||deckNorm(p.name)===k);
    const sc=p=>(w.set&&p.set===w.set?0:1)*1e7+(w.foil&&isFoil(p.finish)?0:w.foil?5e6:0)+(deckState.pref==='foil'?(isFoil(p.finish)?0:1)*1e6:0)+(deckState.pref==='best'?Object.keys(CONDS).indexOf(p.cond)*1e5:0)+p.price;
    cands.sort((a,b)=>sc(a)-sc(b));
    let need=w.qty;const picks=[],held=[];
    // copies already in the basket count towards this line first, so re-matching after "Add to basket" doesn't offer spares
    for(const p of cands){if(need<=0)break;const b=inB.get(p.id)||0;if(b<=0)continue;const c=Math.min(b,need);inB.set(p.id,b-c);held.push({p,take:c});need-=c}
    for(const p of cands){if(need<=0)break;const avail=p.qty-(used.get(p.id)||0);if(avail<=0)continue;const take=Math.min(avail,need);picks.push({p,take});need-=take;used.set(p.id,(used.get(p.id)||0)+take)}
    rows.push({w,picks,held,got:w.qty-need,alts:cands.length})}
  deckState.result={rows,skipped:parsed.skipped}}
function pDeck(){
  if(deckState.result)matchDeck();
  const R=deckState.result;
  const found=R?R.rows.filter(r=>r.got>0):[],missing=R?R.rows.filter(r=>!r.skippedBasic&&r.got<r.w.qty):[];
  const pv=a=>a.reduce((s,x)=>s+x.p.price*x.take,0),total=found.reduce((s,r)=>s+pv(r.picks)+pv(r.held||[]),0),addTotal=found.reduce((s,r)=>s+pv(r.picks),0),cards=found.reduce((s,r)=>s+r.got,0),toAdd=found.reduce((s,r)=>s+r.picks.reduce((a,x)=>a+x.take,0),0),inBasket=cards-toAdd,wanted=R?R.rows.filter(r=>!r.skippedBasic).reduce((s,r)=>s+r.w.qty,0):0,PER=20,pages=Math.max(1,Math.ceil(found.length/PER)),pg=Math.min(deckState.page||0,pages-1),shown=found.slice(pg*PER,pg*PER+PER);
  return `<section class="wrap shophead"><h1>Deck Builder</h1><p class="muted">Paste a decklist from Moxfield, Archidekt, ManaBox or anywhere else. We'll find everything that's in the hoard, add it to your basket in one go, and list what's missing.</p></section>
  <section class="wrap deckgrid">
   <div class="box" style="display:grid;gap:12px;align-content:start">
    <label class="l" for="decktext">Your decklist</label>
    <textarea id="decktext" rows="14" placeholder="1 Sol Ring (CMR) 472&#10;1x Arcane Signet&#10;1 Cultivate&#10;4 Lightning Bolt" spellcheck="false">${esc(deckState.text)}</textarea>
    <div class="colgrid" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><label class="l" for="deckpref">When there's a choice</label><select id="deckpref">${[['cheap','Cheapest copy'],['best','Best condition'],['foil','Prefer foil']].map(([v,t])=>`<option value="${v}"${deckState.pref===v?' selected':''}>${t}</option>`).join('')}</select></div>
     <label class="check" style="align-self:end"><input type="checkbox" id="deckbasics"${deckState.basics?' checked':''}> Skip basic lands</label></div>
    <div class="row"><button class="btn gold" id="deckFind">Find my cards</button><button class="linkbtn" id="deckClear">Clear</button></div>
    <p class="muted small" style="margin:0">Works with “1 Card Name”, “1x Card Name”, set codes like “(CMR) 472”, Archidekt tags and section headings.</p>
   </div>
   <div>${R?`<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:14px"><div class="stat"><b>${cards}/${wanted}</b><span>cards in the hoard</span></div><div class="stat"><b>${gbp(total)}</b><span>for what we have</span></div><div class="stat"><b>${missing.length}</b><span>still to find</span></div></div>
    ${found.length?`<div class="row" id="deckActions" style="margin:0 0 14px">${toAdd?`<button class="btn gold" id="deckAdd">Add ${pages>1?'all ':''}${toAdd} card${toAdd===1?'':'s'} to basket · ${gbp(addTotal)}</button>`:`<button class="btn gold" id="deckView">View basket</button>`}${inBasket?`<span class="muted">${toAdd?'':'All '}${inBasket} card${inBasket===1?'':'s'} from this list ${inBasket===1?'is':'are'} in your basket</span>`:''}</div>
     <div class="tbl"><table class="decktable"><thead><tr><th>Card</th><th>Copy</th><th class="n">Qty</th><th class="n">Price</th></tr></thead><tbody>${shown.map(r=>[...(r.held||[]).map(x=>({...x,inB:true})),...r.picks].map((x,j)=>`<tr><td>${j?'':`<b>${esc(r.w.name)}</b>${r.got<r.w.qty?` <span class="pill low">${r.got} of ${r.w.qty}</span>`:''}`}</td><td><button class="linkbtn" data-open="${esc(x.p.id)}">${esc(x.p.set)}${x.p.num?' #'+esc(x.p.num):''}</button> <span class="cond c-${condTone(x.p.cond)}">${esc(x.p.cond)}</span>${isFoil(x.p.finish)?' <span class="badge foil">Foil</span>':r.w.foil?' <span class="muted small">(non-foil: no foil in stock)</span>':''}</td><td class="n">${x.take}${x.inB?' <span class="pill">in basket</span>':''}</td><td class="n">${gbp(x.p.price*x.take)}</td></tr>`).join('')).join('')}</tbody></table></div>
     ${pages>1?`<div style="margin:14px 0;display:grid;gap:8px;justify-items:center"><span class="muted small">Showing ${pg*PER+1}–${Math.min(found.length,pg*PER+PER)} of ${found.length} · page ${pg+1} of ${pages}</span><div class="row"><button class="btn ghost sm" data-dpage="${pg-1}"${pg?'':' disabled'}>‹ Previous 20</button><button class="btn ghost sm" data-dpage="${pg+1}"${pg<pages-1?'':' disabled'}>Next 20 ›</button></div></div>`:''}`:'<div class="empty"><h3>None of these are in the hoard yet</h3><p>Send us the list and we’ll keep an eye out.</p></div>'}
    ${missing.length?`<details class="box missing"${found.length?'':' open'}><summary><b>Not in the hoard (${missing.length})</b></summary><ul>${missing.map(r=>`<li>${r.w.qty-r.got} × ${esc(r.w.name)}${r.got?` <span class="muted small">(we have ${r.got})</span>`:''}</li>`).join('')}</ul>
     <div class="row"><button class="btn ghost sm" id="deckCopyMissing">Copy missing list</button><a class="btn ghost sm" href="mailto:${esc(CONFIG.shopEmail)}?subject=${encodeURIComponent('Can the Hoard find these?')}&body=${encodeURIComponent('Hello ManaHoard,\n\nCould you look out for these cards for me?\n\n'+missing.map(r=>`${r.w.qty-r.got} ${r.w.name}`).join('\n')+'\n\nThanks!')}">Ask the Hoard to find them</a></div></details>`:''}
    ${R.rows.some(r=>r.skippedBasic)?`<p class="muted small">Basic lands skipped (${R.rows.filter(r=>r.skippedBasic).map(r=>esc(r.w.name)).join(', ')}).</p>`:''}`
   :`<div class="empty"><h3>Your list, matched to the hoard</h3><p>Paste a decklist and press <b>Find my cards</b>.</p></div>`}</div>
  </section>`}

/* ---------- policies ---------- */
function pPolicies(){
  const B=CONFIG.business||{},P=CONFIG.postage||[],free=+CONFIG.freePostageOver||0,em=esc(CONFIG.shopEmail);
  return `<section class="wrap shophead"><h1>Policies</h1><p class="muted">Delivery, returns, payments and privacy, in plain English.</p>${B.address?'':'<p class="note" style="margin-top:12px">Draft policies for the test phase: the shop owner still needs to add a business address and check these details before taking real orders.</p>'}</section>
  <section class="wrap policies">
   <article class="box" id="delivery"><h2>Delivery</h2>
    <ul>${P.map(o=>`<li><b>${esc(o.name)}</b>: ${gbp(o.price)} (${esc(o.days)})</li>`).join('')}${free?`<li><b>Free Royal Mail 2nd Class</b> on orders of ${gbp(free)} or more (Tracked 48 and Tracked 24 still available as upgrades).</li>`:''}${CONFIG.minOrder?`<li>Minimum order ${gbp(CONFIG.minOrder)}.</li>`:''}</ul>
    <p>${CONFIG.dispatchPromise?`${esc(CONFIG.dispatchPromise)}. Orders placed later, at weekends or on bank holidays go out the next working day.`:'We aim to post every order within 1–2 working days.'} You choose your postage at checkout.</p>
    <p>Every single is posted in a penny sleeve and toploader. Letter post goes in a stiffened envelope; everything else goes in a rigid mailer; sealed product is packed so it arrives in the condition it left. We post to UK addresses only for now.</p>
    <p>If your order hasn’t arrived within 10 working days of dispatch, email us at ${em}. We’ll trace it with Royal Mail and send a replacement or a full refund.</p></article>
   <article class="box" id="returns"><h2>Returns and refunds</h2>
    <p><b>Changed your mind?</b> You can cancel within 14 days of receiving your order: just email ${em}. Send the items back within 14 days of telling us, in the condition you received them, and we’ll refund the item price and the standard postage you paid within 14 days of getting them back. Return postage is yours to pay unless we made a mistake. Sealed product should come back unopened; if it has been opened, we may reduce the refund to reflect the drop in value.</p>
    <p><b>Something not right?</b> If a card isn’t the printing, language or condition we described, or arrives damaged, tell us within 30 days. We’ll refund you in full, including postage both ways, or replace it if we can. This doesn’t affect your legal rights.</p>
    <p>Conditions follow the grades in our condition guide (shown on every card). If you think a card was graded wrongly, send a photo and we’ll sort it out.</p></article>
   <article class="box" id="payments"><h2>Payments and prices</h2>
    <p>Prices are in pounds sterling and include everything except postage, which is shown before you pay. ${CONFIG.checkoutUrl?'Payments are handled securely by Stripe: pay by card, Apple Pay or Google Pay. We never see or store your card details.':'Orders are confirmed by email, and we send an invoice with payment details.'}${B.vatNumber?` VAT number: ${esc(B.vatNumber)}.`:''}</p>
    <p>Discount codes are entered on the payment page; one code per order unless stated. If a card sells out between you ordering and us packing, we’ll refund it straight away.</p></article>
   <article class="box" id="privacy"><h2>Privacy</h2>
    <p>${esc(B.name||'ManaHoard')} looks after the details you give us when you order: your name, email, delivery address and what you bought. We use them only to process, post and support your order, and keep order records for six years for tax purposes.</p>
    <p>We share them only with the services that make your order happen: Stripe (payments) and Royal Mail (delivery). We never sell your data or send marketing you haven’t asked for.</p>
    <p>This website sets no advertising or tracking cookies. Your basket and any notes are saved in your own browser so they’re there when you come back. Card images and card data come from Scryfall, and the site is hosted by GitHub Pages.</p>
    <p>You can ask to see, correct or delete the information we hold about you by emailing ${em}. If you’re unhappy with how we’ve handled your data, you can complain to the Information Commissioner’s Office (ico.org.uk).</p></article>
   <article class="box" id="about-us"><h2>Who we are</h2>
    <p><b>${esc(B.name||'ManaHoard')}</b>${B.owner?`, run by ${esc(B.owner)}`:''}${B.address?`<br>${esc(B.address).replace(/\n/g,'<br>')}`:''}<br>Email: ${em}</p>
    <p class="muted small">Magic: The Gathering and its card names and images are property of Wizards of the Coast. ManaHoard is an independent shop, not affiliated with or endorsed by Wizards of the Coast or Scryfall.</p></article>
  </section>`}

/* ---------- pages ---------- */
const NAV=[['shop','The Hoard'],['deck','Deck Builder'],['commander','Commander'],['tales','Tales from the Hoard'],['about','About'],['contact','Contact']];
function renderNav(r){$('#nav').innerHTML=NAV.map(([k,t])=>`<a href="#${k}"${r===k?' aria-current="page"':''}>${t}</a>`).join('');
  document.querySelectorAll('#tabbar a').forEach(a=>{if(a.getAttribute('href')==='#'+r)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}

/* ---------- collections (the jars) ---------- */
const colNorm=c=>({id:'c'+Math.random().toString(36).slice(2,8),name:'New collection',hue:42,cats:[],finish:'All',rarity:'All',set:'All',min:0,max:0,q:'',ids:[],sale:false,...(c||{})});
const colHasRule=c=>c.cats.length||c.finish!=='All'||c.rarity!=='All'||c.set!=='All'||c.min||c.max||c.q||c.sale;
function colMatch(c,p){
  if(c.ids.includes(p.id))return true;if(!colHasRule(c))return false;
  return (!c.cats.length||c.cats.includes(p.cat))&&(c.finish==='All'||(c.finish==='Foil'?isFoil(p.finish):!isFoil(p.finish)))&&(c.rarity==='All'||rk(p.rarity)===c.rarity)&&(c.set==='All'||p.set===c.set)&&(!c.min||p.price>=c.min)&&(!c.max||p.price<=c.max)&&(!c.q||String(p.name).toLowerCase().includes(String(c.q).toLowerCase()))&&(!c.sale||onSale(p))}
const pubCols=()=>((PUB.ok&&Array.isArray(PUB.settings.collections))?PUB.settings.collections:DEFAULTS.collections).map(colNorm);
const JARS=list=>pubCols().map(c=>[c,list.filter(p=>colMatch(c,p)).length]).filter(x=>x[1]>0).slice(0,8);
function pHome(){
  const {list,demo}=catalogue();const fav=[...list].sort((a,b)=>b.price-a.price).slice(0,4);const recent=[...list].sort((a,b)=>(b.added||0)-(a.added||0)).slice(0,6);
  const singles=[...list].filter(isCard).sort((a,b)=>(!!sfImg(b.img)-!!sfImg(a.img))||(b.price-a.price));
  const heroCards=(singles.length>=3?singles:fav.length>=3?fav:DEMO).slice(0,7),heroFront=heroCards.slice(0,3),heroBack=heroCards.slice(3,7);
  const rest=singles.slice(heroCards.length),treasures=rest.length>=4?rest.slice(0,4):singles.length>=4?singles.slice(0,4):fav;
  const scard=(c,cls)=>`<button class="scard ${cls}" data-open="${esc(c.id)}" aria-label="${esc(c.name)}">${art(c)}</button>`;
  const motes=Array.from({length:12},(_,i)=>`<i class="mote" style="--x:${6+i*7.8}%;--y:${18+(i*29)%60}%;--d:${7+(i*37)%6}s;--dl:-${(i*1.3)%8}s"></i>`).join('');
  const jars=JARS(list);
  return `<section class="hero"><div class="wrap hgrid"><div class="htext">
   <h1 class="hlogo"><picture><source srcset="assets/logo.webp" type="image/webp"><img src="assets/logo.png" alt="ManaHoard" width="880" height="817" fetchpriority="high"></picture></h1>
   <p class="tagline">Every card has a <em>legend</em>.</p>
   <p class="lead">Curl up in the hoard. Singles, Commander staples and sealed Magic: The Gathering, gathered and cared for by an independent UK shop run by a player.</p>
   <form class="hsearch" id="hsearch" role="search"><input type="search" id="hq" placeholder="What are you hunting for?" aria-label="Search cards" autocomplete="off"><button class="btn gold" type="submit">Search</button></form>
   <div class="trust"><span>${esc(CONFIG.dispatchPromise||'Packed with care')}</span>${CONFIG.freePostageOver?`<span>Free UK postage over ${gbp(CONFIG.freePostageOver).replace('.00','')}</span>`:''}<span>Priced in pounds</span></div></div>
   <div class="scene">${HoardArt.burrowBack()}<div class="scards">${heroBack.map((c,i)=>scard(c,'back b'+(i+1))).join('')}${heroFront.map((c,i)=>scard(c,'f'+(i+1))).join('')}</div>${HoardArt.burrowFront()}${motes}</div></div></section>
  <section class="promisebar"><ul class="promise wrap">${promiseItems()}</ul></section>
  ${jars.length?`<section class="band wrap"><div class="head"><h2>Browse the shelves</h2><a href="#shop">Everything →</a></div>
   <div class="shelf">${jars.map(([c,n])=>`<button class="jarbtn" data-jar="${esc(c.id)}" aria-label="${esc(c.name)}: ${n} item${n===1?'':'s'}">${HoardArt.jar(c.name,c.hue,.35+((n%7)/12),`${n} in the hoard`)}</button>`).join('')}</div></section>`:''}
  <section class="surface"><div class="band wrap"><div class="head"><h2>Treasures of the hoard</h2><a href="#shop">See all →</a></div>
   ${demo?'<p class="muted small" style="margin-top:-10px">Sample stock, shown until real listings go live.</p>':''}
   ${treasures.length?`<div class="grid rail">${treasures.map(pcard).join('')}</div>`:'<div class="empty"><h3>The Hoard is being stocked.</h3><p>New cards are on their way — check back soon.</p></div>'}</div></section>
  <section class="band wrap"><div class="head"><h2>Fresh from the burrow</h2><a href="#shop">Browse more →</a></div>
   <div class="grid rail">${recent.map(pcard).join('')}</div></section>
  <section class="surface"><div class="band wrap lore"><div><h2>Made by players. Here for the community.</h2><p class="muted">ManaHoard is an independent UK card shop where fantasy, strategy and collecting meet. We specialise in Magic: The Gathering, with a soft spot for Commander, and every card is checked and packed by hand before it leaves the burrow.</p><a class="btn ghost" href="#about">Our story</a></div>
   <div class="tri"><div class="box"><h3>Commander</h3><p>Lovingly curated staples</p></div><div class="box"><h3>Community</h3><p>Real-player support</p></div><div class="box"><h3>Care</h3><p>Every order packed by hand</p></div></div></div></section>
  ${reviewsBand()}`}

function shopFiltered(list){
  const q=shop.q.trim().toLowerCase();
  const col=shop.col&&pubCols().find(c=>c.id===shop.col);
  const out=list.filter(p=>(!col||colMatch(col,p))&&(shop.cat==='All'||p.cat===shop.cat)&&(shop.lang==='All'||(p.lang||'en')===shop.lang)&&(shop.rarity==='All'||rk(p.rarity)===shop.rarity)&&(!shop.max||p.price<=shop.max)&&(!shop.sale||onSale(p))&&(!shop.stock||p.qty>0)&&(shop.finish==='All'||(shop.finish==='Foil'?isFoil(p.finish):!isFoil(p.finish)))&&(shop.cond==='All'||p.cond===shop.cond)&&(shop.set==='All'||p.set===shop.set)&&(!q||`${p.name} ${p.set} ${p.setName} ${p.rarity} ${p.finish}`.toLowerCase().includes(q)));
  const f={'price-low':(a,b)=>a.price-b.price,'price-high':(a,b)=>b.price-a.price,alpha:(a,b)=>a.name.localeCompare(b.name),newest:(a,b)=>(b.added||0)-(a.added||0)}[shop.sort];
  return out.sort(f)}
const activeFilters=()=>(shop.sale?1:0)+(shop.finish!=='All')+(shop.cond!=='All')+(shop.set!=='All')+(shop.lang!=='All')+(shop.rarity!=='All')+(shop.max?1:0)+(shop.stock?1:0);
function pShop(){
  const {list}=catalogue();const sets=[...new Set(list.map(p=>p.set))].sort();const langs=[...new Set(list.map(p=>p.lang||'en'))].sort();
  return `<section class="wrap shophead"><h1>The Hoard</h1><p class="muted">Singles, Commander staples, sealed product and accessories, condition-checked and priced in pounds.</p></section>
  <div class="toolbar"><div class="wrap tb">
   <input id="fq" type="search" placeholder="Search cards, sets or rarity" value="${esc(shop.q)}" aria-label="Search the Hoard" autocomplete="off">
   <button class="btn ghost sm" id="openFilters" aria-controls="filters">Filters<span class="count" id="fcount"${activeFilters()?'':' hidden'}>${activeFilters()}</span></button>
   <select id="fsort" aria-label="Sort by">${[['newest','Newest first'],['price-low','Price: low to high'],['price-high','Price: high to low'],['alpha','A to Z']].map(([k,v])=>`<option value="${k}"${shop.sort===k?' selected':''}>${v}</option>`).join('')}</select></div>
   <div class="wrap catrow" role="group" aria-label="Category">${['All',...CATS].map(c=>`<button class="chip" data-fcat="${c}" aria-pressed="${shop.cat===c}">${c==='All'?'Everything':c}</button>`).join('')}</div></div>
  <div class="wrap shop"><aside class="filters" id="filters" aria-label="Filters">
   <div class="fhead"><h2>Filters</h2><button class="x" id="closeFilters" aria-label="Close filters">×</button></div>
   <div><span class="l">Finish</span><div class="chips">${['All','Foil','Non-foil'].map(c=>`<button class="chip" data-ffin="${c}" aria-pressed="${shop.finish===c}">${c==='All'?'Any':c}</button>`).join('')}</div></div>
   <div><label class="l" for="fcol">Collection</label><select id="fcol"><option value="">All collections</option>${pubCols().map(c=>`<option value="${esc(c.id)}"${shop.col===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
   <div><label class="l" for="fmax">Price</label><select id="fmax">${[[0,'Any price'],[100,'Up to £1'],[500,'Up to £5'],[1000,'Up to £10'],[2500,'Up to £25'],[5000,'Up to £50']].map(([v,t])=>`<option value="${v}"${shop.max===v?' selected':''}>${t}</option>`).join('')}</select></div>
   <div><span class="l">Rarity</span><div class="chips">${[['All','Any'],['common','Common'],['uncommon','Uncommon'],['rare','Rare'],['mythic','Mythic']].map(([v,t])=>`<button class="chip" data-frar="${v}" aria-pressed="${shop.rarity===v}">${t}</button>`).join('')}</div></div>
   <div><label class="l" for="fcond">Condition</label><select id="fcond"><option value="All">Any condition</option>${Object.entries(CONDS).map(([k,v])=>`<option value="${k}"${shop.cond===k?' selected':''}>${v}</option>`).join('')}</select></div>
   <div><label class="l" for="fset">Set</label><select id="fset"><option value="All">All sets</option>${sets.map(s=>`<option${shop.set===s?' selected':''}>${esc(s)}</option>`).join('')}</select></div>
   <div><label class="l" for="flang">Language</label><select id="flang"><option value="All">Any language</option>${langs.map(v=>`<option value="${esc(v)}"${shop.lang===v?' selected':''}>${esc(LANGS[v]||v.toUpperCase())}</option>`).join('')}</select></div>
   <label class="check"><input type="checkbox" id="fstock"${shop.stock?' checked':''}> In stock only</label>
   <label class="check"><input type="checkbox" id="fsale"${shop.sale?' checked':''}> On sale</label>
   <button class="linkbtn" id="freset2" style="justify-self:start">Clear all filters</button>
   <button class="btn gold sheetonly" id="applyFilters">Show results</button>
  </aside><div id="results"></div></div>`}
function renderResults(){
  const el=$('#results');if(!el)return;const {list,demo}=catalogue();const r=shopFiltered(list);
  const n=activeFilters(),fc=$('#fcount');if(fc){fc.textContent=n;fc.hidden=!n}
  const ap=$('#applyFilters');if(ap)ap.textContent=`Show ${r.length} result${r.length===1?'':'s'}`;
  const col=shop.col&&pubCols().find(c=>c.id===shop.col);
  el.innerHTML=`${col?`<div class="colbanner" style="--hue:${+col.hue||42}"><span class="dot"></span><span>Collection: <b>${esc(col.name)}</b></span><button class="linkbtn" id="clearCol" aria-label="Show all cards">Show everything ×</button></div>`:''}<div class="bar"><span class="muted">${r.length} treasure${r.length===1?'':'s'}${demo?' · sample stock':''}</span>${n||shop.q||shop.cat!=='All'||shop.col?'<button class="linkbtn" id="freset">Reset</button>':''}</div>
  ${r.length?`<div class="grid">${r.slice(0,shop.shown).map(pcard).join('')}</div>${r.length>shop.shown?`<p style="text-align:center;margin-top:22px"><button class="btn ghost" id="more">Show more (${r.length-shop.shown} left)</button></p>`:''}`:'<div class="empty"><h3>No matching treasures found.</h3><p>Try a different search or clear the filters to see the whole hoard.</p></div>'}`}
function openFilters(on){const f=$('#filters');if(!f)return;f.classList.toggle('open',on);$('#scrim').classList.toggle('on',on||$('#drawer').classList.contains('open'))}

function pCommander(){
  const {list}=catalogue();const cmd=list.filter(p=>p.cat==='Commander').sort((a,b)=>b.price-a.price);
  return `<section class="band wrap"><h1>Lead with legend.</h1><p class="muted" style="max-width:40em">Ramp, card draw, removal and top-end finishers — the staples that make a Commander table sing.</p></section>
  <section class="wrap"><div class="tri">
   <div class="box"><span>Decks</span><h3>Preconstructed favourites</h3><p>Commander-ready decks and hero picks for players building their next table.</p></div>
   <div class="box"><span>Singles</span><h3>High-impact staples</h3><p>The cards every deck wants, condition-checked and priced fairly.</p></div>
   <div class="box"><span>Collections</span><h3>Future editorials</h3><p>Deck guides and gameplay content as the Hoard grows.</p></div></div></section>
  <section class="band wrap"><div class="head"><h2>Commander staples in the Hoard</h2><a href="#shop" data-cat="Commander">Filter the shop →</a></div>
   ${cmd.length?`<div class="grid">${cmd.slice(0,24).map(pcard).join('')}</div>`:'<div class="empty"><h3>No Commander staples listed yet.</h3><p>They’ll appear here once tagged in the Hoard Manager.</p></div>'}</section>`}
const pTales=()=>`<section class="band wrap"><h1>Stories from the table.</h1><p class="muted">Deck features, let’s plays and collecting deep dives. Nothing published yet — this space is ready for the first tale.</p></section>
  <section class="wrap"><div class="tri"><div class="box"><span>Commander</span><h3>Deck features</h3><p>Budget builds, new strategies and legendary combinations.</p></div><div class="box"><span>Video</span><h3>Let’s play</h3><p>Gameplay, product openings and community moments.</p></div><div class="box"><span>Collecting</span><h3>Coming soon</h3><p>Set deep dives and good finds for collectors.</p></div></div></section>`;
const pAbout=()=>`<section class="band wrap" style="max-width:780px"><h1>Every card has a legend.</h1>
  <p>Welcome to ManaHoard, an independent UK trading card store where fantasy, strategy and collecting come together.</p>
  <p>Born from a love of high fantasy, knights, legendary battles and tabletop gaming, ManaHoard helps players and collectors discover their next treasure.</p>
  <p>We specialise in Magic: The Gathering, with a particular passion for Commander. Whether you're searching for the final card for your deck, discovering a new commander or expanding your collection, we want exploring the Hoard to feel like part of the adventure.</p>
  <p>As we grow, we hope to share more of that adventure through deck features, gameplay videos and conversations with the community.</p>
  <a class="btn" href="#shop">Browse the Hoard</a></section>`;
const pContact=()=>`<section class="band wrap" style="max-width:720px"><h1>Ask the Hoard.</h1><p class="muted">Looking for a specific card, or a question about an order? Email <b>${esc(CONFIG.shopEmail)}</b>, or draft your message here and copy it.</p>
  <form id="cform" style="display:grid;gap:14px;margin-top:18px">
   <div><label class="l" for="ctype">Enquiry type</label><select id="ctype"><option>Orders</option><option>Card wanted</option><option>Products</option><option>General enquiry</option></select></div>
   <div><label class="l" for="cname">Name</label><input id="cname" type="text" autocomplete="name"></div>
   <div><label class="l" for="cmail">Email</label><input id="cmail" type="email" autocomplete="email"></div>
   <div><label class="l" for="cmsg">Message</label><textarea id="cmsg" rows="6"></textarea></div>
   <div class="row"><button class="btn" type="submit">Copy message</button><a class="btn ghost" href="mailto:${esc(CONFIG.shopEmail)}">Open email app</a></div>
   <p id="cstatus" class="muted small"></p></form></section>`;

/* ---------- manager ---------- */
function pManager(){
  if(!S.canManage)return `<section class="band wrap"><h1>Hoard Manager</h1><p class="muted">Only the shop owner and editors can manage stock.</p></section>`;
  const it=S.items,live=it.filter(i=>i.live);
  const val=live.reduce((s,i)=>s+i.price*i.qty,0),cards=it.reduce((s,i)=>s+i.qty,0);
  const tabs=[['import','Import from ManaBox'],['powertools','TCG PowerTools'],['listings','Listings'],['deckcheck','Deck check'],['collections','Collections'],['pricing','Pricing rules'],['publish','Publish'+(unpublished()?' •':'')],['export','Marketplace export'],['invoices','Invoices']];
  return `<section class="band wrap"><div class="head"><div><h1>Hoard Manager</h1><p class="muted" style="max-width:46em">This is your working copy, saved in this browser. Customers see <code>${esc(CONFIG.stockFile)}</code>${PUB.updated?` (published ${esc(new Date(PUB.updated).toLocaleString('en-GB'))})`:''} — use <b>Publish</b> to update it.</p>${S.stale?`<p class="note" style="margin-top:10px">The live shop’s stock changed after you started this working copy (for example a TCG PowerTools sync or new images). <button class="linkbtn" id="resetWork2">Reset to published stock</button> to pick those changes up before editing.</p>`:''}</div><span id="savestate" class="pill${unpublished()?' low':''}">${unpublished()?'Unpublished changes':'Matches the live shop'}</span></div>
  <div class="stats"><div class="stat"><b>${it.length}</b><span>listings</span></div><div class="stat"><b>${cards}</b><span>cards in stock</span></div><div class="stat"><b>${live.length}</b><span>live in the shop</span></div><div class="stat"><b>${gbp(val)}</b><span>live stock value</span></div></div>
  <div class="tabs" role="tablist">${tabs.map(([k,t])=>`<button role="tab" data-tab="${k}" aria-selected="${mgr.tab===k}">${t}</button>`).join('')}</div>
  <div id="mpanel">${({collections:mCollections,invoices:mInvoices,import:mImport,powertools:mPowerTools,listings:mListings,pricing:mPricing,publish:mPublish,export:mExport,deckcheck:mDeckCheck})[mgr.tab]()}</div></section>`}

function mImport(){
  const p=mgr.preview;
  return `<div class="two"><div><h2>Bring in your collection</h2>
   <p class="muted">In ManaBox, open your collection → Export → CSV, then drop the file here. Moxfield, Deckbox and Cardmarket CSVs with name, set and quantity columns work too.</p>
   <label class="l" for="file">CSV file</label><input type="file" id="file" accept=".csv,text/csv">
   <p class="l" style="margin-top:16px">…or paste the CSV</p><textarea id="paste" placeholder="Name,Set code,Set name,Collector number,Foil,Rarity,Quantity,…"></textarea>
   <div class="row" style="margin-top:10px"><button class="btn" id="parse">Read CSV</button><button class="btn ghost" id="sample">Try a sample export</button></div>
   ${S.items.some(isDemoItem)?`<p class="note" style="margin-top:16px">The Hoard still holds the Marvel demo cards. <button class="linkbtn" id="clearDemo">Remove the demo cards</button> before importing your own stock (nothing changes in the live shop until you publish).</p>`:''}</div>
   <div>${p?`<h2>${p.rows.length} listings ready</h2><p class="muted">${p.total} cards from ${p.raw} rows${p.skipped?`, ${p.skipped} rows skipped (no name or quantity)`:''}. Matching cards already in the Hoard get their quantity topped up.</p>
    <div class="tbl" style="max-height:340px"><table><thead><tr><th>Card</th><th>Set</th><th>Finish</th><th>Cond.</th><th class="n">Qty</th><th class="n">Cost</th><th class="n">Price</th></tr></thead><tbody>
    ${p.rows.slice(0,200).map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.set)}</td><td>${esc(r.finish)}</td><td>${esc(r.cond)}</td><td class="n">${r.qty}</td><td class="n">${r.cost?gbp(r.cost):'—'}</td><td class="n">${gbp(r.price)}</td></tr>`).join('')}</tbody></table></div>
    <label class="check" style="margin-top:12px"><input type="checkbox" id="golive"> Put straight into the shop (otherwise they arrive as drafts to check first)</label>
    <label class="check"><input type="checkbox" id="tagcmd"> Tag these as Commander staples</label>
    <label class="check"><input type="checkbox" id="getimg" checked> Fetch card images from Scryfall</label>
    <div class="row" style="margin-top:10px"><button class="btn gold" id="commit">Add ${p.rows.length} listings to the Hoard</button><button class="btn ghost" id="discard">Discard</button></div>
    <p class="muted small">Prices come from your pricing rules: purchase price plus markup, or a rarity floor when there’s no purchase price. Adjust any of them in Listings.</p>`
   :`<div class="empty"><h3>Nothing read yet</h3><p>Your import preview will appear here, with quantities merged and starting prices worked out.</p></div>`}</div></div>`}

function mgrFiltered(){const q=mgr.q.toLowerCase();return S.items.filter(i=>(mgr.filter==='all'||(mgr.filter==='live'?i.live:mgr.filter==='draft'?!i.live:mgr.filter==='out'?i.qty<=0:true))&&(!q||`${i.name} ${i.set} ${i.setName}`.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name))}
const KIND_OPTS=['Play booster pack','Collector booster pack','Play booster box','Collector booster box','Bundle','Prerelease pack','Commander deck','Starter deck','Sleeves','Dice','Deck box','Playmat','Binder','Dice bag','T-shirt','Stickers','Other'];
function addProductForm(){
  return `<details class="box addprod"${S.items.some(i=>!isCard(i))?'':' open'}><summary><b>Add a product</b> <span class="muted small">sealed product, sleeves, dice, merch: anything that isn't in a card export</span></summary>
   <div class="apgrid">
    <div class="wide"><label class="l" for="apName">Name</label><input type="text" id="apName" placeholder="e.g. Foundations Play Booster, ManaHoard playmat"></div>
    <div><label class="l" for="apKind">Type</label><select id="apKind">${KIND_OPTS.map(k=>`<option>${k}</option>`).join('')}</select></div>
    <div><label class="l" for="apSet">Set code <span class="muted small">(optional)</span></label><input type="text" id="apSet" placeholder="e.g. FDN" maxlength="6"></div>
    <div><label class="l" for="apPrice">Price £</label><input type="number" id="apPrice" min="0" step="0.01" placeholder="5.49"></div>
    <div><label class="l" for="apQty">Quantity</label><input type="number" id="apQty" min="0" step="1" value="1"></div>
    <div class="wide"><label class="l" for="apPhoto">Photo <span class="muted small">(optional: assets/products/your-photo.jpg or a web address)</span></label><input type="text" id="apPhoto" placeholder="assets/products/foundations-pack.jpg"></div>
   </div>
   <div class="row" style="margin-top:12px"><button class="btn" id="apAdd">Add to the Hoard</button><span class="muted small">No photo yet? It gets drawn product art in the shop's style until you add one.</span></div></details>`}
function mListings(){
  const r=mgrFiltered(),drafts=S.items.filter(i=>!i.live).length;
  if(!S.items.length)return `<div class="empty"><h3>No listings yet</h3><p>Import a ManaBox export to fill the Hoard.</p><p><button class="btn" data-tab="import">Go to import</button></p></div>`;
  return `<div class="bar"><div class="row"><input type="search" id="mq" placeholder="Search listings" value="${esc(mgr.q)}" style="width:240px">
   <div class="chips">${[['all','All'],['live','Live'],['draft','Drafts'],['out','Sold out']].map(([k,t])=>`<button class="chip" data-mf="${k}" aria-pressed="${mgr.filter===k}">${t}</button>`).join('')}</div></div>
   <div class="row"><button class="btn sm ghost" id="repriceDrafts"${drafts?'':' disabled'}>Re-price drafts by rules</button><button class="btn sm" id="publishAll"${drafts?'':' disabled'}>Publish ${drafts} draft${drafts===1?'':'s'}</button></div></div>
  ${addProductForm()}
  ${imgBar()}
  <div class="tbl"><table><thead><tr><th>Card</th><th>Finish</th><th>Cond.</th><th class="n">Qty</th><th class="n">Price £</th><th class="n" title="Optional: the old price, shown crossed out">Was £</th><th>Category</th><th title="Your own photo: a file in assets/products/ or a web address">Photo</th><th>Live</th><th></th></tr></thead><tbody>
  ${r.slice(0,mgr.shown).map(i=>`<tr data-id="${esc(i.id)}"><td><div class="row" style="flex-wrap:nowrap;gap:10px">${photoUrl(i.photo)?`<img class="thumb" src="${esc(encodeURI(i.photo))}" alt="" loading="lazy">`:sfImg(i.img)?`<img class="thumb" src="${esc(i.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:isCard(i)?'<span class="thumb none" aria-hidden="true"></span>':`<span class="thumb pthumb" aria-hidden="true">${prodArt(i)}</span>`}<span><b>${esc(i.name)}</b><br><span class="muted small">${esc(i.setName||i.set)} ${i.num?'#'+esc(i.num):''} · ${esc(i.lang||'en')}${i.imgMiss?' · <span style="color:var(--warn)">no Scryfall match</span>':''}</span></span></div></td><td>${esc(i.finish)}</td>
   <td><select data-f="cond" aria-label="Condition">${Object.keys(CONDS).map(k=>`<option${i.cond===k?' selected':''}>${k}</option>`).join('')}</select></td>
   <td class="n"><input type="number" min="0" step="1" data-f="qty" value="${i.qty}" aria-label="Quantity"></td>
   <td class="n"><input type="number" min="0" step="0.01" data-f="price" value="${(i.price/100).toFixed(2)}" aria-label="Price in pounds"></td>
   <td class="n"><input type="number" min="0" step="0.01" data-f="was" value="${i.was?(i.was/100).toFixed(2):''}" placeholder="—" aria-label="Was price in pounds (sale)"></td>
   <td><select data-f="cat" aria-label="Category">${CATS.map(c=>`<option${i.cat===c?' selected':''}>${c}</option>`).join('')}</select></td>
   <td><input type="text" data-f="photo" value="${esc(i.photo||'')}" placeholder="${isCard(i)?'Scryfall image':'assets/products/…'}" aria-label="Photo" style="width:150px"></td>
   <td><button class="switch" role="switch" data-f="live" aria-checked="${!!i.live}" aria-label="Live in shop"></button></td>
   <td><button class="linkbtn" data-del="${esc(i.id)}" style="color:var(--warn)">Remove</button></td></tr>`).join('')}
  </tbody></table></div>${r.length>mgr.shown?`<p style="text-align:center"><button class="btn ghost" id="mmore">Show more (${r.length-mgr.shown} left)</button></p>`:''}
  <p class="muted small">${r.length} of ${S.items.length} listings shown. Edits save automatically.</p>`}

function mPricing(){const s=S.settings;
  const f=(id,v,lab,step=1)=>`<div><label class="l" for="${id}">${lab}</label><input type="number" id="${id}" data-set="${id}" value="${v}" step="${step}" min="0"></div>`;
  return `<div class="two"><div class="box" style="display:grid;gap:14px"><h2>Starting price</h2>
   ${f('markup',s.markup,'Markup on purchase price (%)')}${f('foil',s.foil,'Foil / etched multiplier',0.05)}${f('min',(s.min/100).toFixed(2),'Lowest price for any card (£)',0.01)}
   <p class="muted small" style="margin:0">Final prices round up to the next 5p.</p></div>
   <div class="box" style="display:grid;gap:14px"><h2>When there’s no purchase price</h2>
   ${['common','uncommon','rare','mythic','special'].map(k=>f('floor_'+k,(s.floor[k]/100).toFixed(2),k[0].toUpperCase()+k.slice(1)+' (£)',0.01)).join('')}</div>
   <div class="box" style="grid-column:1/-1"><h2>Condition adjustments</h2><div class="stats" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr));margin:14px 0 0">
   ${Object.keys(CONDS).map(k=>f('cond_'+k,s.cond[k],CONDS[k]+' ×',0.05)).join('')}</div>
   <p class="muted small">Example: a near-mint foil rare bought at £4.00 lists at ${gbp(priceFor({cost:400,finish:'Foil',cond:'NM',rarity:'rare'}))}.</p></div></div>`}

const ownDeck={text:store.get('mh-owndeck',''),res:null};
function checkOwnDeck(){
  const parsed=parseDeck(ownDeck.text),rows=[];
  for(const w of parsed.lines){const k=deckNorm(w.name);
    const m=S.items.filter(i=>isCard(i)&&(deckNorm(String(i.name).split(' // ')[0])===k||deckNorm(i.name)===k)).sort((a,b)=>(b.live-a.live)||(b.qty-a.qty));
    const live=m.filter(i=>i.live).reduce((s,i)=>s+i.qty,0),draft=m.filter(i=>!i.live).reduce((s,i)=>s+i.qty,0);
    rows.push({w,m,live,draft,basic:BASICS.has(k)})}
  ownDeck.res={rows}}
function mDeckCheck(){
  const R=ownDeck.res,rows=R?R.rows.filter(r=>!r.basic):[];
  const full=rows.filter(r=>r.live>=r.w.qty),part=rows.filter(r=>r.live<r.w.qty&&r.live+r.draft>=r.w.qty),none=rows.filter(r=>r.live+r.draft<r.w.qty);
  const st=r=>r.live>=r.w.qty?'<span class="pill">Live</span>':r.live+r.draft>=r.w.qty?'<span class="pill low">In drafts</span>':r.live+r.draft>0?`<span class="pill low">Have ${r.live+r.draft} of ${r.w.qty}</span>`:'<span class="pill low">Not listed</span>';
  return `<div class="two"><div><h2>Check a decklist against your stock</h2><p class="muted">Paste a list from Moxfield (Export → Text) or Archidekt (Export → copy as text). Unlike the shoppers’ Deck Builder, this checks <b>everything you hold</b>, including drafts and sold-out listings, so you can build or sell a deck from the hoard.</p>
   <textarea id="ownDeckText" rows="14" spellcheck="false" placeholder="1 Sol Ring (CMR) 472&#10;1x Arcane Signet (cmr) 297 [Ramp]" style="width:100%;font:13px/1.5 ui-monospace,monospace">${esc(ownDeck.text)}</textarea>
   <div class="row" style="margin-top:10px"><button class="btn" id="ownDeckGo">Check my stock</button>${R?'<button class="btn ghost" id="ownDeckMissing">Copy what I’m missing</button>':''}</div></div>
   <div>${R?`<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat"><b>${full.length}</b><span>live and ready</span></div><div class="stat"><b>${part.length}</b><span>held, still in drafts</span></div><div class="stat"><b>${none.length}</b><span>missing or short</span></div></div>
    <div class="tbl" style="max-height:520px"><table><thead><tr><th>Card</th><th class="n">Need</th><th class="n">Live</th><th class="n">Drafts</th><th>Status</th></tr></thead><tbody>
    ${[...none,...part,...full].map(r=>`<tr><td><b>${esc(r.w.name)}</b>${r.m.length?`<br><span class="muted small">${r.m.slice(0,3).map(i=>`${esc(i.set)}${i.num?' #'+esc(i.num):''} ${esc(i.cond)}${isFoil(i.finish)?' foil':''} · ${gbp(i.price)}`).join(' | ')}</span>`:''}</td><td class="n">${r.w.qty}</td><td class="n">${r.live}</td><td class="n">${r.draft}</td><td>${st(r)}</td></tr>`).join('')}</tbody></table></div>
    ${R.rows.some(r=>r.basic)?'<p class="muted small">Basic lands not checked.</p>':''}`:'<div class="empty"><h3>Paste a list to see what you’ve got</h3><p>Each card shows how many are live, how many are sitting in drafts, and what you still need.</p></div>'}</div></div>`}
function mExport(){
  const live=S.items.filter(i=>i.live&&i.qty>0);
  return `<div class="two"><div class="box"><h2>Cardmarket stock sheet</h2><p class="muted">Every live card with Cardmarket condition codes, language, foil flag, quantity and your price — ready to work through in Cardmarket’s stock upload.</p><button class="btn" data-exp="cm"${live.length?'':' disabled'}>Build sheet (${live.length})</button></div>
  <div class="box"><h2>Shopify products CSV</h2><p class="muted">One product per card with a variant per condition and finish, so Shopify can stay the source of truth for checkout and stock when you connect it.</p><button class="btn" data-exp="sh"${live.length?'':' disabled'}>Build CSV (${live.length})</button></div></div>
  <div id="expout" style="margin-top:20px"></div>`}

// purchase prices (cost) never leave your browser: stock.json is public
const publicItems=a=>a.map(({cost,...r})=>r);
const stockJSON=(at=new Date().toISOString())=>JSON.stringify({updated:at,settings:S.settings,items:publicItems(S.items)},null,1);
const unpublished=()=>JSON.stringify({s:S.settings,i:publicItems(S.items)})!==JSON.stringify({s:PUB.settings,i:publicItems(PUB.items)});

function mPowerTools(){
  const o=S.settings.pt||DEFAULTS.pt,p=mgr.pt,R=p&&p.report;
  const list=(rows,fmt)=>rows.length?`<div class="tbl" style="max-height:260px;margin-top:8px"><table><tbody>${rows.slice(0,200).map(fmt).join('')}</tbody></table></div>${rows.length>200?`<p class="muted small">…and ${rows.length-200} more</p>`:''}`:'<p class="muted small">None</p>';
  return `<div class="two"><div style="display:grid;gap:14px;align-content:start"><h2>Sync stock from TCG PowerTools</h2>
   <p class="muted" style="margin:0">PowerTools keeps your Cardmarket and other marketplace stock. In PowerTools, click <b>Export</b> and download your stock as CSV, then drop it here. Quantities update to match, so cards that sold on other platforms drop here too.${o.last?` Last synced ${esc(new Date(o.last).toLocaleString('en-GB'))}.`:''}</p>
   <div><label class="l" for="ptfile">PowerTools export (CSV)</label><input type="file" id="ptfile" accept=".csv,text/csv,.txt"></div>
   <div class="box" style="display:grid;gap:10px">
    <label class="check"><input type="checkbox" data-pt="zeroMissing"${o.zeroMissing?' checked':''}> Mark cards that aren’t in the export as sold out</label>
    <label class="check"><input type="checkbox" data-pt="newLive"${o.newLive?' checked':''}> Put new cards straight into the shop</label>
    <div><span class="l">Prices</span>
     <label class="check"><input type="radio" name="ptprice" data-pt="priceMode" value="keep"${o.priceMode!=='powertools'?' checked':''}> Keep my shop prices (new cards use the PowerTools price, converted)</label>
     <label class="check"><input type="radio" name="ptprice" data-pt="priceMode" value="powertools"${o.priceMode==='powertools'?' checked':''}> Use PowerTools prices for everything</label></div>
    <div><label class="l" for="ptrate">£ per €1 (PowerTools prices are in euros)</label><input type="number" id="ptrate" data-pt="rate" step="0.01" min="0" value="${o.rate}" style="max-width:140px"></div>
   </div>
   <p class="muted small" style="margin:0">Want this to happen without opening the manager? See “Daily sync” in the README: upload the export to <code>data/powertools/</code> on GitHub, or give the daily job a download link.</p></div>
   <div>${R?`<h2>What will change</h2>
    <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0"><div class="stat"><b>${R.changed.length}</b><span>updated</span></div><div class="stat"><b>${R.added.length}</b><span>new cards</span></div><div class="stat"><b>${R.soldOut.length}</b><span>now sold out</span></div></div>
    <p class="muted small">${p.rows.length} rows read from the export${p.skipped?`, ${p.skipped} skipped (no name, ID or quantity)`:''}. ${R.unchanged} listings already match.</p>
    <details open><summary><b>Updated (${R.changed.length})</b></summary>${list(R.changed,c=>`<tr><td>${esc(c.name)} <span class="muted small">${esc(c.set||'')}</span></td><td class="n">${c.fromQty} → <b>${c.toQty}</b></td><td class="n">${c.fromPrice!==c.toPrice?`${gbp(c.fromPrice)} → <b>${gbp(c.toPrice)}</b>`:gbp(c.toPrice)}</td></tr>`)}</details>
    <details><summary><b>New cards (${R.added.length})</b></summary>${list(R.added,c=>`<tr><td>${esc(c.name)} <span class="muted small">${esc(c.set||'')}</span></td><td class="n">× ${c.qty}</td><td class="n">${gbp(c.price)}</td></tr>`)}</details>
    <details><summary><b>Sold out (${R.soldOut.length})</b></summary>${list(R.soldOut,c=>`<tr><td>${esc(c.name)} <span class="muted small">${esc(c.set||'')}</span></td><td class="n">${c.fromQty} → <b>0</b></td></tr>`)}</details>
    <div class="row" style="margin-top:14px"><button class="btn gold" id="ptApply">Apply these changes</button><button class="btn ghost" id="ptDiscard">Discard</button></div>
    <p class="muted small">Applying updates your working copy. Then use <b>Publish</b> to put it live.</p>`
   :`<div class="empty"><h3>No export read yet</h3><p>A preview of every change appears here before anything is applied.</p></div>`}</div></div>`}
function ptPreview(){if(!mgr.pt)return;const o=S.settings.pt;const m=PowerToolsSync.mergeStock(S.items,mgr.pt.rows,{...o,priceFor,uid,now:Date.now()});mgr.pt.report=m.report;mgr.pt.items=m.items}
function mPublish(){
  return `<div class="two"><div class="box" style="display:grid;gap:12px"><h2>Publish to your shop</h2>
   <ol style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Download <b>stock.json</b> below.</li><li>In your GitHub repository, open the <code>data</code> folder and replace <code>stock.json</code> with the new file (Add file → Upload files), then commit.</li><li>GitHub Pages redeploys in a minute or two and customers see the new stock.</li></ol>
   <div class="row"><button class="btn gold" id="dlStock">Download stock.json</button><button class="btn ghost" id="cpStock">Copy JSON</button></div>
   <p class="muted small" style="margin:0">${S.items.length} listings, ${S.items.filter(i=>i.live).length} live.</p></div>
   <div class="box" style="display:grid;gap:12px"><h2>Start again from the live shop</h2><p class="muted" style="margin:0">Throws away this browser’s working copy and reloads what’s currently published. Use this on a new computer, or after editing stock.json by hand.</p>
   <div><button class="btn ghost" id="resetWork"${PUB.ok?'':' disabled'}>Reset to published stock</button></div></div></div>`}

/* ---------- csv + pricing ---------- */
function parseCSV(t){const rows=[];let row=[],f='',q=false;t=t.replace(/^﻿/,'');const first=t.split(/\r?\n/)[0]||'';const D=!first.includes(',')&&first.includes(';')?';':',';
  for(let i=0;i<t.length;i++){const c=t[i];
   if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
   else if(c==='"')q=true;else if(c===D){row.push(f);f=''}
   else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);if(row.some(x=>x.trim()))rows.push(row);row=[];f=''}else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
function condCode(v){v=String(v||'').toLowerCase().replace(/[_-]/g,' ');
  if(/^(mt|nm|ex|gd|lp|pl|po)$/.test(v))return v.toUpperCase();
  if(v.includes('near'))return 'NM';if(v.includes('mint'))return 'MT';if(v.includes('excel'))return 'EX';if(v.includes('light')||v.includes('slight'))return 'LP';
  if(v.includes('good'))return 'GD';if(v.includes('heav')||v.includes('poor')||v.includes('damag'))return 'PO';if(v.includes('play'))return 'PL';return 'NM'}
function priceFor(l,s=S.settings){
  let p=l.cost>0?l.cost*(1+s.markup/100):(s.floor[rk(l.rarity)]||s.min);
  if(isFoil(l.finish||''))p*=s.foil;p*=(s.cond[l.cond]??1);
  return Math.ceil(Math.max(p,s.min)/5)*5}
const keyOf=l=>(l.sid?l.sid:[l.name,l.set,l.num].join('|').toLowerCase())+'|'+l.finish+'|'+l.cond+'|'+l.lang;
function readImport(text){
  const rows=parseCSV(text);if(rows.length<2)return null;
  const h=rows[0].map(x=>x.trim().toLowerCase());const col=(...n)=>{for(const k of n){const i=h.findIndex(x=>x===k);if(i>=0)return i}for(const k of n){const i=h.findIndex(x=>x.includes(k));if(i>=0)return i}return -1};
  const C={name:col('name','card name','card'),set:col('set code','edition code','set'),setName:col('set name','edition'),num:col('collector number','card number','number'),foil:col('foil','finish','printing'),rar:col('rarity'),qty:col('quantity','count','qty','amount'),sid:col('scryfall id'),cost:col('purchase price','price'),cond:col('condition'),lang:col('language','lang')};
  if(C.name<0)return {error:'No "Name" column found — is this a collection export?'};
  const g=(r,i)=>i>=0?String(r[i]??'').trim():'';const map=new Map();let skipped=0;
  for(const r of rows.slice(1)){const name=g(r,C.name),qty=parseInt(g(r,C.qty)||'1',10);if(!name||!(qty>0)){skipped++;continue}
   const fv=g(r,C.foil).toLowerCase();const finish=fv.includes('etch')?'Etched':(fv==='foil'||fv==='true'||fv==='yes'||fv==='1'||fv.includes('foil'))&&!fv.includes('non')?'Foil':'Non-foil';
   const l={name,set:g(r,C.set).toUpperCase(),setName:g(r,C.setName),num:g(r,C.num),finish,rarity:rk(g(r,C.rar)),qty,sid:g(r,C.sid),cost:Math.round((parseFloat(g(r,C.cost).replace(/[^0-9.]/g,''))||0)*100),cond:condCode(g(r,C.cond)),lang:(g(r,C.lang)||'en').toLowerCase()};
   const k=keyOf(l);if(map.has(k))map.get(k).qty+=qty;else map.set(k,l)}
  const out=[...map.values()].map(l=>({...l,price:priceFor(l)}));
  return {rows:out,raw:rows.length-1,skipped,total:out.reduce((s,l)=>s+l.qty,0)}}

/* ---------- Scryfall ---------- */
// Only the Hoard Manager calls the API (batches of 75, under Scryfall's 2-per-second limit).
// Image links are saved into stock.json, so shoppers load images from *.scryfall.io with no API calls.
const SF={busy:false,done:0,total:0,note:''};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isCard=i=>i.cat!=='Sealed'&&i.cat!=='Accessories';
const needsImg=i=>isCard(i)&&!sfImg(i.img)&&!i.imgMiss;
const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const sameName=(card,i)=>{const n=norm(i.name);return norm(card.name)===n||String(card.name||'').split(' // ').some(f=>norm(f)===n)||(card.printed_name&&norm(card.printed_name)===n)};
const SF_HEAD={'Accept':'application/json;q=0.9,*/*;q=0.8'};
function primaryIdent(i){if(UUID.test(i.sid||''))return {id:i.sid};if(i.set&&i.num)return {set:i.set.toLowerCase(),collector_number:String(i.num)};return i.set?{name:i.name,set:i.set.toLowerCase()}:{name:i.name}}
function applyCard(i,c){
  const u=c.image_uris||(c.card_faces&&c.card_faces[0]&&c.card_faces[0].image_uris)||{};
  const img=sfImg(u.normal)||sfImg(u.large)||sfImg(u.small);if(!img)return false;
  i.img=img;const L=sfImg(u.large);if(L)i.imgL=L;else delete i.imgL;
  const bf=c.card_faces&&c.card_faces[1]&&c.card_faces[1].image_uris;const B=bf&&(sfImg(bf.normal)||sfImg(bf.large));if(B)i.imgB=B;else delete i.imgB;i.sfv=2;
  if(UUID.test(c.id||''))i.sid=c.id;if(/^https:\/\/scryfall\.com\//.test(c.scryfall_uri||''))i.sfUri=c.scryfall_uri;
  const artist=c.artist||(c.card_faces&&c.card_faces[0]&&c.card_faces[0].artist);if(artist)i.artist=String(artist).slice(0,80);
  const tl=c.type_line||(c.card_faces&&c.card_faces[0]&&c.card_faces[0].type_line);if(tl)i.tline=String(tl).slice(0,120);
  if(!i.setName&&c.set_name)i.setName=String(c.set_name).slice(0,80);
  if(rk(i.rarity)==='special'&&c.rarity&&c.rarity!=='special')i.rarity=String(c.rarity);
  delete i.imgMiss;return true}
async function sfPost(idents){
  for(let attempt=0;attempt<2;attempt++){
    const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{...SF_HEAD,'Content-Type':'application/json'},body:JSON.stringify({identifiers:idents})});
    if(r.status===429){SF.note='Scryfall asked us to slow down — pausing 30 seconds';sfStatus();await sleep(31000);continue}
    if(!r.ok)throw new Error('Scryfall replied '+r.status);
    return r.json()}
  throw new Error('Scryfall is busy — try again in a few minutes')}
async function sfGetOne(i){ // fallback when a batch request can't be made
  const id=primaryIdent(i);if(!id.id&&i.cmid&&!id.collector_number){const r=await fetch(`https://api.scryfall.com/cards/cardmarket/${encodeURIComponent(i.cmid)}`,{headers:SF_HEAD});await sleep(120);return r.ok?r.json():null}
  const url=id.id?`https://api.scryfall.com/cards/${id.id}`:id.collector_number?`https://api.scryfall.com/cards/${encodeURIComponent(id.set)}/${encodeURIComponent(id.collector_number)}`:`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(i.name)}${id.set?'&set='+encodeURIComponent(id.set):''}`;
  const r=await fetch(url,{headers:SF_HEAD});await sleep(id.collector_number||id.id?120:550);return r.ok?r.json():null}
async function lookupBatch(batch,mkIdent){
  const idents=batch.map(mkIdent);const res=await sfPost(idents);const cards=Array.isArray(res.data)?res.data:[];
  const left=[];
  for(const i of batch){const id=mkIdent(i);
    const c=cards.find(c=>id.id?c.id===id.id:id.collector_number?(String(c.set).toLowerCase()===id.set&&String(c.collector_number).toLowerCase()===id.collector_number.toLowerCase()&&sameName(c,i)):(sameName(c,i)&&(!id.set||String(c.set).toLowerCase()===id.set)));
    if(!(c&&applyCard(i,c)))left.push(i)}
  return left}
async function runImages(list){list=[...list];
  if(SF.busy||!list.length){if(!list.length)toast('Every card already has an image');return}
  SF.busy=true;SF.done=0;SF.total=list.length;SF.note='';sfStatus();let missed=0,fallback=false;
  try{
    // cards that came from PowerTools carry a Cardmarket ID: look those up one by one (Scryfall's batch endpoint doesn't take them)
    const cm=list.filter(i=>i.cmid&&!UUID.test(i.sid||'')&&!(i.set&&i.num));list=list.filter(i=>!cm.includes(i));
    for(const i of cm){const c=await sfGetOne(i).catch(()=>null);if(!(c&&applyCard(i,c))){i.imgMiss=true;missed++}SF.done++;sfStatus()}
    if(cm.length)markDirty();
    for(let k=0;k<list.length;k+=75){
      const batch=list.slice(k,k+75);let left=batch;
      if(!fallback){
        try{left=await lookupBatch(batch,primaryIdent);await sleep(550);
          const retry=left.filter(i=>i.set&&!UUID.test(i.sid||''));// second chance: name + set, for wrong collector numbers
          if(retry.length){const still=await lookupBatch(retry,i=>({name:i.name,set:i.set.toLowerCase()}));await sleep(550);left=left.filter(i=>!retry.includes(i)||still.includes(i))}}
        catch(e){if(e instanceof TypeError){fallback=true;left=batch}else throw e}}
      if(fallback){left=[];for(const i of batch){const c=await sfGetOne(i).catch(()=>null);if(!(c&&sameName(c,i)&&applyCard(i,c)))left.push(i);SF.done++;sfStatus()}SF.done-=batch.length}
      left.forEach(i=>{i.imgMiss=true});missed+=left.length;SF.done+=batch.length;sfStatus();markDirty()}
    toast(`Images added for ${SF.total-missed} card${SF.total-missed===1?'':'s'}${missed?` — ${missed} not found on Scryfall`:''}`)}
  catch(e){toast(e instanceof TypeError?'Couldn’t reach Scryfall — check your connection and try again':String(e.message||e))}
  finally{SF.busy=false;SF.note='';markDirty();if(route()==='manager')render(false)}}
function imgBar(){
  const cards=S.items.filter(isCard),have=cards.filter(i=>sfImg(i.img)).length,miss=cards.filter(i=>i.imgMiss).length,need=cards.filter(needsImg).length;
  return `<div class="box row" style="justify-content:space-between;margin-bottom:14px;padding:12px 16px"><span><b>Card images</b> <span class="muted" id="sfstatus">${SF.busy?sfText():`${have} of ${cards.length} cards have a Scryfall image${miss?`, ${miss} not found`:''}`}</span></span>
   <span class="row"><button class="btn sm" id="sfMissing"${need&&!SF.busy?'':' disabled'}>Fetch missing (${need})</button>${miss?`<button class="btn sm ghost" id="sfRetry"${SF.busy?' disabled':''}>Retry not found</button>`:''}<button class="btn sm ghost" id="sfAll"${cards.length&&!SF.busy?'':' disabled'}>Refresh all</button></span></div>`}
const sfText=()=>SF.note||`Fetching from Scryfall… ${Math.min(SF.done,SF.total)} of ${SF.total}`;
function sfStatus(){const e=$('#sfstatus');if(e)e.textContent=sfText();const st=$('#savestate');if(st&&SF.busy)st.textContent=sfText()}

/* ---------- persistence ---------- */
let saveTimer=null;
function markDirty(){clearTimeout(saveTimer);saveTimer=setTimeout(save,400);const ss=$('#savestate');if(ss){ss.textContent='Unpublished changes';ss.classList.add('low')}}
function save(){const w={settings:S.settings,items:S.items,basedOn:S.basedOn||PUB.updated||null};
  idb.set('mh-work',structuredClone(w)).then(()=>{try{localStorage.removeItem('mh-work')}catch{}}).catch(()=>{try{localStorage.setItem('mh-work',JSON.stringify(w))}catch{toast('Couldn’t save your changes in this browser: publish soon or export a backup')}})}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ---------- basket ---------- */
const bQty=()=>basket.reduce((s,b)=>s+b.qty,0);
function addToBasket(id,n=1){const l=byId(id);if(!l||l.qty<=0)return;const b=basket.find(x=>x.id===id);const have=b?b.qty:0;const q=Math.min(l.qty,have+n);
  if(b)b.qty=q;else basket.push({id,qty:q});store.set('mh-basket',basket);renderBasket();toast(`${l.name} added to your basket`)}
function syncQadd(){document.querySelectorAll('[data-qadd]').forEach(btn=>{if(btn.classList.contains('done'))return;const l=byId(btn.dataset.qadd),b=basket.find(x=>x.id===btn.dataset.qadd),full=!!(l&&b&&b.qty>=l.qty);btn.disabled=full;btn.textContent=full?'In basket ✓':'Add to basket'})}
function renderBasket(){
  if(PUB.ok){const n=basket.length;basket=basket.filter(b=>byId(b.id));if(basket.length!==n)store.set('mh-basket',basket)}$('#bcount').textContent=bQty();syncQadd();{const c2=$('#bcount2');if(c2){c2.textContent=bQty();c2.hidden=!bQty()}}
  const lines=basket.map(b=>({b,l:byId(b.id)})).filter(x=>x.l);const sub=lines.reduce((s,{b,l})=>s+l.price*b.qty,0);
  $('#dbody').innerHTML=lines.length?`<div class="bhead"><span class="muted small">${bQty()} item${bQty()===1?'':'s'} in your basket</span><button class="btn ghost sm emptyb" id="emptyBasket">Empty basket</button></div>`+lines.map(({b,l})=>`<div class="line">${art(l)}<div><b>${esc(l.name)}</b><br><span class="muted small">${esc(l.set)} · ${esc(l.cond)} · ${esc(l.finish)} · ${gbp(l.price)}</span></div>
   <div class="qty"><button data-bq="${esc(b.id)}" data-d="-1" aria-label="One fewer">−</button><span>${b.qty}</span><button data-bq="${esc(b.id)}" data-d="1" aria-label="One more"${b.qty>=l.qty?' disabled':''}>+</button></div></div>`).join(''):'<div class="empty" style="margin-top:20px"><h3>Your basket is empty</h3><p>Find something legendary in the Hoard.</p></div>';
  $('#dfoot').innerHTML=lines.length?`<div class="bar" style="margin:0"><span>Subtotal</span><b class="price">${gbp(sub)}</b></div>${postageBar(sub)}<p class="muted small" style="margin:0">${CONFIG.dispatchPromise?`<b>${esc(CONFIG.dispatchPromise)}.</b> `:''}${letterHint(lines,sub)}${CONFIG.checkoutUrl?'Choose postage at checkout. Got a discount code? Add it on the payment page.':'Send your basket by email and the shop will confirm stock, delivery and payment.'}</p>
   <div><label class="l" for="bnote">Note (optional)</label><input type="text" id="bnote" placeholder="e.g. combine postage with last order" value="${esc(store.get('mh-note',''))}"></div>
   ${sub<(+CONFIG.minOrder||0)?`<p class="note" style="margin:0">Our minimum order is <b>${gbp(CONFIG.minOrder)}</b>: add <b>${gbp(CONFIG.minOrder-sub)}</b> more to check out.</p>`:`${CONFIG.checkoutUrl?`${payButton()}<button class="btn ghost" id="sendReq">Email this order instead</button>`:`<button class="btn gold" id="sendReq">Email this order</button>`}<a class="linkbtn" href="#order" style="text-align:center">View &amp; print order summary</a>`}
   ${CONFIG.checkoutUrl?'':`<p class="muted small" style="margin:0">Or send it to ${esc(CONFIG.shopEmail)}</p>`}`:''}
function summary(){return basket.map(b=>{const l=byId(b.id);return `${b.qty} x ${l.name} (${l.set} ${l.num||''}, ${l.cond}, ${l.finish}) @ ${gbp(l.price)}`}).join('\n')+`\nSubtotal: ${gbp(basket.reduce((s,b)=>s+byId(b.id).price*b.qty,0))}`}
function sendRequest(){
  if(basket.reduce((s,b)=>s+(byId(b.id)?.price||0)*b.qty,0)<(+CONFIG.minOrder||0)){toast(`Minimum order is ${gbp(CONFIG.minOrder)}`);return}
  const n=$('#bnote');if(n)store.set('mh-note',n.value);const note=store.get('mh-note','');const ref=orderRef();
  const body=`Hello ManaHoard,\n\nI'd like to order (ref ${ref}):\n\n${summary()}\n${note?`\nNote: ${note}\n`:''}\nThanks!`;
  location.href=`mailto:${CONFIG.shopEmail}?subject=${encodeURIComponent('ManaHoard order '+ref)}&body=${encodeURIComponent(body)}`}
const LOCK='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function payButton(compact){return `<button class="btn gold pay" id="payNow">${LOCK} Checkout securely</button>${compact?'':`<div class="paymarks" aria-label="Accepted: cards, Apple Pay, Google Pay"><span>Visa</span><span>Mastercard</span><span>Amex</span><span>Apple Pay</span><span>Google Pay</span></div><p class="muted small" style="margin:-4px 0 0;text-align:center">Secure payment by Stripe. We never see your card details.</p>`}`}
async function startCheckout(btn){
  if(!CONFIG.checkoutUrl||!basket.length)return;
  const n=$('#bnote');if(n)store.set('mh-note',n.value);
  const label=btn.innerHTML;btn.disabled=true;btn.textContent='Opening secure checkout…';
  try{
    const r=await fetch(CONFIG.checkoutUrl.replace(/\/+$/,'')+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:basket.map(b=>({id:b.id,qty:b.qty})),ref:orderRef(),note:store.get('mh-note',''),app:IN_APP})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&typeof d.url==='string'&&/^https:\/\/checkout\.stripe\.com\//.test(d.url)){store.set('mh-paying',orderRef());location.href=d.url;return}
    if(r.status===409&&Array.isArray(d.problems)){
      d.problems.forEach(p=>{const b=basket.find(x=>x.id===p.id);if(!b)return;if(p.left>0)b.qty=p.left;else basket=basket.filter(x=>x!==b)});
      store.set('mh-basket',basket);renderBasket();if(route()==='order')render(false);
      toast(`Your basket was updated: ${d.problems.map(p=>`${p.name||'a card'} is ${p.reason}`).join('; ')}. Please check and try again.`);
    }else toast((d&&d.error)||'Checkout couldn’t open just now. Please try again, or email your order.');
  }catch{toast('Couldn’t reach the secure checkout. Please try again, or email your order.')}
  btn.disabled=false;btn.innerHTML=label}
let paidRef=null,paidSession='',paidFromApp=false;
function pThanks(){
  return `<section class="band wrap sheetwrap"><article class="sheet thanks"><header class="shead">${sheetLogo}<div><h2>${paidRef?'Payment received':'Thank you'}</h2><p>${paidRef?`Order <b>${esc(paidRef)}</b><br>`:''}${today()}</p></div></header>
   <p class="sthanks" style="margin-top:0">Your treasures are safe in the hoard!</p>
   ${paidRef&&(CONFIG.reviews.trustpilotUrl||CONFIG.reviews.googleReviewsUrl)?`<p class="snote">When your cards arrive, a quick review would mean the world to a small shop: ${[CONFIG.reviews.trustpilotUrl&&`<a href="${esc(CONFIG.reviews.trustpilotUrl)}" target="_blank" rel="noopener">Trustpilot</a>`,CONFIG.reviews.googleReviewsUrl&&`<a href="${esc(CONFIG.reviews.googleReviewsUrl)}" target="_blank" rel="noopener">Google</a>`].filter(Boolean).join(' or ')}.</p>`:''}
   <p class="snote">${paidRef?'Stripe has emailed your receipt. We\u2019ll check every card, pack your order by hand and email you when it\u2019s on its way.':'If you\u2019ve just paid, your receipt is on its way from Stripe by email.'} Questions? Email ${esc(CONFIG.shopEmail)}${paidRef?` quoting ${esc(paidRef)}`:''}.</p>
   <div class="row noprint" style="justify-content:center;margin-top:18px">${paidFromApp&&!IN_APP?`<a class="btn gold" id="backToApp" href="${esc(appReturnUrl())}">Back to the ManaHoard app</a>`:'<a class="btn gold" href="#shop">Back to the Hoard</a>'}</div></article></section>`}
const appReturnUrl=()=>`intent://paid?session=${encodeURIComponent(paidSession)}#Intent;scheme=manahoard;package=uk.co.manahoard.app;end`;
function orderRef(){let r=store.get('mh-ref','');if(!r){r='MH-'+Date.now().toString(36).toUpperCase().slice(-6);store.set('mh-ref',r)}return r}

/* ---------- manager: collections ---------- */
function mCollections(){
  const cols=S.settings.collections,items=S.items,sets=[...new Set(items.map(p=>p.set).filter(Boolean))].sort();
  const sel=(cf,val,opts)=>`<select data-cf="${cf}">${opts.map(([v,t])=>`<option value="${esc(v)}"${String(val)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  return `<div class="bar"><p class="muted" style="margin:0;max-width:46em">Collections are the glowing jars on the home page and a filter in the shop. Each one gathers cards by rules (category, foil, rarity, set, price, name), plus any cards you pick by hand. Publish to put changes live.</p><button class="btn gold sm" id="addCol">Add a collection</button></div>
  ${cols.length?cols.map((c,i)=>{const hits=items.filter(p=>colMatch(c,p));return `<div class="colcard box" data-col="${esc(c.id)}">
   <div class="coljar">${HoardArt.jar(c.name||'Untitled',c.hue,.6,`${hits.length} card${hits.length===1?'':'s'}`)}
    <div class="row" style="justify-content:center;margin-top:6px"><button class="btn ghost sm" data-colmove="-1"${i?'':' disabled'} aria-label="Move up">↑</button><button class="btn ghost sm" data-colmove="1"${i<cols.length-1?'':' disabled'} aria-label="Move down">↓</button><button class="btn ghost sm" data-coldel>Remove</button></div></div>
   <div class="colform">
    <div class="two" style="gap:12px"><div><label class="l">Name</label><input type="text" data-cf="name" value="${esc(c.name)}" maxlength="28"></div>
     <div><label class="l">Jar colour</label><input type="range" data-cf="hue" min="0" max="359" value="${+c.hue||0}" class="hue" style="--hue:${+c.hue||0}"></div></div>
    <div><span class="l">Categories <span class="muted small">(none ticked = all)</span></span><div class="chips">${CATS.map(k=>`<label class="chip ck"><input type="checkbox" data-cf="cats" value="${k}"${c.cats.includes(k)?' checked':''}> ${k}</label>`).join('')}</div></div>
    <div class="colgrid">
     <div><label class="l">Finish</label>${sel('finish',c.finish,[['All','Any'],['Foil','Foil / etched'],['Non-foil','Non-foil']])}</div>
     <div><label class="l">Rarity</label>${sel('rarity',c.rarity,[['All','Any'],['common','Common'],['uncommon','Uncommon'],['rare','Rare'],['mythic','Mythic']])}</div>
     <div><label class="l">Set</label>${sel('set',c.set,[['All','Any set'],...sets.map(x=>[x,x])])}</div>
     <div><label class="l">From £</label><input type="number" min="0" step="0.5" data-cf="min" value="${c.min?(c.min/100).toFixed(2):''}" placeholder="0"></div>
     <div><label class="l">Up to £</label><input type="number" min="0" step="0.5" data-cf="max" value="${c.max?(c.max/100).toFixed(2):''}" placeholder="no limit"></div>
     <div><label class="l">Name contains</label><input type="text" data-cf="q" value="${esc(c.q)}" placeholder="e.g. Signet"></div>
    </div>
    <label class="check"><input type="checkbox" data-cf="sale"${c.sale?' checked':''}> Only cards on sale (with a “was” price)</label>
    <details class="picker"><summary>Hand-picked cards (${c.ids.length})</summary>
     <input type="search" class="pickq" placeholder="Search your listings" aria-label="Search listings to pick">
     <div class="picklist">${[...items].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="pick" data-n="${esc((p.name+' '+p.set).toLowerCase())}"><input type="checkbox" data-cf="ids" value="${esc(p.id)}"${c.ids.includes(p.id)?' checked':''}> ${esc(p.name)} <span class="muted small">${esc(p.set)} · ${esc(p.cond)}${isFoil(p.finish)?' · foil':''} · ${gbp(p.price)}</span></label>`).join('')}</div>
    </details>
    <p class="muted small" style="margin:0">${hits.length?`In this jar: ${hits.slice(0,6).map(p=>esc(p.name)).join(', ')}${hits.length>6?` and ${hits.length-6} more`:''}.`:'No cards match yet: loosen the rules or hand-pick some.'}</p>
   </div></div>`}).join(''):'<div class="empty"><h3>No collections yet</h3><p>Add one to put a glowing jar on the home page.</p></div>'}`}
function colChange(t){
  const card=t.closest('[data-col]');if(!card)return false;const c=S.settings.collections.find(x=>x.id===card.dataset.col);if(!c)return true;
  const f=t.dataset.cf;
  if(f==='cats'){c.cats=[...card.querySelectorAll('[data-cf=cats]:checked')].map(x=>x.value)}
  else if(f==='ids'){c.ids=t.checked?[...new Set([...c.ids,t.value])]:c.ids.filter(x=>x!==t.value)}
  else if(f==='min'||f==='max'){c[f]=Math.max(0,Math.round((parseFloat(t.value)||0)*100))}
  else if(f==='hue'){c.hue=+t.value}
  else if(f==='sale'){c.sale=t.checked}
  else c[f]=t.value.slice(0,40);
  markDirty();
  if(f==='ids'){const sm=card.querySelector('.picker summary');if(sm)sm.textContent=`Hand-picked cards (${c.ids.length})`;return true}
  const open=card.querySelector('.picker')?.open;render(false);if(open){const p=document.querySelector(`[data-col="${CSS.escape(c.id)}"] .picker`);if(p)p.open=true}
  return true}

/* ---------- manager: invoices (business details stay in this browser) ---------- */
const bizDefault=()=>({name:'ManaHoard',addr:'',email:CONFIG.shopEmail,pay:'',thanks:'Thank you for adding to your hoard!',next:1001});
let biz={...bizDefault(),...store.get('mh-biz',{})};
let inv={cust:'',email:'',addr:'',lines:[],post:0,note:'',...store.get('mh-inv',{})};
const saveInv=()=>{store.set('mh-inv',inv);store.set('mh-biz',biz)};
const invSub=()=>inv.lines.reduce((s,l)=>s+l.price*l.qty,0);
function mInvoices(){
  const q=(mgr.invq||'').toLowerCase();const hits=q?S.items.filter(p=>p.qty>0&&(p.name+' '+p.set).toLowerCase().includes(q)).slice(0,8):[];
  const f=(k,lab,obj,ph='',type='text')=>`<div><label class="l">${lab}</label><input type="${type}" data-${obj}="${k}" value="${esc((obj==='inv'?inv:biz)[k])}" placeholder="${esc(ph)}"></div>`;
  return `<div class="two"><div style="display:grid;gap:14px;align-content:start">
    <h2>Invoice MH-${biz.next}</h2>
    <div class="box" style="display:grid;gap:12px"><b>Bill to</b>${f('cust','Customer name','inv')}${f('email','Email','inv','','email')}
     <div><label class="l">Address</label><textarea data-inv="addr" rows="3">${esc(inv.addr)}</textarea></div></div>
    <div class="box" style="display:grid;gap:12px"><b>Cards</b>
     <input type="search" id="invq" placeholder="Search your stock to add a card" value="${esc(mgr.invq||'')}" autocomplete="off">
     ${hits.length?`<div class="tbl"><table><tbody>${hits.map(p=>`<tr><td>${esc(p.name)} <span class="muted small">${esc(p.set)} · ${esc(p.cond)}${isFoil(p.finish)?' · foil':''}</span></td><td class="n">${gbp(p.price)}</td><td class="n"><button class="btn sm" data-invadd="${esc(p.id)}">Add</button></td></tr>`).join('')}</tbody></table></div>`:q?'<p class="muted small" style="margin:0">No stock matches that.</p>':''}
     ${inv.lines.length?`<div class="tbl"><table><thead><tr><th>Card</th><th class="n">Qty</th><th class="n">Price £</th><th></th></tr></thead><tbody>${inv.lines.map((l,i)=>`<tr><td>${esc(l.name)}<br><span class="muted small">${esc(l.set)} · ${esc(l.cond)}${isFoil(l.finish)?' · foil':''}</span></td><td class="n"><input type="number" min="1" data-il="qty" data-i="${i}" value="${l.qty}" style="width:64px"></td><td class="n"><input type="number" min="0" step="0.01" data-il="price" data-i="${i}" value="${(l.price/100).toFixed(2)}"></td><td><button class="linkbtn" data-ilrm="${i}" style="color:var(--warn)">Remove</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted small" style="margin:0">No cards on this invoice yet.</p>'}
     <div class="colgrid" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><label class="l">Postage £</label><input type="number" min="0" step="0.01" data-inv="post" value="${(inv.post/100).toFixed(2)}"></div><div><label class="l">Total</label><div class="price" style="font-size:24px;padding-top:6px">${gbp(invSub()+inv.post)}</div></div></div>
     <div><label class="l">Note on the invoice (optional)</label><input type="text" data-inv="note" value="${esc(inv.note)}" placeholder="e.g. Sent Royal Mail tracked"></div></div>
    <div class="row"><a class="btn gold" href="#invoice">Preview &amp; print invoice</a><button class="btn ghost" id="invEmail">Copy email text</button></div>
    <div class="row"><button class="btn ghost" id="invSold"${inv.lines.length?'':' disabled'}>Mark these cards sold &amp; start next invoice</button><button class="linkbtn" id="invClear">Clear invoice</button></div>
   </div>
   <div style="display:grid;gap:14px;align-content:start"><div class="box" style="display:grid;gap:12px"><b>Your details on invoices</b><p class="muted small" style="margin:0">Saved in this browser only, never published (your shop's stock file is public).</p>
    ${f('name','Business name','biz')}<div><label class="l">Address</label><textarea data-biz="addr" rows="3" placeholder="Shown on invoices">${esc(biz.addr)}</textarea></div>${f('email','Email','biz')}
    <div><label class="l">How to pay</label><textarea data-biz="pay" rows="3" placeholder="e.g. PayPal (friends & family not accepted) to payments@… or bank transfer: sort code / account">${esc(biz.pay)}</textarea></div>
    ${f('thanks','Thank-you line','biz')}${f('next','Next invoice number','biz','','number')}</div></div></div>`}
function invEmail(){const no='MH-'+biz.next;return `Hi ${inv.cust||'there'},\n\nThank you for your order! Here's invoice ${no}:\n\n${inv.lines.map(l=>`${l.qty} x ${l.name} (${l.set}, ${l.cond}${isFoil(l.finish)?', foil':''}) @ ${gbp(l.price)}`).join('\n')}\nPostage: ${gbp(inv.post)}\nTotal: ${gbp(invSub()+inv.post)}\n\n${biz.pay?`How to pay:\n${biz.pay}\n\n`:''}I'll post your cards as soon as payment arrives.\n\n${biz.thanks}\n${biz.name}`}

/* ---------- printable sheets ---------- */
const sheetLogo=`<picture><source srcset="assets/logo-small.webp" type="image/webp"><img src="assets/logo-small.png" alt="ManaHoard" width="160" height="148"></picture>`;
const today=()=>new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function sheetTable(lines){return `<table class="stable"><thead><tr><th>Card</th><th>Set</th><th>Cond.</th><th class="n">Qty</th><th class="n">Price</th><th class="n">Total</th></tr></thead><tbody>${lines.map(l=>`<tr><td><b>${esc(l.name)}</b>${isFoil(l.finish)?` <span class="sfoil">${esc(l.finish)}</span>`:''}</td><td>${esc(l.set)}${l.num?' #'+esc(l.num):''}</td><td>${esc(l.cond)}</td><td class="n">${l.qty}</td><td class="n">${gbp(l.price)}</td><td class="n">${gbp(l.price*l.qty)}</td></tr>`).join('')}</tbody></table>`}
function pOrder(){
  const lines=basket.map(b=>{const l=byId(b.id);return l&&{...l,qty:b.qty}}).filter(Boolean);
  if(!lines.length)return `<section class="band wrap"><div class="empty"><h3>Your basket is empty</h3><p>Add some treasures and your order summary will appear here.</p><p><a class="btn gold" href="#shop">Explore the Hoard</a></p></div></section>`;
  const sub=lines.reduce((s,l)=>s+l.price*l.qty,0),note=store.get('mh-note','');
  return `<section class="band wrap sheetwrap"><div class="sheetbar noprint"><a class="linkbtn" href="#shop">← Back to the Hoard</a><div class="row"><button class="btn ghost" id="printSheet">Print or save as PDF</button>${CONFIG.checkoutUrl?'<button class="btn ghost" id="sendReq">Email this order</button>'+payButton(true):'<button class="btn gold" id="sendReq">Email this order</button>'}</div></div>
   <article class="sheet"><header class="shead">${sheetLogo}<div><h2>Order request</h2><p>Reference <b>${esc(orderRef())}</b><br>${today()}</p></div></header>
    ${sheetTable(lines)}
    <div class="stotal"><div><span>Subtotal</span><b>${gbp(sub)}</b></div><div><span>Postage</span><b>${CONFIG.checkoutUrl?'Chosen at checkout':'Confirmed by email'}</b></div></div>
    ${note?`<p class="snote"><b>Your note:</b> ${esc(note)}</p>`:''}
    <p class="snote">${CONFIG.checkoutUrl?`Pay securely by card, Apple Pay or Google Pay with <b>Checkout securely</b>, or email this order to ${esc(CONFIG.shopEmail)} quoting the reference and we'll send an invoice.`:`Send this order with <b>Email this order</b>, or email it to ${esc(CONFIG.shopEmail)} quoting the reference. We'll check every card, confirm postage and send an invoice. Nothing is charged yet.`}</p>
    <p class="sthanks">Thank you for visiting the hoard!</p>
    <footer class="sfoot">ManaHoard · ${esc(CONFIG.shopEmail)}</footer></article></section>`}
function pInvoice(){
  if(!inv.lines.length)return `<section class="band wrap"><div class="empty"><h3>This invoice has no cards yet</h3><p>Build it in the Hoard Manager first.</p><p><a class="btn gold" href="#manager" data-tab="invoices">Open Invoices</a></p></div></section>`;
  const sub=invSub();
  return `<section class="band wrap sheetwrap"><div class="sheetbar noprint"><a class="linkbtn" href="#manager" data-tab="invoices">← Back to Invoices</a><div class="row"><button class="btn ghost" id="invEmail">Copy email text</button><button class="btn gold" id="printSheet">Print or save as PDF</button></div></div>
   <article class="sheet"><header class="shead">${sheetLogo}<div><h2>Invoice</h2><p>No. <b>MH-${esc(biz.next)}</b><br>${today()}</p></div></header>
    <div class="sparties"><div><span>From</span><b>${esc(biz.name)}</b>${esc(biz.addr).replace(/\n/g,'<br>')}${biz.email?`<br>${esc(biz.email)}`:''}</div>
     <div><span>Bill to</span><b>${esc(inv.cust||'Customer')}</b>${esc(inv.addr).replace(/\n/g,'<br>')}${inv.email?`<br>${esc(inv.email)}`:''}</div></div>
    ${sheetTable(inv.lines)}
    <div class="stotal"><div><span>Subtotal</span><b>${gbp(sub)}</b></div><div><span>Postage</span><b>${gbp(inv.post)}</b></div><div class="grand"><span>Total due</span><b>${gbp(sub+inv.post)}</b></div></div>
    ${inv.note?`<p class="snote">${esc(inv.note)}</p>`:''}
    ${biz.pay?`<div class="spay"><b>How to pay</b><p>${esc(biz.pay).replace(/\n/g,'<br>')}</p><p class="muted">Please quote <b>MH-${esc(biz.next)}</b> with your payment.</p></div>`:''}
    <p class="sthanks">${esc(biz.thanks)}</p>
    <footer class="sfoot">${esc(biz.name)}${biz.email?` · ${esc(biz.email)}`:''}</footer></article></section>`}

/* ---------- misc ---------- */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3200)}
async function copy(txt){try{await navigator.clipboard.writeText(txt);return true}catch{return false}}
function openDrawer(on){$('#drawer').classList.toggle('open',on);$('#scrim').classList.toggle('on',on);$('#drawer').setAttribute('aria-hidden',!on);if(on)renderBasket()}
function openCard(id){const l=byId(id);if(!l)return;const d=$('#dlg');const inB=(basket.find(b=>b.id===id)||{}).qty||0;
  const sealed=l.cat==='Sealed'||l.cat==='Accessories',back=CONFIG.cardImages&&sfImg(l.imgB);
  const front=art(l,true),backImg=back?`<div class="cwrap"><img class="cimg" src="${esc(back)}" alt="${esc(l.name)} (back face)" loading="lazy" referrerpolicy="no-referrer"></div>`:'';
  d.innerHTML=`<div style="position:relative"><button class="x" data-close aria-label="Close">×</button><div class="dlg"><div class="dart">
   <div class="flipbox"><div class="face f">${front}</div>${back?`<div class="face b">${backImg}</div>`:''}</div>
   ${back?'<button class="btn ghost sm" id="flip">Show back</button>':''}
   ${l.artist?`<p class="muted small" style="margin:8px 0 0">Illustrated by ${esc(l.artist)}</p>`:''}${/^https:\/\/scryfall\.com\//.test(l.sfUri||'')?`<p class="small" style="margin:4px 0 0"><a href="${esc(l.sfUri)}" target="_blank" rel="noopener">View on Scryfall ↗</a></p>`:''}</div>
   <div class="dinfo">
    <div class="badges"><span class="setcode">${esc(l.set||'—')}</span><span class="muted small">${esc(l.setName||'')}${l.num?' · #'+esc(l.num):''}</span></div>
    <h2>${esc(l.name)}</h2>${l.tline?`<p class="muted" style="margin:6px 0 0">${esc(l.tline)}</p>`:''}
    <div class="sumgrid">
     <div class="sum hi"><span>Hoard price${onSale(l)?` <em class="salepill">Sale −${Math.round((1-l.price/l.was)*100)}%</em>`:''}</span><b>${onSale(l)?`<s class="was">${gbp(l.was)}</s> `:''}${gbp(l.price)}</b><small>${l.qty>0?`${l.qty} in the hoard`:'Sold out'}</small></div>
     ${sealed?`<div class="sum"><span>Type</span><b>${esc(l.cat)}</b></div>`:`<div class="sum"><span>Condition</span><b><span class="cond c-${condTone(l.cond)}">${esc(l.cond)}</span> ${esc(CONDS[l.cond]||'')}</b></div>
     <div class="sum"><span>Language</span><b>${esc(LANGS[l.lang||'en']||(l.lang||'').toUpperCase())}</b></div>`}
     <div class="sum"><span>Finish</span><b>${esc(l.finish)}</b></div>
     ${sealed?'':`<div class="sum"><span>Rarity</span><b class="cap"><i class="gem ${rk(l.rarity)}"></i> ${esc(rk(l.rarity))}</b></div>`}
    </div>
    ${sealed?'':`<details class="cguide"><summary>Condition guide</summary><ul>${Object.keys(CONDS).map(k=>`<li${k===l.cond?' class="on"':''}><span class="cond c-${condTone(k)}">${k}</span><span><b>${CONDS[k]}</b> ${CONDDESC[k]}</span></li>`).join('')}</ul></details>`}
    <ul class="promise mini">${promiseItems()}</ul>
    <div class="buy"><span class="bprice"><b class="price">${gbp(l.price)}</b><small>${l.qty>0?`${l.qty} in the hoard`:'Sold out'}</small></span><button class="btn gold" data-add="${esc(l.id)}"${l.qty<=inB?' disabled':''}>${l.qty<=0?'Sold out':l.qty<=inB?'All in your basket':'Add to basket'}</button>${inB?`<span class="muted">${inB} in basket</span>`:''}</div>
   </div></div></div>`;
  d.showModal()}

/* ---------- router ---------- */
const ROUTES={deck:pDeck,thanks:pThanks,order:pOrder,invoice:pInvoice,home:pHome,shop:pShop,commander:pCommander,tales:pTales,about:pAbout,contact:pContact,policies:pPolicies,manager:pManager};
function route(){const r=location.hash.slice(1);return ROUTES[r]?r:'home'}
function render(scroll){const r=route();renderNav(r);$('#view').innerHTML=ROUTES[r]();if(r==='shop')renderResults();{const d=$('#demo');if(d)d.hidden=r==='manager'||r==='invoice'||r==='order'||r==='thanks'}if(scroll)window.scrollTo(0,0)}
function rerenderSoft(){const r=route();if(r==='shop')renderResults();else if(r==='manager'){const p=$('#mpanel');if(p&&document.activeElement&&p.contains(document.activeElement)&&document.activeElement.matches('input,select'))return;render(false)}else render(false);renderBasket()}
addEventListener('hashchange',()=>{if($('#drawer').classList.contains('open'))openDrawer(false);if($('#dlg').open)$('#dlg').close();render(true)});

/* ---------- events ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest('button,a');if(!t)return;
  if(t.dataset.qadd){const id=t.dataset.qadd;addToBasket(id);t.classList.add('done');t.textContent='Added ✓';setTimeout(()=>{if(t.isConnected){t.classList.remove('done');syncQadd()}},1200);return}
  if(t.dataset.open){openCard(t.dataset.open);return}
  if(t.dataset.add){addToBasket(t.dataset.add);$('#dlg').close();return}
  if(t.hasAttribute('data-close')){$('#dlg').close();return}
  if(t.dataset.cat){e.preventDefault();shop={...shop,cat:t.dataset.cat,shown:48};location.hash='shop';if(route()==='shop')render(true);return}
  if(t.dataset.fcat){shop.cat=t.dataset.fcat;shop.shown=48;document.querySelectorAll('[data-fcat]').forEach(b=>b.setAttribute('aria-pressed',b===t));renderResults();return}
  if(t.dataset.ffin){shop.finish=t.dataset.ffin;shop.shown=48;document.querySelectorAll('[data-ffin]').forEach(b=>b.setAttribute('aria-pressed',b===t));renderResults();return}
  if(t.id==='freset'){shop={...SHOP0,sort:shop.sort};render(false);return}
  if(t.id==='more'){shop.shown+=48;renderResults();return}
  if(t.id==='openBasket'||t.id==='openBasket2'){openDrawer(true);return}
  if(t.id==='openFilters'){openFilters(true);return}
  if(t.id==='closeFilters'||t.id==='applyFilters'){openFilters(false);return}
  if(t.id==='freset2'){shop={...SHOP0,q:shop.q,cat:shop.cat,sort:shop.sort};render(false);openFilters(true);return}
  if(t.dataset.frar){shop.rarity=t.dataset.frar;shop.shown=48;document.querySelectorAll('[data-frar]').forEach(b=>b.setAttribute('aria-pressed',b===t));renderResults();return}
  if(t.dataset.jar){shop={...SHOP0,col:t.dataset.jar};location.hash='shop';if(route()==='shop')render(true);return}
  if(t.id==='clearCol'){shop.col='';shop.shown=48;renderResults();const fc=$('#fcol');if(fc)fc.value='';return}
  if(t.id==='flip'){const w=t.closest('.dlg').querySelector('.flipbox');w.classList.toggle('back');t.textContent=w.classList.contains('back')?'Show front':'Show back';return}if(t.id==='closeBasket'){openDrawer(false);return}
  if(t.id==='emptyBasket'){
    // two taps so a stray tap can't clear the basket
    if(t.dataset.armed){basket=[];store.set('mh-basket',basket);store.set('mh-note','');renderBasket();if(['order','deck'].includes(route()))render(false);toast('Basket emptied')}
    else{t.dataset.armed='1';t.classList.add('armed');t.textContent='Tap again to empty';setTimeout(()=>{if(t.isConnected&&t.dataset.armed){delete t.dataset.armed;t.classList.remove('armed');t.textContent='Empty basket'}},4000)}
    return}
  if(t.dataset.bq){const b=basket.find(x=>x.id===t.dataset.bq);if(b){b.qty+=+t.dataset.d;if(b.qty<=0)basket=basket.filter(x=>x!==b);store.set('mh-basket',basket);renderBasket()}return}
  if(t.id==='sendReq'){sendRequest();return}
  if(t.id==='payNow'){startCheckout(t);return}
  if(t.id==='apAdd'){const name=$('#apName').value.trim(),kind=$('#apKind').value,price=Math.round((parseFloat($('#apPrice').value)||0)*100),qty=Math.max(0,parseInt($('#apQty').value,10)||0),ph=$('#apPhoto').value.trim();
    if(!name){toast('Give the product a name');return}if(!price){toast('Add a price');return}if(ph&&!photoUrl(ph)){toast('Photo must be a file in assets/products/ or an https:// address');return}
    const sealed=/booster|bundle|prerelease|deck$|commander deck|starter deck/i.test(kind),set=$('#apSet').value.trim().toUpperCase();
    const it={id:uid(),name,set:set||(sealed?'':'ACC'),setName:set||(sealed?'Sealed':/mana ?hoard/i.test(name)?'ManaHoard merch':'Accessories'),num:'',finish:kind,kind,rarity:'special',cond:'MT',lang:'en',qty,price,cat:sealed?'Sealed':'Accessories',live:true,added:Date.now()};
    if(ph)it.photo=ph;S.items.unshift(it);markDirty();render(false);toast(`${name} added and live`);return}
  if(t.id==='ownDeckGo'){ownDeck.text=$('#ownDeckText').value;store.set('mh-owndeck',ownDeck.text);if(!ownDeck.text.trim()){toast('Paste a decklist first');return}checkOwnDeck();render(false);return}
  if(t.id==='ownDeckMissing'&&ownDeck.res){const txt=ownDeck.res.rows.filter(r=>!r.basic&&r.live+r.draft<r.w.qty).map(r=>`${r.w.qty-r.live-r.draft} ${r.w.name}`).join('\n');toast(txt?(await copy(txt)?'Missing cards copied':'Copy was blocked'):'You have everything!');return}
  if(t.id==='deckFind'){deckState.text=$('#decktext').value;store.set('mh-deck',deckState.text);if(!deckState.text.trim()){toast('Paste a decklist first');return}deckState.page=0;matchDeck();render(false);document.querySelector('.deckgrid>div:last-child')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t.id==='deckClear'){deckState.text='';deckState.result=null;deckState.page=0;store.set('mh-deck','');render(false);return}
  if(t.id==='deckView'){openDrawer(true);return}
  if(t.dataset.dpage!==undefined){deckState.page=+t.dataset.dpage;render(false);document.querySelector('#deckActions')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t.id==='deckAdd'&&deckState.result){let n=0;deckState.result.rows.forEach(r=>r.picks.forEach(x=>{const b=basket.find(y=>y.id===x.p.id);if(b)b.qty=Math.min(x.p.qty,b.qty+x.take);else basket.push({id:x.p.id,qty:x.take});n+=x.take}));store.set('mh-basket',basket);renderBasket();matchDeck();render(false);toast(`${n} card${n===1?'':'s'} added to your basket`);openDrawer(true);return}
  if(t.id==='deckCopyMissing'&&deckState.result){const txt=deckState.result.rows.filter(r=>!r.skippedBasic&&r.got<r.w.qty).map(r=>`${r.w.qty-r.got} ${r.w.name}`).join('\n');toast(await copy(txt)?'Missing cards copied':'Copy was blocked');return}
  if(t.id==='printSheet'){try{if(IN_APP&&window.ManaHoardApp.print)window.ManaHoardApp.print(document.querySelector('.sheet h2')?.textContent||'ManaHoard');else window.print()}catch{toast('Use your browser’s Print option to save it as a PDF')}return}
  if(t.id==='addCol'){S.settings.collections.push(colNorm({name:'New collection',hue:Math.floor(Math.random()*360)}));markDirty();render(false);const all=document.querySelectorAll('.colcard');all[all.length-1]?.scrollIntoView({block:'center'});return}
  if(t.dataset.colmove){const id=t.closest('[data-col]').dataset.col,a=S.settings.collections,i=a.findIndex(c=>c.id===id),j=i+(+t.dataset.colmove);if(j>=0&&j<a.length){[a[i],a[j]]=[a[j],a[i]];markDirty();render(false)}return}
  if(t.hasAttribute('data-coldel')){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again to remove';return}const id=t.closest('[data-col]').dataset.col;S.settings.collections=S.settings.collections.filter(c=>c.id!==id);markDirty();render(false);return}
  if(t.dataset.invadd){const p=S.items.find(x=>x.id===t.dataset.invadd);if(p){const ex=inv.lines.find(l=>l.id===p.id);if(ex)ex.qty=Math.min(ex.qty+1,Math.max(1,p.qty));else inv.lines.push({id:p.id,name:p.name,set:p.set,num:p.num||'',cond:p.cond,finish:p.finish,qty:1,price:p.price});mgr.invq='';saveInv();render(false)}return}
  if(t.dataset.ilrm){inv.lines.splice(+t.dataset.ilrm,1);saveInv();render(false);return}
  if(t.id==='invEmail'){toast(await copy(invEmail())?'Invoice email copied — paste it into your email':'Copy was blocked');return}
  if(t.id==='invClear'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again to clear';return}inv={cust:'',email:'',addr:'',lines:[],post:0,note:''};saveInv();render(false);return}
  if(t.id==='invSold'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again: reduce stock and start MH-'+(+biz.next+1);return}
    inv.lines.forEach(l=>{const p=S.items.find(x=>x.id===l.id);if(p)p.qty=Math.max(0,p.qty-l.qty)});const done='MH-'+biz.next;biz.next=+biz.next+1;inv={cust:'',email:'',addr:'',lines:[],post:0,note:''};saveInv();markDirty();render(false);toast(`${done} done: stock reduced. Publish to update the shop.`);return}
  if(t.id==='copyReq'){toast(await copy(summary())?'Order summary copied':'Copy was blocked — select the basket text instead');return}
  // manager
  if(t.dataset.tab){mgr.tab=t.dataset.tab;if(t.tagName==='A'&&route()!=='manager')return;render(false);return}
  if(t.id==='sample'){$('#paste').value=SAMPLE_CSV;return}
  if(t.id==='parse'){const r=readImport($('#paste').value);if(!r)toast('Paste a CSV with a header row first');else if(r.error)toast(r.error);else{mgr.preview=r;render(false)}return}
  if(t.id==='discard'){mgr.preview=null;render(false);return}
  if(t.id==='commit'){const live=$('#golive').checked,cmd=$('#tagcmd').checked,gi=$('#getimg').checked;let added=0,merged=0;const idx=new Map(S.items.map(i=>[keyOf(i),i]));const now=Date.now();
    mgr.preview.rows.forEach((r,n)=>{const ex=idx.get(keyOf(r));if(ex){ex.qty+=r.qty;merged++}else{S.items.push({...r,id:uid(),cat:cmd?'Commander':'Singles',live,added:now+n});added++}});
    mgr.preview=null;mgr.tab='listings';mgr.filter=live?'all':'draft';markDirty();render(false);toast(`${added} new listings${merged?`, ${merged} topped up`:''}`);
    if(gi&&S.items.some(needsImg))runImages(S.items.filter(needsImg));return}
  if(t.id==='sfMissing'){runImages(S.items.filter(needsImg));return}
  if(t.id==='sfRetry'){S.items.forEach(i=>{if(i.imgMiss)delete i.imgMiss});runImages(S.items.filter(needsImg));return}
  if(t.id==='sfAll'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again to re-fetch every image';return}S.items.forEach(i=>{if(isCard(i)){delete i.img;delete i.imgL;delete i.imgMiss}});runImages(S.items.filter(needsImg));return}
  if(t.dataset.mf){mgr.filter=t.dataset.mf;mgr.shown=100;render(false);return}
  if(t.id==='mmore'){mgr.shown+=100;render(false);return}
  if(t.id==='publishAll'){let n=0;S.items.forEach(i=>{if(!i.live&&i.qty>0){i.live=true;n++}});markDirty();render(false);toast(`${n} listings are now live`);return}
  if(t.id==='repriceDrafts'){S.items.forEach(i=>{if(!i.live)i.price=priceFor(i)});markDirty();render(false);toast('Drafts re-priced');return}
  if(t.dataset.f==='live'){const i=S.items.find(x=>x.id===t.closest('tr').dataset.id);i.live=!i.live;t.setAttribute('aria-checked',i.live);markDirty();return}
  if(t.dataset.del){const i=S.items.findIndex(x=>x.id===t.dataset.del);if(i<0)return;const [gone]=S.items.splice(i,1);markDirty();render(false);
    const tEl=$('#toast');tEl.style.pointerEvents='auto';tEl.innerHTML=`${esc(gone.name)} removed <button class="linkbtn" style="color:var(--goldf);margin-left:8px" id="undo">Undo</button>`;tEl.classList.add('on');clearTimeout(tt);
    $('#undo').onclick=()=>{S.items.splice(i,0,gone);markDirty();render(false);tEl.classList.remove('on')};tt=setTimeout(()=>{tEl.classList.remove('on');tEl.style.pointerEvents='none'},6000);return}
  if(t.dataset.exp){const live=S.items.filter(i=>i.live&&i.qty>0);const q=v=>/[",\n]/.test(String(v))?`"${String(v).replace(/"/g,'""')}"`:String(v);
    const csv=t.dataset.exp==='cm'?['Name,Expansion,Set code,Collector number,Language,Condition,Foil,Quantity,Price (GBP)',...live.map(i=>[i.name,i.setName,i.set,i.num,(i.lang||'en').toUpperCase(),i.cond,isFoil(i.finish)?'Y':'',i.qty,(i.price/100).toFixed(2)].map(q).join(','))]
     :['Handle,Title,Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Variant SKU,Variant Inventory Qty,Variant Price,Variant Requires Shipping',...live.map(i=>{const h=(i.name+'-'+i.set+'-'+(i.num||'')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return [h,i.name,'ManaHoard',i.cat,[i.set,rk(i.rarity),i.finish].join(', '),'TRUE','Condition',`${CONDS[i.cond]} ${i.finish}`,i.id,i.qty,(i.price/100).toFixed(2),'TRUE'].map(q).join(',')})];
    const txt=csv.join('\n');$('#expout').innerHTML=`<div class="bar"><b>${live.length} rows</b><div class="row"><button class="btn sm" id="dlExp" data-name="${t.dataset.exp==='cm'?'cardmarket-stock.csv':'shopify-products.csv'}">Download CSV</button><button class="btn sm ghost" id="copyExp">Copy CSV</button></div></div><textarea readonly style="min-height:260px;font:13px/1.4 ui-monospace,monospace" id="exptxt"></textarea>`;$('#exptxt').value=txt;return}
  if(t.id==='copyExp'){const ok=await copy($('#exptxt').value);toast(ok?'CSV copied — paste into a .csv file or sheet':'Copy blocked — select the text and copy it');if(!ok)$('#exptxt').select();return}
  if(t.id==='ptApply'&&mgr.pt){const R=mgr.pt.report;S.items=mgr.pt.items;S.settings.pt.last=new Date().toISOString();const added=R.added.map(a=>a.id);mgr.pt=null;mgr.tab='publish';markDirty();render(false);
    toast(`Synced: ${R.changed.length} updated, ${R.added.length} new, ${R.soldOut.length} sold out — now publish`);const need=S.items.filter(i=>added.includes(i.id)&&needsImg(i));if(need.length)runImages(need);return}
  if(t.id==='ptDiscard'){mgr.pt=null;render(false);return}
  if(t.id==='dlExp'){download(t.dataset.name,$('#exptxt').value,'text/csv');return}
  if(t.id==='dlStock'){const at=new Date().toISOString();download('stock.json',stockJSON(at),'application/json');S.basedOn=at;S.stale=false;save();toast('stock.json downloaded — upload it to data/ in your repo');return}
  if(t.id==='cpStock'){toast(await copy(stockJSON())?'JSON copied':'Copy was blocked');return}
  if(t.id==='clearDemo'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again to remove them';return}const n=S.items.length;S.items=S.items.filter(i=>!isDemoItem(i));save();render(false);toast(`${n-S.items.length} demo cards removed`);return}
  if(t.id==='resetWork'||t.id==='resetWork2'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Click again to confirm';return}S.items=structuredClone(PUB.items);S.settings=structuredClone(PUB.settings);S.basedOn=PUB.updated;S.stale=false;save();render(false);toast('Working copy reset to the live shop');return}
});
$('#scrim').addEventListener('click',()=>{openFilters(false);openDrawer(false)});
document.addEventListener('load',e=>{const t=e.target;if(t.classList&&t.classList.contains('cimg'))t.parentElement.classList.add('loaded')},true);
document.addEventListener('error',e=>{const t=e.target;if(t.classList&&(t.classList.contains('cimg')||t.classList.contains('thumb')))t.remove()},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('#drawer').classList.contains('open'))openDrawer(false);if($('#filters.open'))openFilters(false)});
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')$('#dlg').close()});
let qt;document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='bnote'){store.set('mh-note',t.value);return}
  if(t.id==='invq'){clearTimeout(qt);qt=setTimeout(()=>{mgr.invq=t.value;render(false);const m=$('#invq');m.focus();m.setSelectionRange(m.value.length,m.value.length)},250);return}
  if(t.classList.contains('pickq')){const q=t.value.toLowerCase();t.parentElement.querySelectorAll('.pick').forEach(r=>{r.hidden=!!q&&!r.dataset.n.includes(q)});return}
  if(t.classList.contains('hue')){t.style.setProperty('--hue',t.value);return}
  if(t.id==='fq'){clearTimeout(qt);qt=setTimeout(()=>{shop.q=t.value;shop.shown=48;renderResults()},150)}
  if(t.id==='mq'){clearTimeout(qt);qt=setTimeout(()=>{mgr.q=t.value;mgr.shown=100;render(false);const m=$('#mq');m.focus();m.setSelectionRange(m.value.length,m.value.length)},250)}});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='fcol'){shop.col=t.value;shop.shown=48;renderResults()}
  if(t.id==='deckpref'){deckState.pref=t.value;deckState.page=0;if(deckState.result){matchDeck();render(false)}}
  if(t.id==='deckbasics'){deckState.basics=t.checked;deckState.page=0;if(deckState.result){matchDeck();render(false)}}
  if(t.id==='fcond'){shop.cond=t.value;renderResults()}if(t.id==='flang'){shop.lang=t.value;renderResults()}if(t.id==='fmax'){shop.max=+t.value;renderResults()}if(t.id==='fset'){shop.set=t.value;renderResults()}if(t.id==='fsort'){shop.sort=t.value;renderResults()}if(t.id==='fstock'){shop.stock=t.checked;renderResults()}if(t.id==='fsale'){shop.sale=t.checked;renderResults()}
  if(t.dataset&&t.dataset.cf){colChange(t);return}
  if(t.dataset&&t.dataset.inv){const k=t.dataset.inv;inv[k]=k==='post'?Math.max(0,Math.round((parseFloat(t.value)||0)*100)):t.value;saveInv();if(k==='post')render(false);return}
  if(t.dataset&&t.dataset.biz){const k=t.dataset.biz;biz[k]=k==='next'?Math.max(1,parseInt(t.value,10)||1):t.value;saveInv();if(k==='next')render(false);return}
  if(t.dataset&&t.dataset.il){const l=inv.lines[+t.dataset.i];if(l){if(t.dataset.il==='qty')l.qty=Math.max(1,parseInt(t.value,10)||1);else l.price=Math.max(0,Math.round((parseFloat(t.value)||0)*100));saveInv();render(false)}return}
  if(t.id==='ptfile'&&t.files[0]){const r=PowerToolsSync.readPowerTools(await t.files[0].text());if(r.error){toast(r.error);return}mgr.pt=r;ptPreview();render(false);return}
  if(t.dataset.pt){const k=t.dataset.pt,o=S.settings.pt=S.settings.pt||structuredClone(DEFAULTS.pt);o[k]=t.type==='checkbox'?t.checked:k==='rate'?Math.max(0,parseFloat(t.value)||0):t.value;markDirty();if(mgr.pt){ptPreview();render(false)}return}
  if(t.id==='file'&&t.files[0]){const txt=await t.files[0].text();const r=readImport(txt);if(!r||r.error){toast(r?r.error:'That file looks empty');return}mgr.preview=r;render(false)}
  const tr=t.closest&&t.closest('tr[data-id]');if(tr&&t.dataset.f){const i=S.items.find(x=>x.id===tr.dataset.id);if(!i)return;
    if(t.dataset.f==='qty')i.qty=Math.max(0,parseInt(t.value,10)||0);if(t.dataset.f==='price')i.price=Math.max(0,Math.round((parseFloat(t.value)||0)*100));if(t.dataset.f==='was'){const w=Math.round((parseFloat(t.value)||0)*100);if(w>0)i.was=w;else delete i.was}if(t.dataset.f==='cond')i.cond=t.value;if(t.dataset.f==='cat')i.cat=t.value;if(t.dataset.f==='photo'){const v=t.value.trim();if(!v)delete i.photo;else if(photoUrl(v))i.photo=v;else{toast('Use a file in assets/products/ (e.g. assets/products/sleeves.jpg) or an https:// address');t.value=i.photo||'';return}}markDirty()}
  if(t.dataset.set){const k=t.dataset.set,v=parseFloat(t.value)||0,s=S.settings;
    if(k==='markup')s.markup=v;else if(k==='foil')s.foil=v;else if(k==='min')s.min=Math.round(v*100);else if(k.startsWith('floor_'))s.floor[k.slice(6)]=Math.round(v*100);else if(k.startsWith('cond_'))s.cond[k.slice(5)]=v;markDirty()}
});
document.addEventListener('submit',async e=>{if(e.target.id==='hsearch'){e.preventDefault();shop={...shop,q:$('#hq').value.trim(),cat:'All',shown:48};location.hash='shop';if(route()==='shop')render(true);return}if(e.target.id!=='cform')return;e.preventDefault();
  const m=`To: ${CONFIG.shopEmail}\nSubject: ${$('#ctype').value}\n\n${$('#cmsg').value}\n\n${$('#cname').value}\n${$('#cmail').value}`;
  $('#cstatus').textContent=(await copy(m))?`Message copied — paste it into an email to ${CONFIG.shopEmail}. Nothing has been sent yet.`:`Copy was blocked — please email ${CONFIG.shopEmail} directly.`});

/* ---------- boot ---------- */
const clean=a=>(Array.isArray(a)?a:[]).filter(x=>x&&x.id&&x.name).map(x=>({...x,qty:+x.qty||0,price:+x.price||0}));
async function boot(){
  try{const r=await fetch(CONFIG.stockFile,{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();
    PUB={items:clean(j.items),settings:{...structuredClone(DEFAULTS),...(j.settings||{})},updated:j.updated||null,ok:true};PUB.settings.pt={...structuredClone(DEFAULTS.pt),...((j.settings||{}).pt||{})};PUB.settings.collections=(Array.isArray((j.settings||{}).collections)?j.settings.collections:structuredClone(DEFAULTS.collections)).map(colNorm)}
  catch{PUB.ok=false;console.warn('Could not load',CONFIG.stockFile,'— showing sample stock. Serve the site over http(s), not file://.')}
  const w=(await idb.get('mh-work'))||store.get('mh-work',null);
  if(w&&Array.isArray(w.items)){S.items=clean(w.items);S.settings={...structuredClone(DEFAULTS),...(w.settings||{})};S.basedOn=w.basedOn||null;S.settings.pt={...structuredClone(DEFAULTS.pt),...(S.settings.pt||{})};
    S.stale=!!(PUB.ok&&PUB.updated&&(!S.basedOn||Date.parse(PUB.updated)>Date.parse(S.basedOn))&&unpublished())}
  else{S.items=structuredClone(PUB.items);S.settings=structuredClone(PUB.settings);S.basedOn=PUB.updated}
  S.settings.collections=(Array.isArray(S.settings.collections)?S.settings.collections:structuredClone(DEFAULTS.collections)).map(colNorm);
  S.loaded=true;render(false);renderBasket()}
{const msg=CONFIG.demoBanner??(CONFIG.checkoutUrl?'Secure checkout by Stripe: pay by card, Apple Pay or Google Pay.':'Orders are confirmed by email. No payment is taken on this site yet.');if(msg)$('#demo').textContent=msg;else $('#demo').remove()}
$('#femail').textContent=CONFIG.shopEmail;
try{const q=new URLSearchParams(location.search);if(q.get('paid')){paidSession=q.get('paid');paidFromApp=q.get('app')==='1';paidRef=store.get('mh-paying','')||store.get('mh-ref','')||'your order';basket=[];['mh-basket','mh-ref','mh-note','mh-paying'].forEach(k=>{try{localStorage.removeItem(k)}catch{}});history.replaceState(null,'',location.pathname+'#thanks')}}catch{}
if(!CONFIG.splash)document.getElementById("splash")?.remove();
render(false);renderBasket();boot();
if(paidFromApp&&!IN_APP&&/Android/i.test(navigator.userAgent))setTimeout(()=>{try{location.href=appReturnUrl()}catch{}},900);
}
