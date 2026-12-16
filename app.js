/* ===== CONFIG ===== */
const CFG={LIFF_ID:'2013203664-T6YI74D4',API:'https://script.google.com/macros/s/AKfycbyp4V70WDv3L7Z6tB3rc79TVqOzd7iP7cL1sfgXhnKeNYcIelhTsXGFY6FvNg53z_mg/exec'};
const readCart=()=>{try{const c=JSON.parse(localStorage.ld_cart||'[]');return Array.isArray(c)?c:[]}catch(_){return[]}};
const S={tab:'shop',cats:[],prods:[],cat:'all',q:'',shop:{},cart:readCart(),me:null,tok:null,orders:[],pos:null};
const $=s=>document.querySelector(s),baht=n=>'฿'+Number(n).toLocaleString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2600)};
const save=bump=>{localStorage.ld_cart=JSON.stringify(S.cart);const n=S.cart.reduce((a,i)=>a+i.qty,0),b=$('#badge');b.hidden=!n;b.textContent=n;if(bump){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}};
const ORD={NEW:['รอร้านรับออเดอร์','wait'],CONFIRMED:['ร้านรับออเดอร์แล้ว',''],ACCEPTED:['ร้านรับออเดอร์แล้ว',''],PREPARING:['กำลังทำเครื่องดื่ม',''],DELIVERING:['กำลังจัดส่ง',''],DONE:['สำเร็จ',''],COMPLETED:['สำเร็จ',''],CANCELLED:['ยกเลิก','bad']};
const PAY={UNPAID:'ชำระปลายทาง',PENDING:'รอโอนเงิน',VERIFYING:'แจ้งโอนแล้ว รอตรวจสอบ',PAID:'ชำระแล้ว'},PM={COD:'เงินสดปลายทาง',PROMPTPAY:'PromptPay'};
const ICON={shop:'<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',cart:'<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>',orders:'<path d="M7 3h10a1 1 0 011 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 011-1zM9 8h6M9 12h6"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'};
document.querySelectorAll('#nav button').forEach(b=>{b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[b.dataset.t]}</svg>`)});
async function api(action,data={}){ // text/plain หลีกเลี่ยง CORS preflight ของ GAS
  const r=await fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action,idToken:S.tok,data})});
  const j=await r.json();
  if(!j.success){
    if(/LINE Token|ไม่พบการเข้าสู่ระบบ/.test(j.error||'')){try{liff.logout()}catch(_){}liff.login({redirectUri:location.href});throw new Error('เซสชันหมดอายุ กำลังเข้าสู่ระบบใหม่…')}
    throw new Error(j.error||'เกิดข้อผิดพลาด')}
  return j.data}
const openExt=()=>liff.openWindow({url:location.origin+location.pathname,external:true});
function forceExternal(){
  $('#view').innerHTML=`<div class=page-h><h1>LOCAL DRINK</h1><p class=mut>กรุณาเปิดร้านในเบราว์เซอร์เพื่อสั่งซื้อ</p><button class=btn onclick="openExt()">เปิดในเบราว์เซอร์</button></div>`;
  try{openExt()}catch(_){}}
const skel=()=>`<div class="sk hero-sk"></div><div class=grid style="margin-top:24px">${'<div class="sk card"></div>'.repeat(4)}</div>`;
async function init(){
  if(needGate()){renderGate();setTimeout(()=>{if(needGate()&&!dip){gateWaited=true;renderGate()}},3000);return}
  document.body.classList.remove('gate');$('#view').innerHTML=skel();
  try{await liff.init({liffId:CFG.LIFF_ID,withLoginOnExternalBrowser:true});
    if(liff.isInClient()){forceExternal();return}
    if(!liff.isLoggedIn()){liff.login();return}
    S.tok=liff.getIDToken();
    const [m,c,p]=await Promise.all([api('login',{}),api('categories'),api('products')]);
    S.me=m.customer;S.shop=m.shop;S.cats=c;S.prods=p;save();go('shop');setInterval(()=>S.tab==='orders'&&!document.hidden&&loadOrders(true),20000);setTimeout(offerInstall,1500)
  }catch(e){$('#view').innerHTML=`<div class=page-h><h1>เข้าสู่ระบบไม่สำเร็จ</h1><p class=mut>${esc(e.message)}</p><button class=btn onclick="liff.login()">เข้าสู่ระบบด้วย LINE</button></div>`}}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
function go(t){S.tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const v=$('#view');v.classList.remove('in');void v.offsetWidth;v.classList.add('in');scrollTo(0,0);
  ({shop:()=>shop(),cart:()=>cart(),orders:()=>{orders();loadOrders()},me:()=>me()})[t]()}
/* ----- shop ----- */
const DEF={sizes:[{n:'M',add:0},{n:'L',add:10}],toppings:[{n:'ไข่มุก',add:10}]};
function pickCat(i){S.cat=[{CategoryID:'all'},...S.cats][i].CategoryID;document.querySelectorAll('.chip').forEach((c,k)=>c.classList.toggle('on',k===i));grid(true)}
function shop(){const open=S.shop.IsOpen!=='FALSE';
  $('#view').innerHTML=`<header class=hero><span class="status ${open?'':'off'}"><i></i>${open?'เปิดรับออเดอร์':'ร้านปิดอยู่'}</span><h1>${esc(S.shop.ShopName||'LOCAL DRINK')}</h1><p>${esc(S.shop.Welcome)}</p></header>
  <div class=search><input id=sq type=search placeholder="ค้นหาเมนู" aria-label="ค้นหาเมนู" value="${esc(S.q)}" oninput="S.q=this.value;grid()"></div>
  <div class=chips>${[{CategoryID:'all',CategoryName:'ทั้งหมด'},...S.cats].map((c,i)=>`<button class="chip ${S.cat===c.CategoryID?'on':''}" onclick="pickCat(${i})">${esc(c.CategoryName)}</button>`).join('')}</div>
  <div class=grid id=grid></div>`;grid(true)}
function grid(anim){const open=S.shop.IsOpen!=='FALSE',q=S.q.trim().toLowerCase(),g=$('#grid');if(!g)return;
  const l=S.prods.map((p,i)=>({p,i})).filter(({p})=>(S.cat==='all'||p.CategoryID===S.cat)&&(!q||(p.Name+' '+(p.Description||'')).toLowerCase().includes(q)));
  g.classList.toggle('enter',!!anim);
  g.innerHTML=l.map(({p,i},k)=>`<div class="card ${p.IsAvailable?'':'sold'}" style="--d:${Math.min(k,8)*45}ms" onclick="${p.IsAvailable&&open?`detail(${i})`:`toast('${p.IsAvailable?'ร้านปิดอยู่':'สินค้าหมด'}')`}"><div class=pic>${p.ImageURL?`<img src="${esc(p.ImageURL)}" loading=lazy alt="${esc(p.Name)}" onerror="this.outerHTML='<div class=ph>🧋</div>'">`:'<div class=ph>🧋</div>'}${p.IsAvailable?'':'<em class=soldtag>หมด</em>'}</div><b>${esc(p.Name)}</b><div class=pr><span>${p.IsAvailable?baht(p.Price):'สินค้าหมด'}</span>${p.IsAvailable&&open?'<i class=plus>+</i>':''}</div></div>`).join('')||'<p class=empty>ไม่พบเมนูที่ค้นหา</p>'}
let D={i:0,q:1};
const val=n=>document.querySelector(`input[name=${n}]:checked`)?.value||'';
function detail(i){const p=S.prods[i],o=p.Options||DEF;D={i,q:1};
  const seg=(n,arr,type='radio')=>`<div class=seg>${arr.map(([l,v,d])=>`<label><input type=${type} name=${n} value="${esc(v)}" ${d?'checked':''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const sw=['ไม่หวาน','หวาน 25%','หวาน 50%','หวาน 75%','หวาน 100%'],ice=['ไม่ใส่น้ำแข็ง','น้ำแข็งน้อย','น้ำแข็งปกติ'];
  sheet(`<h2>${esc(p.Name)}</h2><p class=mut>${esc(p.Description)}</p>
  <h3>ขนาด</h3>${seg('sz',o.sizes.map((s,k)=>[s.n+(+s.add?` +${+s.add}`:''),`${s.n}|${+s.add}`,k===0]))}
  <h3>ความหวาน</h3>${seg('sw',sw.map(s=>[s,s,s==='หวาน 50%']))}
  <h3>น้ำแข็ง</h3>${seg('ic',ice.map(s=>[s,s,s==='น้ำแข็งปกติ']))}
  ${(o.toppings||[]).length?`<h3>ท็อปปิ้ง</h3>${seg('tp',o.toppings.map(t=>[`${t.n} +${+t.add}`,`${t.n}|${+t.add}`,false]),'checkbox')}`:''}
  <h3>หมายเหตุ</h3><textarea id=nt rows=2 maxlength=200 placeholder="เช่น แยกน้ำแข็ง"></textarea>
  <div class=buy><div class=step><button onclick="dq(-1)" aria-label="ลดจำนวน">−</button><b id=qv>1</b><button onclick="dq(1)" aria-label="เพิ่มจำนวน">+</button></div><button class=btn id=add onclick="addCart(${i})"></button></div>`);
  $('#sheet').onchange=calc;calc()}
function unitOf(){const p=S.prods[D.i],sa=+val('sz').split('|')[1]||0,tp=[...document.querySelectorAll('input[name=tp]:checked')].reduce((a,c)=>a+(+c.value.split('|')[1]||0),0);return +p.Price+sa+tp}
function calc(){$('#qv').textContent=D.q;$('#add').textContent='เพิ่มลงตะกร้า · '+baht(unitOf()*D.q)}
function dq(d){D.q=Math.min(50,Math.max(1,D.q+d));calc()}
function addCart(i){const p=S.prods[i],tps=[...document.querySelectorAll('input[name=tp]:checked')].map(c=>c.value.split('|'));
  S.cart.push({pid:p.ProductID,name:p.Name,qty:D.q,opt:{size:val('sz').split('|')[0],sweet:val('sw'),ice:val('ic'),toppings:tps.map(t=>t[0])},note:$('#nt').value,unit:unitOf()});
  save(true);closeSheet();toast('เพิ่มลงตะกร้าแล้ว')}
/* ----- cart ----- */
const total=()=>S.cart.reduce((a,i)=>a+i.unit*i.qty,0);
function cart(){$('#view').innerHTML=`<div class=page-h><h1>ตะกร้า</h1></div>`+(S.cart.length?S.cart.map((i,x)=>`<div class=item id=ci${x}><b>${esc(i.name)}</b><br><small>${[i.opt.size,i.opt.sweet,i.opt.ice,...i.opt.toppings].map(esc).join(', ')}${i.note?`<br>หมายเหตุ: ${esc(i.note)}`:''}</small>
  <div class=row><span class=step><button onclick="qty(${x},-1)" aria-label="ลดจำนวน">−</button><b>${i.qty}</b><button onclick="qty(${x},1)" aria-label="เพิ่มจำนวน">+</button></span><b>${baht(i.unit*i.qty)}</b></div></div>`).join('')+`<div class="row total"><span>รวม</span><b>${baht(total())}</b></div><small>ค่าจัดส่งคำนวณตอนยืนยันสั่งซื้อ</small><button class=btn onclick="checkout()">ดำเนินการสั่งซื้อ</button>`:`<div class=emptyv><div class=big>🧋</div><p>ตะกร้ายังว่างอยู่<br>เลือกเมนูที่ชอบได้เลย</p><button class=btn onclick="go('shop')">ดูเมนู</button></div>`)}
function qty(x,d){const it=S.cart[x];if(!it)return;it.qty=Math.min(50,it.qty+d);if(it.qty<1){const el=$('#ci'+x);S.cart.splice(x,1);save();if(el){el.classList.add('out');setTimeout(cart,230)}else cart();return}save();cart()}
/* ----- checkout ----- */
let map,mk;
function checkout(){if(!S.cart.length)return;const c=S.me||{};S.pos=null;
  sheet(`<h2>จัดส่งที่ไหน</h2><p class=mut>ยอดสินค้า ${baht(total())} (ยังไม่รวมค่าส่ง)</p><div id=map></div><button class="btn ghost" style="margin-top:0" onclick="gps()">ใช้ตำแหน่งปัจจุบัน</button><p id=co class="mut center">แตะแผนที่เพื่อปักหมุด</p>
  <label class=f for=ph>เบอร์โทร</label><input id=ph type=tel inputmode=tel autocomplete=tel placeholder="08xxxxxxxx" value="${esc(c.Phone)}">
  <label class=f for=ad>ที่อยู่</label><input id=ad autocomplete=street-address placeholder="บ้านเลขที่ / รายละเอียดที่อยู่" value="${esc(c.Address)}">
  <label class=f for=lm>จุดสังเกต</label><input id=lm placeholder="เช่น หน้าเซเว่น" value="${esc(c.Landmark)}">
  <h3>ชำระเงิน</h3><div class=seg><label><input type=radio name=pm value=COD checked><span>เงินสดปลายทาง</span></label><label><input type=radio name=pm value=PROMPTPAY><span>PromptPay QR</span></label></div>
  <button class=btn id=go onclick="place()">ยืนยันสั่งซื้อ</button>`);
  const sh=[+S.shop.ShopLat||13.7563,+S.shop.ShopLng||100.5018];map=L.map('map').setView(sh,14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  map.on('click',e=>pin(e.latlng));setTimeout(()=>map&&map.invalidateSize(),350)} // กันแผนที่เทาเพราะ sheet กำลังเลื่อนขึ้น
function pin(ll){if(!map)return;if(mk)mk.setLatLng(ll);else{mk=L.marker(ll,{draggable:true}).addTo(map);mk.on('dragend',()=>pin(mk.getLatLng()))}S.pos=ll;$('#co').textContent=`ปักหมุดแล้ว ${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`}
function gps(){navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{const l={lat:p.coords.latitude,lng:p.coords.longitude};map.setView(l,16);pin(l)},()=>toast('ไม่อนุญาต GPS กรุณาปักหมุดเอง'),{enableHighAccuracy:true,timeout:10000}):toast('ไม่รองรับ GPS')}
async function place(){if(!S.pos)return toast('กรุณาปักหมุดก่อน');if(!$('#ph').value||!$('#ad').value)return toast('กรอกเบอร์โทรและที่อยู่');
  const b=$('#go');b.disabled=true;b.textContent='กำลังส่งออเดอร์…';S.key=S.key||crypto.randomUUID(); // Idempotency Key คงเดิมเมื่อลองส่งซ้ำ
  try{const o=await api('createOrder',{key:S.key,items:S.cart.map(i=>({pid:i.pid,qty:i.qty,opt:i.opt,note:i.note})),phone:$('#ph').value,address:$('#ad').value,landmark:$('#lm').value,lat:S.pos.lat,lng:S.pos.lng,payment:val('pm')});
    S.cart=[];S.key=null;save();S.me=Object.assign({},S.me,{Phone:$('#ph').value,Address:$('#ad').value,Landmark:$('#lm').value});
    closeSheet();const pp=o.PaymentMethod==='PROMPTPAY';
    sheet(`<div class=center><div class=ok><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>สั่งซื้อสำเร็จ</h2><p class=mut>เลขที่ ${esc(o.OrderID)}</p></div>
    <div class=box><div class=row><span>ค่าส่ง (ประมาณ ${esc(o.DistanceKm)} กม. แบบเส้นตรง)</span><b>${baht(o.DeliveryFee)}</b></div><div class="row total"><span>ยอดสุทธิ</span><b>${baht(o.Total)}</b></div></div>
    ${pp?`<div class=box><p>โอนเข้า PromptPay: <b>${esc(o.PromptPayId)}</b></p><p class=mut>โอน ${baht(o.Total)} (ตรวจชื่อบัญชีก่อนโอน)</p><button class="btn ghost" onclick="navigator.clipboard.writeText('${esc(o.PromptPayId)}').then(()=>toast('คัดลอกเลขแล้ว'))">คัดลอกเลข PromptPay</button><button class=btn onclick="notify('${esc(o.OrderID)}',this)">แจ้งว่าโอนเงินแล้ว</button></div>`:''}
    <button class="btn ${pp?'ghost':''}" onclick="closeSheet();go('orders')">ดูคำสั่งซื้อ</button>`)
  }catch(e){toast(e.message);b.disabled=false;b.textContent='ยืนยันสั่งซื้อ'}}
function notify(id,b){b.disabled=true;api('notifyPaid',{orderId:id}).then(()=>{toast('แจ้งโอนแล้ว');b.textContent='แจ้งโอนแล้ว รอร้านตรวจสอบ'}).catch(e=>{toast(e.message);b.disabled=false})}
/* ----- orders / me ----- */
function orders(){$('#view').innerHTML=`<div class=page-h><h1>คำสั่งซื้อ</h1></div><div id=ol>${'<div class="sk" style="height:92px;margin:10px 0"></div>'.repeat(3)}</div>`}
async function loadOrders(quiet){try{S.orders=await api('orders');const el=$('#ol');if(!el||S.tab!=='orders')return;
  el.innerHTML=S.orders.map(o=>{const [t,c]=ORD[o.OrderStatus]||[o.OrderStatus,''];return `<div class=ord><div class=row><b>${esc(o.OrderID)}</b><span class="pill ${c}">${esc(t)}</span></div><div class=row><span><small>${new Date(o.CreatedAt).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})}</small><br>${esc(PM[o.PaymentMethod]||o.PaymentMethod)}, ${esc(PAY[o.PaymentStatus]||o.PaymentStatus)}</span><b>${baht(o.Total)}</b></div></div>`}).join('')||`<div class=emptyv><div class=big>🧾</div><p>ยังไม่มีคำสั่งซื้อ</p><button class=btn onclick="go('shop')">สั่งเครื่องดื่มแก้วแรก</button></div>`}catch(e){if(!quiet)toast(e.message)}}
function me(){const c=S.me||{};$('#view').innerHTML=`<div class=page-h><h1>ฉัน</h1></div><div class="box row" style="justify-content:flex-start"><img class=avatar src="${esc(c.PictureURL)}" alt="" onerror="this.style.visibility='hidden'"><b style="font-size:18px">${esc(c.DisplayName)}</b></div>
  <h3>ข้อมูลจัดส่ง</h3><input id=p1 type=tel inputmode=tel placeholder="เบอร์โทร" aria-label="เบอร์โทร" value="${esc(c.Phone)}"><input id=p2 placeholder="ที่อยู่" aria-label="ที่อยู่" value="${esc(c.Address)}"><input id=p3 placeholder="จุดสังเกต" aria-label="จุดสังเกต" value="${esc(c.Landmark)}">
  <button class=btn onclick="saveMe()">บันทึก</button><button class="btn ghost" onclick="liff.logout();location.reload()">ออกจากระบบ</button>`}
async function saveMe(){try{S.me=await api('saveCustomer',{phone:$('#p1').value,address:$('#p2').value,landmark:$('#p3').value});toast('บันทึกแล้ว')}catch(e){toast(e.message)}}
/* ----- bottom sheet ----- */
function sheet(h){const s=$('#sheet');s.innerHTML=`<div role=dialog aria-modal=true><span class=grab></span><button class=x onclick="closeSheet()" aria-label="ปิด">✕</button>${h}</div>`;s.hidden=false;document.body.style.overflow='hidden';s.onclick=e=>{if(e.target===s)closeSheet()}}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.onchange=null;document.body.style.overflow='';if(map){map.remove();map=mk=null}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet()});
/* ===== PWA INSTALL ===== */
let dip=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||document.referrer.startsWith('android-app://');
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/android/i.test(navigator.userAgent),inLine=/\bLine\//i.test(navigator.userAgent);
const skipped=()=>{try{return sessionStorage.ld_skipgate==='1'}catch(_){return false}};
const needGate=()=>isAndroid&&!isStandalone()&&!inLine&&!skipped(); // Android + เบราว์เซอร์ธรรมดา = ต้องติดตั้งก่อน (ข้ามได้ถ้าเครื่องติดตั้งไม่ได้)
let gateWaited=false,installing=false;
function skipGate(){try{sessionStorage.ld_skipgate='1'}catch(_){}init()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;if(needGate())renderGate();else if(S.me)offerInstall()});
window.addEventListener('appinstalled',()=>{localStorage.ld_installed=1;hideInstall();if(needGate())renderGate()});
function renderGate(){document.body.classList.add('gate');
  const skip=`<button class="btn ghost" onclick="skipGate()">ใช้งานบนเบราว์เซอร์ไปก่อน</button>`;
  const body=dip?`<p>ติดตั้งแอปลงเครื่องก่อน เพื่อสั่งซื้อได้รวดเร็วจากหน้าจอโฮม</p><button class=btn onclick="doInstall()">ติดตั้งแอป</button>`
   :installing&&!localStorage.ld_installed?`<p>กำลังติดตั้ง… รอสักครู่ แล้วเปิด <b>LOCAL DRINK</b> จากลิ้นชักแอป</p><button class="btn ghost" onclick="location.reload()">หาแอปไม่เจอ ลองใหม่</button>${skip}`
   :localStorage.ld_installed?`<p>ติดตั้งแอปแล้ว กรุณาเปิด <b>LOCAL DRINK</b> จากไอคอนบนหน้าจอโฮมหรือในลิ้นชักแอป</p><button class="btn ghost" onclick="localStorage.removeItem('ld_installed');location.reload()">หาแอปไม่เจอ ลองติดตั้งใหม่</button>${skip}`
   :gateWaited?`<p>ถ้ายังไม่ได้ติดตั้ง: เปิดลิงก์นี้ด้วย Chrome แล้วกดเมนู <b>⋮</b> → <b>ติดตั้งแอป</b> (หรือ <b>เพิ่มไปยังหน้าจอหลัก</b>)</p><p>ถ้าติดตั้งแล้ว: เปิดจากไอคอน <b>LOCAL DRINK</b> บนหน้าจอโฮม</p>${skip}`
   :`<div class=sk style="height:60px"></div>`;
  $('#view').innerHTML=`<div class=page-h><h1>LOCAL DRINK</h1><div style="margin-top:12px">${body}</div></div>`}
function hideInstall(){const el=$('#pwa');if(el)el.hidden=true}
function skipInstall(){localStorage.ld_pwa_skip=Date.now()+7*864e5;hideInstall()} // เลื่อนถามใหม่ใน 7 วัน
async function doInstall(){if(!dip)return;dip.prompt();try{const r=await dip.userChoice;if(r.outcome==='accepted')installing=true}catch(_){}dip=null;hideInstall();if(needGate())renderGate()}
function offerInstall(){
  if(isStandalone()||localStorage.ld_installed||(+localStorage.ld_pwa_skip||0)>Date.now()||liff.isInClient())return;
  if(!dip&&!isIOS())return;
  let el=$('#pwa');if(!el){el=document.createElement('div');el.id='pwa';document.body.appendChild(el)}
  el.innerHTML=`<div><b>ติดตั้ง LOCAL DRINK ลงเครื่อง</b><p class=mut>สั่งง่ายขึ้นจากหน้าจอโฮม ไม่ต้องเปิดลิงก์ใหม่ทุกครั้ง</p>`+
   (dip?`<button class=btn onclick="doInstall()">ติดตั้งเลย</button>`:`<p>กดปุ่มแชร์ <b>⎙</b> ที่แถบเบราว์เซอร์ แล้วเลือก <b>"เพิ่มไปยังหน้าจอโฮม"</b></p>`)+
   `<button class="btn ghost" onclick="skipInstall()">ไว้ทีหลัง</button></div>`;
  el.hidden=false}
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
init();
