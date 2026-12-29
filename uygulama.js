"use strict";
{
const M=window.MOTOR,$=(s,k=document)=>k.querySelector(s),kok=$("#sahne"),alt=$("#alt");
let V=null,D=null,SES=null,db=null,saatFarki=0;
const GOMULU=document.documentElement.dataset.yer==="dis"&&!!window.OYNATICI; // yalnız kendi web adresinde: YouTube sayfanın içinde oynar
let oyn=null;const oynKapat=()=>{if(oyn){oyn.kapat();oyn=null}};
const simdi=()=>Date.now()+saatFarki;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SIMGE={cal:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/></svg>',
 kapat:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 tamam:'<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="var(--orman-yazi)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15l6 6L23 7"/></svg>'};

/* ---------- kayıt ---------- */
const ANAHTAR="komorebi.v1";
const yerelOku=()=>{try{return JSON.parse(localStorage.getItem(ANAHTAR)||"null")}catch(e){return null}};
let dbKirli=false,dbMesgul=false,dbHazir=false,dbSon=0;
function kaydet(){D.z=Math.max(D.z||0,simdi());try{localStorage.setItem(ANAHTAR,JSON.stringify(D))}catch(e){}dbKirli=true;}
async function dbYaz(zorla){
  if(!db||!dbHazir||!dbKirli||dbMesgul||(!zorla&&Date.now()-dbSon<9000))return;
  dbMesgul=true;dbKirli=false;dbSon=Date.now();
  try{await db.doc("ilerleme/durum").set({kayit:JSON.stringify(D),z:D.z})}catch(e){dbKirli=true}
  dbMesgul=false;}
setInterval(()=>dbYaz(),10000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")dbYaz(true);else donus();});
window.addEventListener("pageshow",()=>donus());
const ozet=()=>JSON.stringify([D.u,D.p,D.m,Object.keys(D.k).length,Object.keys(D.gunler).length]);
function buluttan(s){ // buluttaki kayıt geldi: kart kart birleştir. Önbellekten gelen boş cevaba güvenme.
  const taze=!(s.metadata&&s.metadata.fromCache);
  if(s.exists){let u=null;try{u=JSON.parse(s.data().kayit||"null")}catch(e){}
    if(u&&u.v){const once=ozet(),derste=location.hash==="#ders"&&D.acik,acik=D.acik,eskiZ=D.z,a=D.ayar;D=tamamla(M.birlestir(D,u));if(derste)D.acik=acik;if(eskiZ>=u.z)D.ayar=a;
      try{localStorage.setItem(ANAHTAR,JSON.stringify(D))}catch(e){}
      if(u.z<D.z)dbKirli=true;if(!derste&&once!==ozet())yonlendir();}}
  else if(taze&&Object.keys(D.k).length)dbKirli=true;
  if(taze&&!dbHazir){dbHazir=true;dbYaz(true);if(location.hash==="#ayarlar")ayarlar();}}
async function dbBaglan(){
  try{const c=window.claude;if(!c||!c.use)return;const n=await c.use("db");if(!n)return;db=n;db.doc("ilerleme/durum").onSnapshot(buluttan,()=>{dbHazir=false});}catch(e){db=null}}


/* ---------- ses ---------- */
let AC=null,calan=null;const paket={},cozulmus={};
function acAc(){if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A()}if(AC&&AC.state==="suspended")AC.resume();return AC;}
const paketAl=g=>paket[g]||(paket[g]=fetch("ses/"+g+".mp3?s=32").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(e=>{delete paket[g];throw e}));
async function sesHazir(a){const s=SES[a];if(!s)return null;if(cozulmus[a])return cozulmus[a];const b=await paketAl(s[0]);return cozulmus[a]=await acAc().decodeAudioData(b.slice(s[1],s[1]+s[2]));}
let calNo=0;
/* kayıtlı sesi olmayan söz: tarayıcının Japonca sesi okur */
const JV=()=>window.speechSynthesis?speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang)):[];
if(window.speechSynthesis)JV(); // liste geç dolar, baştan iste
const sus=()=>{if(calan)try{calan.stop()}catch(e){}if(window.speechSynthesis)speechSynthesis.cancel()};
async function konus(a,yavas,no){
  let v=JV();for(let i=0;!v.length&&i<10;i++){await new Promise(r=>setTimeout(r,150));v=JV()}
  if(no!==calNo)return;if(!v.length){duyur("Bu sözün sesi için sayfayı Chrome'da aç. Bu tarayıcıda Japonca ses yok.");return}
  sus();const k=new SpeechSynthesisUtterance(V.soz[a]);k.lang="ja-JP";k.voice=v[0];k.rate=yavas?.6:.9;
  k.onstart=()=>{window.__calinan=a+(yavas?"_y":"")};k.onerror=e=>{if(no===calNo&&!/interrupted|canceled/.test(e.error))duyur("Ses okunamadı. İnternet bağlantını kontrol edip yeniden dokun.")};window.__soz=k;speechSynthesis.speak(k);}
async function cal(a,yavas){
  if(!a)return;const no=++calNo;try{acAc();const y=yavas||D.ayar.hiz==="yavas";if(!SES[a]&&V.soz&&V.soz[a])return await konus(a,y,no);const ad=y&&SES[a+"_y"]?a+"_y":a;const b=await sesHazir(ad);if(!b||no!==calNo)return;
    sus();const s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start();calan=s;window.__calinan=ad;}
  catch(e){if(no===calNo)duyur("Ses yüklenemedi. İnternet bağlantını kontrol edip yeniden dokun.");}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-cal]");if(b){e.preventDefault();e.stopPropagation();cal(b.dataset.cal,b.dataset.yavas==="1");}});
let duyZ=0;function duyur(t){const d=$("#duyuru");d.textContent=t;clearTimeout(duyZ);duyZ=setTimeout(()=>d.textContent="",4200);}

/* ---------- yazım ---------- */
function hece(h,sinif="",ac){ // [[kana,okunuş],...]
  const mod=D.ayar.okunus;
  return `<span class="hece jp ${sinif}" lang="ja">`+h.map(([k,o])=>{const giz=!ac&&(mod==="gizli"||(mod==="azalt"&&M.harfBilinir(D,k)));
    return `<span>${esc(k)}<span class="o${giz?" gizli":""}" lang="tr">${esc(o)}</span></span>`}).join("")+`</span>`;}
document.addEventListener("click",e=>{const h=e.target.closest(".hece");if(h&&!e.target.closest("button,a")){h.querySelectorAll(".o.gizli").forEach(x=>x.classList.remove("gizli"))}});
function cumleHtml(ps,gloss){return `<div class="cumle" style="justify-content:center">`+ps.map(p=>`<div class="p${p.ek?" ek":""}">${hece(p.h,"orta")}${gloss&&p.g?`<span class="g">${esc(p.g)}</span>`:""}</div>`).join("")+`</div>`;}
const klip=(c,s="")=>c?`<div class="klip ${s}"><video src="klip/${c}.mp4" poster="klip/${c}.jpg" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video></div>`:"";
const azHareket=matchMedia("(prefers-reduced-motion:reduce)");
function videolar(){kok.querySelectorAll("video").forEach(v=>{v.muted=true;if(azHareket.matches||D.ayar.hareket==="yok"){v.removeAttribute("autoplay");v.pause();return}const p=v.play();if(p)p.catch(()=>{})})}
const dk=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
const yt=(v,s)=>`https://www.youtube.com/watch?v=${v}&t=${s}s`;

/* kart bilgisi */
function kart(k){const t=k[0],id=k.slice(2);
  if(t==="w"){const w=V.kelime[id];return {h:w.h,tr:w.t,ip:w.n,c:w.c,kanji:w.j,ses:"w_"+id}}
  if(t==="c"){const c=V.cumle[id];return {ps:c.p,h:c.p.flatMap(p=>p.h),tr:c.t,ses:"c_"+id,u:c.u}}
  if(t==="h"){const x=V.harf.find(y=>y.k===id);return {harf:id,o:x.o,ip:x.n,ses:"h_"+id}}
  if(t==="t"){const x=V.katakana.find(y=>y.k===id);return {harf:id,o:x.o,ip:x.n,ses:"h_"+hira(id)}}
  if(t==="j"){const x=V.kanji.find(y=>y.k===id);return {harf:id,o:x.o,tr:x.a,ip:x.n,ses:kanjiSes(id)}}}
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
function kanjiSes(k){const e=Object.entries(V.kelime).find(([,w])=>w.j===k);return e?"w_"+e[0]:"j_"+k}

/* ---------- ana ekran ---------- */
let kurulan=null; // ana ekranda hazırlanan oturum
function siradaki(){
  const ms=simdi();const a=D.acik;
  if(a&&a.gun===M.gunNo(ms)&&a.i<a.a.length&&!a.bitti)return a;
  if(a){D.acik=null}
  return M.oturumKur(D,V,ms,"");}
function dersAdi(o){if(o.tur==="ders"){const u=V.unite[o.u-1];return `${o.u}. ders: ${u.ad}`}if(o.tur==="yeniden")return `${o.u}. ders ${o.deneme?"deneme":"yeniden"}: ${V.unite[o.u-1].ad}`;if(o.tur==="mini")return "Harf oturumu";return "Tekrar turu";}
function siradakiAd(){return D.u>30?"Yeni harflere geç":D.p==="B"?`${D.u}. dersin ikinci yarısına geç`:`${D.u}. derse geç`}
function yeniDers(){D.acik=M.oturumKur(D,V,simdi(),"yeni");kaydet();if(location.hash==="#ders")dersGoster();else location.hash="ders"}
function ev(){
  kurulan=siradaki();const o=kurulan,suren=!!(D.acik&&D.acik===o&&o.i>0);
  const uNo=Math.min(D.u,30),U=V.unite[uNo-1],g=D.gunler[M.gunNo(simdi())],bugunYapti=!!(g&&g.o);
  let ustyazi="",baslik="",alt2="";
  const izl=o.a.find(x=>x.t==="izle");
  if(o.tur==="yeniden"||(o.tur==="ders"&&izl)){const R=V.unite[o.u-1],e=V.eser[V.sahne[R.s[0]].e]; // sözü burada göstermez, tahmin bozulmasın
    ustyazi=o.deneme?"Dersi deniyorsun, ilerlemen değişmez":o.tur==="yeniden"?"Dersi baştan yapıyorsun":"Önce izle, sonra öğren";baslik=`<h1>${esc(R.ad)}</h1>`;
    alt2=`${esc(e.ad)}, ${esc(e.tur)}. ${izl?"Sahneyi izle, ne olduğunu tahmin et. Sözü sonra öğreneceksin.":"Kısa bir sahneyle biter."}`;
  }else if(o.tur==="ders"){const s=V.sahne[U.s[0]],e=V.eser[s.e];
    ustyazi=o.p==="B"?"Dersin ikinci yarısı":o.u===30?"Son ders":"Bugün filmde yakala";
    baslik=o.u===30?`<h1>Bir kısa filmde on tanıdık an</h1>`:o.p==="B"?`<h1>${esc(U.ad)}</h1>`:`<div class="cumle">${s.p.map(p=>hece(p.h,"orta",1)).join("")}</div>`;
    alt2=o.u===30?"Itadakimasu, 25 dakikalık kısa film":o.p==="B"?`Yeni ek: ${esc(U.ek.a)}. Sonunda bir sahneyi ipuçsuz dinleyeceksin.`:`${esc(e.ad)}, ${esc(e.tur)}. ${esc(s.t)}`;
  }else if(o.tur==="mini"){const h=o.a.filter(x=>x.t==="tanis").map(x=>x.k.slice(2));ustyazi="Bugünün yeni harfleri";baslik=`<h1 class="jp" lang="ja">${h.join(" ")}</h1>`;alt2="Eski sözler ve eski bir sahneyle birlikte.";
  }else{baslik=`<h1>${o.neden==="borc"||o.neden==="isabet"?"Bugün eskileri sağlamlaştırıyoruz":bugunYapti?"Bugünlük yeni söz tamam":"Bugün tekrar günü"}</h1>`;
    alt2=o.neden==="gunluk"?"Yarın devam edersen sözler daha iyi oturur. Hızını aldıysan durma, sıradaki derse geç.":"Yeni söz yok. Öğrendiklerini biraz daha sık soracağım.";}
  const gecer=o.tur==="tekrar"&&o.neden==="gunluk"&&!M.bitti(D,V)&&!(D.acik===o&&o.i>0);
  const kac=`${M.kalan(o)} adım${D.acik===o&&o.i>0?" kaldı":""}`;
  if(o.tur==="ders"||o.tur==="yeniden")baslik=`<h1>${esc(dersAdi(o)).replace(/([^?!])$/,"$1.")} ${kac}</h1>`;else alt2+=` ${kac[0].toUpperCase()+kac.slice(1)}.`;
  kok.innerHTML=`<section class="ev"><img src="klip/acilis-fuji.jpg" alt=""><video src="klip/acilis-fuji-${innerWidth<820?"orta":"4k"}.mp4" muted loop playsinline aria-hidden="true" tabindex="-1"></video>
   <header><span>Komorebi Japonca</span><span>${gunSerisi()}</span></header>
   <div>${ustyazi?`<p>${ustyazi}</p>`:""}${baslik}<p class="k">${alt2}</p>${gecer?`<button class="dugme" id="gec2">${siradakiAd()}</button>`:""}<button class="dugme${gecer?" ikinci":""}" id="basla">${gecer?"Tekrar turu yap":suren?"Sürdür":bugunYapti&&o.tur!=="tekrar"?"Bir tur daha":"Başla"}</button></div></section>
   <section class="nasil">${Object.keys(D.k).length?"":`<h2>Her oturumda üç şey olur</h2><ol>
   <li><span class="jp" lang="ja">聞</span><div><h3>Dinle</h3><p>İki üç yeni söz, resmiyle ve sesiyle.</p></div></li>
   <li><span class="jp" lang="ja">思</span><div><h3>Hatırla</h3><p>Aynı söz birkaç kez, aralıklarla sorulur. Unuttuğun daha sık gelir.</p></div></li>
   <li><span class="jp" lang="ja">見</span><div><h3>Filmde yakala</h3><p>Öğrendiğin sözü bir Japon filminde ya da dizisinde, söylendiği saniyede duyarsın.</p></div></li></ol>`}
   <div><h2>Yol</h2><p class="k" style="margin-top:6px">İstediğin dersi açabilirsin. Sırası gelmemiş bir dersi açmak ilerlemeni değiştirmez.</p><div class="yol" style="margin-top:12px">${V.unite.map(u=>{const b=u.no<D.u,s=u.no===D.u;return `<div class="${s?"simdi":""}"><b>${u.no}</b><span>${esc(u.ad)}${s?`<small> sıradaki</small>`:""}</span><i>${(u.no===30?["A"]:["A","B"]).map((p,i)=>`<button class="yeni" data-ders="${u.no}" data-p="${p}" aria-label="${u.no}. ders${u.no===30?"":`, ${i+1}. yarı`}, aç">${u.no===30?"Aç":`${i+1}. yarı`}</button>`).join(" ")}</i></div>`}).join("")}
   <div class="${D.u>30?"simdi":""}"><b>+</b><span>Katakana ve 16 kanji</span><i>${D.u>30?`${D.m} / ${M.miniler(V).length}`:""}</i></div></div></div></section>`;
  kok.querySelectorAll("[data-ders]").forEach(b=>b.onclick=()=>{const y=M.yenidenDers(D,V,+b.dataset.ders,simdi(),b.dataset.p);if(!y)return;acAc();D.acik=y;kaydet();location.hash="ders"});
  if($("#gec2"))$("#gec2").onclick=()=>{acAc();yeniDers()};
  alt.hidden=false;$("#basla").onclick=()=>{acAc();if(D.acik!==kurulan){D.acik=kurulan;D.acik.i=0}kaydet();if(location.hash==="#ders")dersGoster();else location.hash="ders";};
  acilisDongu();videolar();}
/* açılış videosu orijinal dosyadır, yeniden kodlanmadı. Döngü başa dönerken alttaki ilk kareye yumuşakça geçer */
function acilisDongu(){const v=$(".ev video");if(!v)return;const f=()=>{const son=v.duration-v.currentTime<.9;if(son)v.classList.add("soluk");else if(v.currentTime<.6||!v.classList.contains("soluk"))v.classList.remove("soluk")};v.addEventListener("timeupdate",f);v.addEventListener("seeked",f)}
function gunSerisi(){let n=0,g=M.gunNo(simdi());for(const k in D.gunler)if(+k>g-7&&D.gunler[k].o)n++;return n?`Son 7 günde ${n} gün`:""}

/* ---------- ders akışı ---------- */
let cevapVerildi=false;
function dersGoster(){
  const o=D.acik;if(!o){location.hash="bugun";return}
  oynKapat();alt.hidden=true;$("#duyuru").textContent="";const s=o.a[o.i];cevapVerildi=false;window.scrollTo(0,0);
  const top=o.a.length-1,yuzde=Math.round(o.i/top*100);
  kok.innerHTML=`<section class="ders"><div class="ust"><button id="cik" aria-label="Oturumdan çık, kaldığın yer saklanır">${SIMGE.kapat}</button><div class="cubuk"><i style="width:${yuzde}%"></i></div><span>${s.t==="bitti"?"":M.kalan(o)+" adım kaldı"}</span>${o.tur==="yeniden"&&s.t!=="bitti"?`<button id="gec" class="gec">Geç</button>`:""}</div><div class="icerik" id="ic"></div><div class="ayak" id="ay"></div></section>`;
  if($("#gec"))$("#gec").onclick=ilerle;
  $("#cik").onclick=()=>{if(o.deneme)D.acik=o.bekle||null;kaydet();dbYaz(true);location.hash="bugun"};
  EKRAN[s.t](s,o,$("#ic"),$("#ay"));videolar();}
function ilerle(){const o=D.acik;if(!o)return;o.i++;kaydet();dersGoster();}
const devam=(ay,y="Devam")=>{ay.className="ayak";ay.innerHTML=`<button class="dugme" id="dv">${y}</button>`;$("#dv").onclick=ilerle;};

const EKRAN={
teaser(s,o,ic,ay){const x=V.sahne[s.id],e=V.eser[x.e];
  ic.classList.add("orta-dik");ic.innerHTML=`<div class="perde"><div class="ic"><p class="k">Bu oturumun sonunda bunu yakalayacaksın</p>${cumleHtml(x.p)}<p class="an">${esc(x.t)}</p><p class="k">${esc(e.ad)}, ${esc(e.tur)}</p><button class="dugme ince ikinci" data-cal="s_${s.id}">${SIMGE.cal} Dinle</button></div></div>`;
  devam(ay,"Hazırım");cal("s_"+s.id);},

izle(s,o,ic,ay){izleEkrani(s,o,ic,ay);},

tanis(s,o,ic,ay){const k=kart(s.k),t=s.k[0];
  if(t==="w"){const say=RAKAM[s.k.slice(2)];if(!k.c)ic.classList.add("orta-dik");ic.innerHTML=`${klip(k.c)}<div class="tan">${say?`<p class="rakam">${say}</p>`:""}${hece(k.h,"buyuk",1)}<p class="an">${esc(k.tr)}</p>${k.kanji?`<p class="k">Yazıda: <span class="jp" lang="ja" style="font-size:24px">${esc(k.kanji)}</span></p>`:""}
    <div class="cal"><button class="dugme ince" data-cal="${k.ses}">${SIMGE.cal} Dinle</button><button class="dugme ince ikinci" data-cal="${k.ses}" data-yavas="1">Yavaş</button></div>
    ${k.ip?`<details class="ip"><summary>Nasıl aklımda tutarım?</summary><p>${esc(k.ip)}</p></details>`:""}</div>`;devam(ay,"Sesli söyledim, devam");}
  else if(t==="c"){ic.classList.add("orta-dik");ic.innerHTML=`<div class="tan" style="gap:20px"><p class="k">Parçaların sırası Türkçeyle aynı. Kırmızı olanlar ek.</p>${cumleHtml(k.ps,1)}<p class="an">${esc(k.tr)}</p>
    <div class="cal"><button class="dugme ince" data-cal="${k.ses}">${SIMGE.cal} Dinle</button><button class="dugme ince ikinci" data-cal="${k.ses}" data-yavas="1">Yavaş</button></div></div>`;devam(ay,"Sesli söyledim, devam");}
  else{ic.classList.add("orta-dik");const ad={h:"Yeni harf",t:"Yeni katakana harfi",j:"Yeni kanji"}[t];
    ic.innerHTML=`<div class="tan"><p class="k">${ad}</p><span class="jp" lang="ja" style="font-size:150px;line-height:1">${esc(k.harf)}</span><p class="an">${esc(k.o)}${k.tr?` = ${esc(k.tr)}`:""}</p><p style="max-width:34ch">${esc(k.ip)}</p><button class="dugme ince" data-cal="${k.ses}">${SIMGE.cal} Dinle</button></div>`;devam(ay);}
  cal(k.ses);},

ek(s,o,ic,ay){const e=V.unite[s.u-1][s.iki?"ek2":"ek"];
  ic.innerHTML=`<div class="kopru"><span class="jp" lang="ja">${esc(e.b)}</span><p>${esc(e.a)}</p></div><p>${esc(e.m)}</p><div class="iki"><div><h3>Türkçeye benzer</h3><p>${esc(e.tutar)}</p></div><div><h3>Burada dikkat</h3><p>${esc(e.tutmaz)}</p></div></div>`;devam(ay,"Anladım");},

harfnot(s,o,ic,ay){const N={
  kalin:["゛","İki çizgi sesi yumuşatır","Türkçedeki kitap → kitabı yumuşaması gibi: sert ses yumuşar. Harfi yeniden öğrenmene gerek yok, köşesine iki çizgi gelir.",[["か","ka"],["が","ga"],["さ","sa"],["ざ","za"],["た","ta"],["だ","da"],["は","ha"],["ば","ba"]],"は harfine küçük bir yuvarlak gelirse ses p olur: ぱ = pa. し → じ = ci, つ → づ ve す → ず = zu diye okunur."],
  kucuk:["ゃゅょ","Küçük harf öncekine yapışır","き ve küçük ゃ birleşince kya olur. ち + ゃ = ça: お茶 (oça) böyle yazılır. じ + ょ = co: だいじょうぶ (daicoobu).",[["きゃ","kya"],["しょ","şo"],["ちゃ","ça"],["じょ","co"]],"Büyük yazılırsa iki ayrı hecedir: しよ = şi-yo. Küçükse tek hece: しょ = şo."],
  uzun:["っ","Küçük tsu sessizi ikiler","まって = matte. Türkçedeki \"etti\" gibi t üstünde kısa bir bekleme var. Kendi başına okunmaz.",[["まって","matte"],["いって","itte"],["おう","oo"],["えい","ee"]],"Uzun ünlüler ayrı yazılır: とう = too, えい = ee. Uzunluk anlamı değiştirir: おばさん (obasan) teyze, おばあさん (obaasan) nine."]}[s.n];
  if(s.n==="kalin"&&!o.deneme)D.not.kalin=1;
  ic.innerHTML=`<div class="kopru"><span class="jp" lang="ja">${N[0]}</span><p>${N[1]}</p></div><p>${N[2]}</p><div class="tablo" style="grid-template-columns:repeat(4,1fr)">${N[3].map(([a,b])=>`<button ${SES["h_"+a]?`data-cal="h_${a}"`:"disabled"}><span class="jp" lang="ja">${a}</span><small>${b}</small></button>`).join("")}</div><p class="ipkutu">${N[4]}</p>`;devam(ay,"Anladım");},

sor(s,o,ic,ay){SORU[s.b](s,o,ic,ay,kart(s.k));},

sahne(s,o,ic,ay){sahneEkrani(s,o,ic,ay);},

onan(s,o,ic,ay){s.g=s.g||{};
  ic.innerHTML=`<h2>Bir kısa filmde on tanıdık an</h2><p>Her satır filmi tam o andan birkaç saniye önce açar. Hepsini bugün izlemek zorunda değilsin, "Sahneler" bölümünde de duruyor.</p><div class="film">${V.on.map((x,i)=>`<a class="git" data-v="EtO-iZ7hesc" data-b="${x.b}" data-a="${x.a}" href="${yt("EtO-iZ7hesc",x.b)}" data-i="${i}"><span class="saat">${dk(x.a)}</span><span class="met">${hece(x.h)}<br><span class="k">${esc(x.t)}</span></span></a>`).join("")}</div>`;devam(ay,"Bitirdim");},

bitti(s,o,ic,ay){
  M.oturumBitir(D,V,o,simdi());kaydet();dbYaz(true);
  const ws=[...new Set(o.a.filter(x=>x.t==="tanis").map(x=>x.k))],son=D.u>30&&o.u===30&&o.tur!=="yeniden";
  ic.innerHTML=`${klip(V.unite[Math.max(0,Math.min(o.tur==="yeniden"?o.u:D.u,30)-1)].klip)}<h1>${son?"Otuz ders bitti":"Oturum tamam"}</h1><p>${son?"Artık filmlerde tanıdığın sözler var. Bundan sonra kısa oturumlarla katakana ve ilk kanjiler gelecek, eski sözler sorulmaya devam edecek.":o.deneme?"Bu bir denemeydi. İlerlemen değişmedi.":o.tur==="yeniden"?"Dersi baştan yaptın. Bu tur tekrar takvimini değiştirmez.":ws.length?"Bugün eklenenler. Yarın yeniden sorulacaklar.":"Eskileri tazeledin."}</p>
   <div>${ws.map(k=>{const x=kart(k);return `<div class="satir"><div class="met">${x.h?hece(x.h,"",1):`<span class="jp" lang="ja" style="font-size:30px">${esc(x.harf)}</span>`}<span class="k">${esc(x.h?x.tr:x.tr?x.o+" = "+x.tr:x.o)}</span></div><button class="ses" data-cal="${x.ses}" aria-label="Dinle">${SIMGE.cal}</button></div>`}).join("")}</div>`;
  // sıradaki: listeden açılan derste listedeki bir sonraki yarı, kendi dersindeyse gerçek sıra
  const yn=o.tur==="yeniden",su=o.p==="A"&&o.u<30?o.u:o.u+1,sp=o.p==="A"&&o.u<30?"B":"A",var2=yn?su<=30:!M.bitti(D,V);
  const gu=yn?su:D.u,gp=yn?sp:D.p,ad=gu>30?"yeni harfler":gu===30?"30. ders":`${gu}. ders, ${gp==="B"?2:1}. yarı`;
  ay.innerHTML=`${var2?`<button class="dugme" id="ysn">Sonraki ders<small>${ad}</small></button>`:""}<div class="sira"><button class="dugme${var2?" ikinci":""}" id="eve">Ana sayfa</button><button class="dugme ikinci" id="bir">${yn?"Baştan yap":"Tekrar turu"}</button></div>`;
  const ac=(u,p)=>{acAc();D.acik=M.yenidenDers(D,V,u,simdi(),p);kaydet();dersGoster()};
  if(var2)$("#ysn").onclick=()=>{if(yn&&(o.deneme||su!==D.u||sp!==D.p))ac(su,sp);else{acAc();yeniDers()}};
  $("#eve").onclick=()=>{location.hash="bugun"};$("#bir").onclick=()=>{if(yn)ac(o.u,o.p);else{acAc();D.acik=M.oturumKur(D,V,simdi(),"tekrar");kaydet();dersGoster()}};}
};

const RAKAM={ichi:1,ni:2,san:3,yon:4,go:5,juu:10};
/* ---- soru ekranları ---- */
function gorulenler(t,o){const a=new Set(Object.keys(D.k).filter(k=>k[0]===t));for(let i=0;i<=o.i;i++){const x=o.a[i];if(x.t==="tanis"&&x.k[0]===t)a.add(x.k)}if(t==="w"&&o.tur==="yeniden"&&o.p==="B")V.unite[o.u-1].k.slice(0,3).forEach(w=>a.add("w_"+w));return [...a];}
function celdirici(s,o,n,ayri){const t=s.k[0],bu=kart(s.k);let a=gorulenler(t,o).filter(k=>k!==s.k&&ayri(kart(k))!==ayri(bu));
  a=M.karistir(a,Math.random);if(t==="w"){const u=V.unite.find(x=>x.k.includes(s.k.slice(2)));a.sort((x,y)=>(u.k.includes(y.slice(2))?1:0)-(u.k.includes(x.slice(2))?1:0)+(Math.random()-.5)*.8)}
  const g=new Set(),r=[];for(const k of a){const d=ayri(kart(k));if(!g.has(d)){g.add(d);r.push(k)}if(r.length===n)break}return r;}
function sonuc(ok,s,o,ay,k,opt={}){
  if(cevapVerildi)return;cevapVerildi=true;const tekrar=M.cevapla(D,o,ok,simdi());kaydet();
  if(!opt.sessiz)cal(k.ses);
  const c=k.ps?cumleHtml(k.ps,1):k.h?hece(k.h,"orta",1):`<span class="jp" lang="ja" style="font-size:52px;line-height:1.1">${esc(k.harf)}</span>`;
  ay.className="ayak sonuc "+(ok?"dogru":"yanlis");
  const kisa=!!k.harf;
  ay.innerHTML=`<h2>${ok?SIMGE.tamam+(s.tekrar?"Şimdi oldu":"Doğru"):"Doğrusu bu"}</h2><div class="tan" style="gap:8px">${c}<p style="font-weight:650">${esc(kisa?(k.tr?k.o+" = "+k.tr:k.o):k.tr)}</p></div>${(!ok||opt.neden)&&k.ip?`<p class="k" style="color:var(--yazi)">${esc(k.ip)}</p>`:""}${!ok&&tekrar?`<p class="k">Birazdan yeniden soracağım.</p>`:""}
   <div class="sira"><button class="dugme ikinci" data-cal="${k.ses}" style="flex:0 0 92px" aria-label="Yeniden dinle">${SIMGE.cal}</button><button class="dugme" id="dv">Devam</button></div>`;
  $("#dv").onclick=ilerle;$("#dv").focus({preventScroll:true});ay.scrollIntoView({block:"end"});}
const ipucu=(s,k)=>s.ipucu&&k.ip?`<p class="ipkutu">${esc(k.ip)}</p>`:"";
const bilmem=(ay,s,o,k)=>{ay.innerHTML=`<button class="dugme ikinci" id="bil">Bilmiyorum, göster</button>`;$("#bil").onclick=()=>{kilit();sonuc(false,s,o,ay,k)}};
const kilit=()=>kok.querySelectorAll("#ic button:not([data-cal])").forEach(b=>b.disabled=true);
function secenekler(s,o,ic,ay,k,n,ayri,yaz,harf){
  const ds=celdirici(s,o,n,ayri),hep=M.karistir([s.k,...ds],Math.random);
  const div=document.createElement("div");div.className="sec"+(harf?" harf":"");
  hep.forEach(x=>{const b=document.createElement("button");b.innerHTML=yaz(kart(x));b.dataset.k=x;b.onclick=()=>{if(cevapVerildi)return;const ok=x===s.k;kilit();b.classList.add(ok?"d":"y");div.querySelector(`[data-k="${x===s.k?x:s.k}"]`).classList.add("d");sonuc(ok,s,o,ay,k)};div.append(b)});
  ic.append(div);bilmem(ay,s,o,k);}
const SORU={
dinleSec(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`<h2 style="text-align:center">Ne demek?</h2><button class="sesdugme" data-cal="${k.ses}" aria-label="Dinle">${SIMGE.cal.replace(/26/g,"46")}</button>${ipucu(s,k)}`;
  secenekler(s,o,ic,ay,k,3,x=>x.tr,x=>esc(x.tr));cal(k.ses);},
trSec(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`${klip(k.c,"kisa")}<h2 style="text-align:center">${esc(k.tr)}</h2><p class="k" style="text-align:center">Japoncası hangisi?</p>${ipucu(s,k)}`;
  secenekler(s,o,ic,ay,k,3,x=>x.h.map(y=>y[0]).join(""),x=>hece(x.h,"ufak",1));},
hece(s,o,ic,ay,k){ // heceleri dizerek kur
  const dogru=k.h.map(x=>x[0]);let fazla=[];
  if(!s.yeni&&!s.ipucu){const hav=gorulenler("w",o).filter(x=>x!==s.k).flatMap(x=>kart(x).h).filter(x=>!dogru.includes(x[0]));fazla=M.karistir(hav,Math.random).filter((x,i,a)=>a.findIndex(y=>y[0]===x[0])===i).slice(0,2)}
  dizme(s,o,ic,ay,k,k.h.map(x=>({y:x[0],a:x[1]})),fazla.map(x=>({y:x[0],a:x[1]})),`${klip(k.c,"kisa")}<h2 style="text-align:center">${esc(k.tr)}</h2><p class="k" style="text-align:center">Önce sesli söyle, sonra heceleri diz.</p>${ipucu(s,k)}`);},
diz(s,o,ic,ay,k){dizme(s,o,ic,ay,k,k.ps.map(p=>({y:p.h.map(x=>x[0]).join(""),a:p.h.map(x=>x[1]).join(""),ek:p.ek,g:p.g,h:p.h})),[],`<h2 style="text-align:center">${esc(k.tr)}</h2><p class="k" style="text-align:center">${s.kolay||s.ipucu?"Türkçe sırayla diz. Kutularda ipucu var.":"Türkçe sırayla diz. Ek, sözün arkasına gelir."}</p>`,s.kolay||s.ipucu);},
akil(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`${klip(k.c,"kisa")}<h2 style="text-align:center">${esc(k.tr)}</h2><p class="k" style="text-align:center">Japoncasını sesli söyle, sonra bak.</p>${ipucu(s,k)}`;bak(s,o,ic,ay,k);},
dinleAkil(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`<h2 style="text-align:center">Dinle. Ne demek?</h2><button class="sesdugme" data-cal="${k.ses}" aria-label="Dinle">${SIMGE.cal.replace(/26/g,"46")}</button><p class="k" style="text-align:center">Türkçesini sesli söyle, sonra bak.</p>${ipucu(s,k)}`;cal(k.ses);bak(s,o,ic,ay,k,1);},
ekSec(s,o,ic,ay,k){ // cümledeki eki seç: Türkçedeki -de/-i alışkanlığının yanılttığı yerler
  const eb=V.cumle[s.k.slice(2)].eb,EO={"を":"o","に":"ni","で":"de","が":"ga","の":"no","から":"kara"},kk=Object.assign({},k,{ip:eb.n});
  ic.classList.add("orta-dik");ic.innerHTML=`<h2 style="text-align:center">${esc(k.tr)}</h2><p class="k" style="text-align:center">Boşluğa hangi ek gelir?</p><div class="cumle" style="justify-content:center">${k.ps.map((p,i)=>i===eb.i?`<div class="p ek"><span class="hece jp orta" id="bos">＿</span></div>`:`<div class="p${p.ek?" ek":""}">${hece(p.h,"orta",1)}</div>`).join("")}</div>${ipucu(s,kk)}<div class="sec harf"></div>`;
  const div=$(".sec",ic),dogru=eb.s[0];
  M.karistir(eb.s.slice(),Math.random).forEach(e=>{const b=document.createElement("button");b.innerHTML=`<span class="jp" lang="ja">${esc(e)}</span> <small>${EO[e]}</small>`;b.dataset.e=e;
    b.onclick=()=>{if(cevapVerildi)return;const ok=e===dogru;kilit();b.classList.add(ok?"d":"y");div.querySelector(`[data-e="${dogru}"]`).classList.add("d");sonuc(ok,s,o,ay,kk,{neden:1})};div.append(b)});
  bilmem(ay,s,o,kk);},
dinleAnla(s,o,ic,ay,k){SORU.dinleAkil(s,o,ic,ay,k);},
harfSes(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`<p class="k" style="text-align:center">Nasıl okunur?</p><span class="jp" lang="ja" style="font-size:130px;line-height:1;text-align:center">${esc(k.harf)}</span>${ipucu(s,k)}`;secenekler(s,o,ic,ay,k,3,x=>x.o,x=>esc(x.o),1);},
sesHarf(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`<p class="k" style="text-align:center">Hangi harf? Okunuşu: <b style="color:var(--yazi);font-size:20px">${esc(k.o)}</b></p><button class="sesdugme" data-cal="${k.ses}" aria-label="Dinle">${SIMGE.cal.replace(/26/g,"46")}</button>${ipucu(s,k)}`;secenekler(s,o,ic,ay,k,3,x=>x.o,x=>`<span class="jp" lang="ja">${esc(x.harf)}</span>`,1);cal(k.ses);},
kanji(s,o,ic,ay,k){ic.classList.add("orta-dik");ic.innerHTML=`<p class="k" style="text-align:center">Ne demek?</p><span class="jp" lang="ja" style="font-size:130px;line-height:1;text-align:center">${esc(k.harf)}</span>${ipucu(s,k)}`;secenekler(s,o,ic,ay,k,3,x=>x.tr,x=>esc(x.tr),1);}
};
function bak(s,o,ic,ay,k,tersi){ay.innerHTML=`<button class="dugme" id="gos">Söyledim, göster</button>`;
  $("#gos").onclick=()=>{cal(k.ses);const p=document.createElement("div");p.className="tan ipkutu";p.innerHTML=`${k.ps?cumleHtml(k.ps,1):hece(k.h,"buyuk",1)}<p class="an">${esc(k.tr)}</p>`;ic.append(p);p.scrollIntoView({block:"nearest"});
   ay.innerHTML=`<p style="text-align:center;font-weight:650">Bildin mi?</p><div class="sira"><button class="dugme ikinci" id="h">Bilemedim</button><button class="dugme" id="e">Bildim</button></div>`;
   const f=ok=>{M.cevapla(D,o,ok,simdi());kaydet();ilerle()};$("#h").onclick=()=>f(false);$("#e").onclick=()=>f(true);$("#e").focus({preventScroll:true});};}
function dizme(s,o,ic,ay,k,dogru,fazla,bas,ipli){
  ic.classList.add("orta-dik");ic.innerHTML=bas+`<div class="yuva" aria-label="Kurduğun söz"></div><div class="tas"></div>`;
  const yuva=$(".yuva",ic),tas=$(".tas",ic);let hep=[...dogru,...fazla].map((x,i)=>({...x,i}));
  let kar=hep.slice(),say=0;do{M.karistir(kar,Math.random)}while(dogru.length>1&&++say<9&&kar.filter(x=>x.i<dogru.length).every((x,i)=>x.i===i));
  const secim=[];
  const yaz=x=>{const giz=D.ayar.okunus==="gizli"||(D.ayar.okunus==="azalt"&&(x.h?x.h.every(q=>M.harfBilinir(D,q[0])):M.harfBilinir(D,x.y)));return `<span class="jp" lang="ja">${esc(x.y)}</span><small>${giz?"·":esc(x.a)}</small>`};
  function ciz(){
    yuva.innerHTML="";dogru.forEach((d,i)=>{const x=secim[i];if(x){const b=document.createElement("button");b.className=x.ek?"ek":"";b.innerHTML=yaz(x);b.setAttribute("aria-label",x.a+", geri al");b.onclick=()=>{if(cevapVerildi)return;secim.splice(i,1);ciz()};yuva.append(b)}else{const y=document.createElement("span");y.textContent=ipli&&d.g?d.g:"";yuva.append(y)}});
    tas.innerHTML="";kar.forEach(x=>{const b=document.createElement("button");b.className=x.ek?"ek":"";b.innerHTML=yaz(x);b.disabled=secim.includes(x);b.onclick=()=>{if(cevapVerildi||secim.length>=dogru.length)return;secim.push(x);ciz();if(secim.length===dogru.length)bitir()};tas.append(b)});}
  function bitir(){const ok=secim.every((x,i)=>x.y===dogru[i].y);kilit();sonuc(ok,s,o,ay,k)}
  ciz();bilmem(ay,s,o,k);}

/* ---- film sahnesi ---- */
function oyuncuHtml(ids){return ids.map(i=>{const y=V.oyuncu[i];return `<div class="oyuncu"><p><b>${esc(y.ad)}</b>${y.j?` <span class="jp" lang="ja">${esc(y.j)}</span>`:""}</p><p class="k">${esc(y.n)}</p>${y.d.length?`<p class="k">Adında doğa var: ${y.d.map(d=>`<span class="jp" lang="ja">${esc(d[0])}</span> <em>${esc(d[1])}</em> ${esc(d[2])}`).join(", ")}.</p>`:""}</div>`}).join("")}
function sahneEkrani(s,o,ic,ay){
  const id=s.simdi||s.id,x=V.sahne[id],e=V.eser[x.e],ac=s.ip||s.sonra||s.gorundu;
  ic.innerHTML=`<div class="perde"><div class="ic"><p class="k">${s.eski?"Eski bir sahne, yeniden":s.ikinci?"Başta izlediğin sahne. Şimdi anlayarak izle":s.ip?"Şimdi filmde yakala":"Bu dersin sözlerinden biri, ipuçsuz"}</p>
    ${ac?`${cumleHtml(x.p)}<p class="an">${esc(x.t)}</p>`:`<h2>Hangi tanıdık sözü duyacaksın?</h2><p class="k">Önce dinle, dönünce bakarsın.</p>`}
    <p class="k">${esc(e.ad)}, ${esc(e.tur)}. ${esc(x.g)}</p>
    ${GOMULU?`<button class="dugme torii" id="oyn">Sahneyi oynat</button>`:`<a class="dugme torii" id="git" href="${yt(x.v,x.b)}">Sahneyi aç, söz <span class="saat">${dk(x.a)}</span> anında</a>`}</div></div>
   ${s.sonra?"":GOMULU?`<p class="k">Söz ${dk(x.a)} anında geçiyor, sahne biraz öncesinden başlar. Reklam çıkarsa bitmesini bekle.</p>`:`<p class="k">YouTube'da açılır. Reklam çıkarsa bitmesini bekle, sahne ${dk(x.b)} anından başlar. İzleyip buraya dön.</p>`}
   ${ac&&x.kb?`<div class="soyle"><p class="k">Filmdeki söz samimi. Sen böyle söyle:</p>${hece(x.kb.h,"ufak",1)}<p>${esc(x.kb.t)}</p><button class="dugme ince ikinci" data-cal="n_${id}" style="justify-self:start">${SIMGE.cal} Dinle</button></div>`:""}
   ${ac&&x.oy.length?`<div>${oyuncuHtml(x.oy)}</div>`:""}`;
  if($("#git"))$("#git").onclick=()=>{s.gitti=1;kaydet();dbYaz(true)};
  if($("#oyn"))$("#oyn").onclick=()=>icOynat(s,o,ic,ay,id,x);
  if(s.sonra)devam(ay);
  else if(s.gitti)soruSor(s,o,ic,ay,id);
  else{ay.innerHTML=`<button class="dugme ikinci" id="gec">Şimdi değil, geç</button>`;$("#gec").onclick=ilerle;}}
function altyazi(v){return ["i2UEIUI3XRI","8yEZmofGxwI"].includes(v)?"tr":""}
function icOynat(s,o,ic,ay,id,x){ // gömülü oynatıcı: sahne öncesinden başlar, sözden birkaç saniye sonra durur
  sus();calNo++;
  oynKapat();const p=$(".perde",ic),yazi=$(".ic",p).cloneNode(true);yazi.querySelectorAll("button,.k").forEach(e=>e.remove());yazi.className="yakala";p.classList.add("sinema");p.innerHTML=`<div class="ekran"></div>`;p.after(yazi);
  p.insertAdjacentHTML("afterend",`<div class="kumanda"><button class="dugme ince ikinci" id="ybas">Baştan</button><button class="dugme ince ikinci" id="ygeri">10 sn geri</button><button class="dugme ince ikinci" id="yyav" aria-pressed="false">Yavaş</button></div>`);
  let yav=false;
  $("#ybas").onclick=()=>oyn&&oyn.bastan();$("#ygeri").onclick=()=>oyn&&oyn.geri(10);
  $("#yyav").onclick=e=>{yav=!yav;oyn&&oyn.hiz(yav?.75:1);e.currentTarget.setAttribute("aria-pressed",yav);e.currentTarget.textContent=yav?"Normal hız":"Yavaş"};
  const sor=()=>{if($("#e"))return;s.gitti=1;kaydet();soruSor(s,o,ic,ay,id)};
  ay.innerHTML=`<button class="dugme ikinci" id="gec">Şimdi değil, geç</button>`;$("#gec").onclick=ilerle;
  oyn=window.OYNATICI.ac($(".ekran",ic),{v:x.v,b:x.b,a:x.a,son:x.a+6,alt:altyazi(x.v)},(ad)=>{
    if(ad==="soz")sor();
    if(ad==="hata"){oynKapat();$(".kumanda",ic).remove();p.classList.remove("sinema");p.innerHTML=`<div class="ic"><p>Bu video burada açılmadı.</p><a class="dugme torii" id="git" href="${yt(x.v,x.b)}" target="_blank" rel="noopener">YouTube'da aç</a></div>`;$("#git").onclick=()=>{s.gitti=1;kaydet();sor()};sor();}
  });}
/* ---- önce izle: söz öğretilmeden sahne oynar, anlam durumdan tahmin edilir. Puan ve takvim etkilenmez. ---- */
function izleEkrani(s,o,ic,ay){
  const x=V.sahne[s.id],e=V.eser[x.e],b=V.bag[s.id];
  if(s.cvp){izleSonuc(s,ic,ay,x,b);return}
  const sor=()=>{if($("#izs"))return;const d=document.createElement("div");d.id="izs";d.className="izs";d.innerHTML=`<h2>${esc(b.s)}</h2><div class="sec"></div>`;
    M.karistir(b.c.slice(),Math.random).forEach(c=>{const t=document.createElement("button");t.textContent=c;t.onclick=()=>{s.cvp=c;kaydet();oynKapat();izleEkrani(s,o,ic,ay);window.scrollTo(0,0)};$(".sec",d).append(t)});
    ay.innerHTML="";ic.append(d);d.scrollIntoView({block:"nearest"});};
  const yazili=not=>{oynKapat();ic.innerHTML=`<div class="perde"><div class="ic"><p class="k">${not}</p><p>${esc(b.d)}</p><button class="dugme ince ikinci" data-cal="s_${s.id}">${SIMGE.cal} Sözü dinle</button></div></div>`;sor();};
  ic.innerHTML=`<div class="perde"><div class="ic"><p class="k">Önce izle, sonra öğren</p><h2>Ne dediklerini bilmen gerekmiyor</h2><p>Yüzlere, sese ve ortama bak. Ne olduğunu tahmin et.</p><p class="k">${esc(e.ad)}, ${esc(e.tur)}</p>${GOMULU?`<button class="dugme torii" id="oyn">Sahneyi oynat</button>`:`<a class="dugme torii" id="git" href="${yt(x.v,x.b)}">Sahneyi aç</a>`}</div></div>`;
  ay.className="ayak";ay.innerHTML=`<button class="dugme ikinci" id="vsz">Videosuz devam et</button>`;$("#vsz").onclick=()=>yazili("Sahnede olan şu");
  if($("#git"))$("#git").onclick=()=>{s.gitti=1;kaydet();dbYaz(true);sor()};
  if(s.gitti)sor();
  if($("#oyn"))$("#oyn").onclick=()=>{sus();calNo++;oynKapat();const p=$(".perde",ic);p.classList.add("sinema");p.innerHTML=`<div class="ekran"></div>`;
    p.insertAdjacentHTML("afterend",`<div class="kumanda"><button class="dugme ince ikinci" id="ybas">Baştan izle</button></div>`);$("#ybas").onclick=()=>oyn&&oyn.bastan();
    oyn=window.OYNATICI.ac($(".ekran",ic),{v:x.v,b:x.b,a:x.a,son:x.a+4,alt:""},ad=>{if(ad==="soz")sor();if(ad==="hata")yazili("Video burada açılmadı. Sahnede olan şu")});};}
function izleSonuc(s,ic,ay,x,b){const ok=s.cvp===b.c[0];
  ic.innerHTML=`<div class="perde"><div class="ic"><p class="k">${ok?"Doğru tahmin":"Öyle de sanılabilir. Doğrusu:"}</p><h2>${esc(b.c[0])}</h2>${cumleHtml(x.p)}<p class="an">${esc(x.t)}</p><button class="dugme ince ikinci" data-cal="s_${s.id}">${SIMGE.cal} Dinle</button></div></div><p>${esc(b.n)}</p><p class="k">Dersin sonunda aynı sahneyi yeniden izleyeceksin.</p>`;
  devam(ay,"Şimdi öğrenelim");cal("s_"+s.id);}
function soruSor(s,o,ic,ay,id){
  ay.innerHTML=`<p style="text-align:center;font-weight:650">Sözü duydun mu?</p><div class="sira"><button class="dugme" id="e">Duydum</button><button class="dugme ikinci" id="h">Duymadım</button></div><button class="dugme ikinci ince" style="width:100%" id="a">Video açılmadı</button>`;
  const yaz=d=>{if(!o.deneme)D.sahne[id]={e:d,z:simdi()};s.sonra=1;kaydet();dersGoster()};
  $("#e").onclick=()=>yaz(1);
  $("#h").onclick=()=>{if(!o.deneme)D.sahne[id]={e:0,z:simdi()};s.gitti=0;s.gorundu=1;kaydet();dersGoster();duyur("Bir kez daha dene. Videoda 10 saniye geri sarabilirsin.")};
  if(oyn)$("#h").onclick=()=>{if(!o.deneme)D.sahne[id]={e:0,z:simdi()};oyn.bastan();duyur("Baştan oynuyor. İstersen yavaşlat.")};
  $("#a").onclick=()=>{const u=V.unite.find(q=>q.s.includes(s.id)),l=u?u.s:[s.id],y=l[(l.indexOf(id)+1)%l.length];s.gitti=0;
    if(y!==id&&!s.denendi){s.simdi=y;s.denendi=1;kaydet();dersGoster();duyur("Bu ders için başka bir sahne seçtim.")}else{kaydet();ilerle()}};}
function donus(){if(D&&location.hash==="#ders"&&D.acik){const s=D.acik.a[D.acik.i];if(s&&s.t==="sahne"&&s.gitti&&!s.sonra&&!$("#a")&&!oyn)dersGoster()}}

/* listeden oynatma (yalnız kendi adresinde): bağlantıya dokununca oynatıcı satırın altında açılır */
document.addEventListener("click",e=>{const a=e.target.closest("a[data-v]");if(!a||!GOMULU||e.ctrlKey||e.metaKey)return;e.preventDefault();
  const v=a.dataset.v,b=+a.dataset.b,an=+a.dataset.a;const var1=$(".liste-oyn");oynKapat();if(var1){const ayni=var1.dataset.k===v+b;var1.remove();if(ayni)return}
  const d=document.createElement("div");d.className="liste-oyn";d.dataset.k=v+b;d.innerHTML=`<div class="ekran"></div><div class="kumanda"><button class="dugme ince ikinci" data-y="bas">Baştan</button><button class="dugme ince ikinci" data-y="geri">10 sn geri</button><button class="dugme ince ikinci" data-y="kap">Kapat</button></div>`;
  const ray=a.closest(".ray");(ray||a).after(d);
  d.onclick=q=>{const y=q.target.closest("[data-y]");if(!y)return;if(y.dataset.y==="kap"){oynKapat();d.remove()}else if(oyn)y.dataset.y==="bas"?oyn.bastan():oyn.geri(10)};
  oyn=window.OYNATICI.ac($(".ekran",d),{v,b,a:an,son:0,alt:altyazi(v)},ad=>{if(ad==="hata"){oynKapat();d.innerHTML=`<p>Bu video burada açılmadı. <a href="${yt(v,b)}" target="_blank" rel="noopener">YouTube'da aç</a></p>`}});
  d.scrollIntoView({block:"nearest"});});
/* ---------- Sahneler ---------- */
const acikUnite=no=>no<D.u||(no===D.u&&D.p==="B");
function filmler(){
  alt.hidden=false;const gor=[],say={};V.unite.forEach(u=>{if(acikUnite(u.no)||(u.no===1))u.s.forEach(id=>{if(!gor.includes(id)&&id!=="s30")gor.push(id)})});
  const g={};gor.forEach(id=>{const e=V.sahne[id].e;(g[e]=g[e]||[]).push(id)});
  const oy=[...new Set(gor.flatMap(id=>V.sahne[id].oy))];
  kok.innerHTML=`<div class="sayfa"><header style="display:grid;gap:8px"><h1>Sahneler</h1><p class="k">Her satır, sözün söylendiği andan birkaç saniye önce ${GOMULU?"oynamaya başlar":"açılır"}. ${D.u<=30?"Ders ilerledikçe yeni sahneler eklenir.":""}</p></header>
  ${D.u>30?`<section class="film"><h2>On tanıdık an</h2><p class="k">Itadakimasu, kısa film</p>${V.on.map(x=>`<a class="git" data-v="EtO-iZ7hesc" data-b="${x.b}" data-a="${x.a}" href="${yt("EtO-iZ7hesc",x.b)}"><span class="saat">${dk(x.a)}</span><span class="met">${hece(x.h)}<br><span class="k">${esc(x.t)}</span></span></a>`).join("")}</section>`:""}
  ${Object.entries(g).map(([e,ids])=>`<section class="film"><h2>${esc(V.eser[e].ad)} <span class="jp" lang="ja" style="font-size:18px">${V.eser[e].j!==V.eser[e].ad?esc(V.eser[e].j):""}</span></h2><p class="k">${esc(V.eser[e].bilgi)}</p>${ids.map(id=>{const x=V.sahne[id];return `<a class="git" data-v="${x.v}" data-b="${x.b}" data-a="${x.a}" href="${yt(x.v,x.b)}"><span class="saat">${dk(x.a)}</span><span class="met">${hece(x.p.flatMap(p=>p.h))}<br><span class="k">${esc(x.t)}</span></span></a>`}).join("")}<p class="k">Kanal: ${esc(V.eser[e].kanal)}</p></section>`).join("")}
  <section><h2>Japonya'nın doğası</h2><p class="k">Resmî tanıtım filmleri. Öğrendiğin doğa sözlerini görüntüde ara.</p><div class="ray">${V.doga.map(d=>`<a data-v="${d.v}" data-b="0" data-a="0" href="${yt(d.v,0)}"><img src="klip/${({"Fuji Dağı":"35468486","Yakuşima adası":"37211825","Hokkaido'da kış":"36221537"})[d.ad]}.jpg" alt="" loading="lazy"><b>${esc(d.ad)}</b><span class="k">${esc(d.a)}</span><span class="k">${d.k.filter(w=>acikUnite(V.unite.find(u=>u.k.includes(w)).no)).map(w=>V.kelime[w].h.map(h=>h[1]).join("")+": "+V.kelime[w].t.split(",")[0]).join(" · ")}</span></a>`).join("")}</div></section>
  ${oy.length?`<section><h2>Tanıdığın oyuncular</h2><p class="k">Japon soyadlarının çoğu doğadan gelir.</p><div>${oyuncuHtml(oy)}</div></section>`:""}</div>`;}

/* ---------- Defter ---------- */
let sekme="kelime";
function defter(){
  alt.hidden=false;const S=[["kelime","Kelimeler"],["harf","Harfler"],["ek","Ekler"]];
  let g="";
  if(sekme==="kelime"){const us=V.unite.filter(u=>u.k.some(w=>D.k["w_"+w])).reverse();
    g=us.length?us.map(u=>`<section><h2>${esc(u.ad)}</h2><div>${[...u.k.map(w=>"w_"+w),...u.c.map(c=>"c_"+c)].filter(k=>D.k[k]).map(k=>{const x=kart(k),b=D.k[k].b;return `<div class="satir"><button class="ses" data-cal="${x.ses}" aria-label="Dinle">${SIMGE.cal}</button><div class="met">${hece(x.h)}<span class="k">${esc(x.tr)}${x.kanji?` · <span class="jp" lang="ja">${esc(x.kanji)}</span>`:""}</span></div><span class="guc" title="Hatırlama gücü" role="img" aria-label="Hatırlama gücü ${b} / 7"><i style="width:${Math.max(8,b/7*100)}%"></i></span></div>`}).join("")}</div></section>`).join(""):`<p>Öğrendiğin her söz sesiyle birlikte burada birikecek. İlk oturumdan sonra üç söz burada olacak.</p>`;}
  if(sekme==="harf"){const sat=["あいうえお","かきくけこ","さしすせそ","たちつてと","なにぬねの","はひふへほ","まみむめも","や ゆ よ","らりるれろ","わ   を","ん    "];
    const tab=(sf,t)=>`<div class="tablo">${sat.flatMap(r=>[...r]).map(c=>{if(c===" ")return "<i></i>";const h=t==="h"?c:String.fromCharCode(c.charCodeAt(0)+96),x=sf.find(y=>y.k===h),d=D.k[t+"_"+h];return `<button class="${d?(d.b>=2?"bil":""):"yok"}" data-cal="h_${c}" data-harf="${t}_${h}"><span class="jp" lang="ja">${h}</span><small>${esc(x.o)}</small></button>`}).join("")}</div>`;
    g=`<section><h2>Hiragana</h2><p class="k">Harfe dokun, sesini ve ipucunu gör. Yeşil olanlar yerleşti, çerçeveliler henüz gelmedi.</p><div id="hip" class="ipkutu">あ gibi bir harfe dokun.</div>${tab(V.harf,"h")}</section>
     ${D.u>30?`<section><h2>Katakana</h2><p class="k">Yabancı sözler bununla yazılır: トルコ, コロッケ.</p>${tab(V.katakana,"t")}</section><section><h2>Kanji</h2><div>${V.kanji.filter(x=>D.k["j_"+x.k]).map(x=>`<div class="satir"><span class="jp" lang="ja" style="font-size:38px">${x.k}</span><div class="met"><b>${esc(x.o)}, ${esc(x.a)}</b><span class="k">${esc(x.n)}</span></div><button class="ses" data-cal="${kanjiSes(x.k)}" aria-label="Dinle">${SIMGE.cal}</button></div>`).join("")||`<p class="k">İlk kanjiler birkaç oturum sonra gelecek.</p>`}</div></section>`:""}
     <section><h2>Okunuş nasıl yazıldı?</h2><p>Harfler Türkçedeki gibi okunur: ş, ç, c, y. <b>aa, ee, oo</b> iki vuruş sürer. <b>w</b> dudaklar yuvarlanmadan, v ile u arası söylenir. <b>r</b> tek vuruştur. <b>ts</b> iki sesi birden söyle: "tsunami". <b>des</b> ve <b>-mas</b> sonunda çok hafif bir u daha vardır, çoğu zaman duyulmaz.</p></section>`;}
  if(sekme==="ek"){const l=V.unite.filter(u=>u.ek&&u.no<D.u).flatMap(u=>u.ek2?[{ek:u.ek},{ek:u.ek2}]:[u]);g=l.length?l.reverse().map(u=>`<section><h2><span class="jp" lang="ja">${esc(u.ek.b)}</span> ${esc(u.ek.a)}</h2><p>${esc(u.ek.m)}</p><p><b>Benzer:</b> ${esc(u.ek.tutar)}</p><p><b>Dikkat:</b> ${esc(u.ek.tutmaz)}</p></section>`).join(""):`<p>Ekler her dersin ikinci oturumunda gelir. Gördüğün ekler burada birikir.</p>`;}
  kok.innerHTML=`<div class="sayfa"><h1>Defter</h1><div class="sekme">${S.map(([a,b])=>`<button data-s="${a}" aria-pressed="${a===sekme}">${b}</button>`).join("")}</div>${g}</div>`;
  kok.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{sekme=b.dataset.s;defter()});
  kok.querySelectorAll("[data-harf]").forEach(b=>b.addEventListener("click",()=>{const x=kart(b.dataset.harf);$("#hip").innerHTML=`<span class="jp" lang="ja" style="font-size:26px">${esc(x.harf)}</span> <b>${esc(x.o)}</b>. ${esc(x.ip)}`}));}

/* ---------- Ayarlar ---------- */
function ayarlar(){alt.hidden=false;const A=D.ayar;
  const grup=(ad,baslik,se)=>`<fieldset><legend>${baslik}</legend><div class="sekme">${se.map(([v,t])=>`<button data-a="${ad}" data-v="${v}" aria-pressed="${A[ad]===v}">${t}</button>`).join("")}</div></fieldset>`;
  kok.innerHTML=`<div class="sayfa"><h1>Ayarlar</h1>${grup("hiz","Konuşma hızı",[["normal","Normal"],["yavas","Yavaş"]])}
  ${grup("okunus","Türkçe harfle okunuş",[["azalt","Harfi öğrendikçe gizle"],["hep","Hep göster"],["gizli","Hep gizle"]])}
  ${grup("hareket","Arka plan görüntüsü",[["var","Oynasın"],["yok","Dursun"]])}
  <section><h2>Kayıt</h2><p>${dbHazir?"İlerlemen hesabında saklanıyor. Aynı bağlantıyı telefonda ya da bilgisayarda açınca kaldığın yerden sürer.":GOMULU?"İlerlemen bu tarayıcıda saklanıyor. Başka bir cihazda sürdürmek için taşıma bağlantısını o cihazda aç, iki kayıt birleşir.":"İlerlemen şu an bu tarayıcıda saklanıyor. Hesap kaydı bağlanınca başka cihazda da sürer."}</p>
  ${GOMULU?`<button class="dugme ikinci" id="tasi">Taşıma bağlantısını kopyala</button>`:window.YENI_ADRES?`<a class="dugme" id="yeni" href="${esc(window.YENI_ADRES)}">İlerlememle yeni adrese geç</a>`:""}
  <div class="sira"><button class="dugme ikinci" id="yed">Yedek kodunu kopyala</button></div><label for="kod" class="k">Yedek kodunu geri yüklemek için buraya yapıştır</label><textarea id="kod" spellcheck="false"></textarea><button class="dugme ikinci" id="yuk2">Geri yükle</button></section>
  <section><h2>Baştan başla</h2><p class="k">Bütün ilerlemeyi siler. Önce yedek kodunu al.</p><button class="dugme ikinci" id="sil">Her şeyi sıfırla</button></section>
  <section><h2>Kaynaklar</h2><p class="k">Film ve dizi sahneleri yapımcıların ya da yayıncıların kendi YouTube kanallarındadır, ${GOMULU?"YouTube'un kendi oynatıcısıyla oynar":"buradan yalnızca bağlantı verilir"}. Açılış manzarası ve bazı kelime görüntüleri Pixabay: hakemee955, kuma36o, u_lk7g4h70qs, SilenceBoyV_4, TuneZoro, SYG_Anime, Kmeel_com, Altez. Doğa ve şehir görüntüleri Pexels, çekenler: ${esc([...new Set(kullanilanKlip().map(c=>V.klipYazar[c]).filter(Boolean))].join(", "))}. Yazı tipleri: Klee One ve Hanken Grotesk (SIL OFL). Sesler VOICEVOX ile üretildi, yapay sestir. VOICEVOX:四国めたん (kadın), VOICEVOX:青山龍星 (erkek). Gerçek konuşmayı film sahnelerinde duyarsın.</p></section></div>`;
  kok.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{D.ayar[b.dataset.a]=b.dataset.v;kaydet();ayarlar()});
  if($("#tasi"))$("#tasi").onclick=async()=>{const t=location.href.split("#")[0]+"#"+await tasimaKodu();try{await navigator.clipboard.writeText(t);duyur("Bağlantı kopyalandı. Öteki cihazda aç.")}catch(e){$("#kod").value=t;$("#kod").select();duyur("Bağlantı aşağıdaki kutuda, oradan kopyala.")}};
  if($("#yeni"))tasimaKodu().then(k=>{const a=$("#yeni");if(a)a.href=window.YENI_ADRES+"#"+k});
  $("#yed").onclick=async()=>{const t=JSON.stringify(D);$("#kod").value=t;try{await navigator.clipboard.writeText(t);duyur("Yedek kodu kopyalandı.")}catch(e){$("#kod").select();duyur("Kod aşağıdaki kutuda. Oradan kopyalayabilirsin.")}};
  $("#yuk2").onclick=()=>{try{const y=JSON.parse($("#kod").value);if(!y||y.v!==1||!y.k)throw 0;D=tamamla(y);D.z=simdi();kaydet();dbYaz(true);location.hash="bugun";setTimeout(()=>duyur("Yedek yüklendi."),80)}catch(e){duyur("Bu kod okunamadı. Tamamını yapıştırdığından emin ol.")}};
  let emin=0;$("#sil").onclick=e=>{if(!emin){emin=1;e.target.textContent="Emin misin? Silmek için yeniden dokun";return}const a=D.ayar;D=tamamla(M.bosDurum());D.ayar=a;D.sifir=simdi();kaydet();dbYaz(true);location.hash="bugun"};}
function kullanilanKlip(){return [...new Set([...Object.values(V.kelime).map(w=>w.c),...V.unite.map(u=>u.klip),"35468486","37211825","36221537"].filter(Boolean))]}

/* ---------- ilerleme taşıma ---------- */
// İlerleme bağlantının # kısmına yazılır; bu kısım hiçbir sunucuya gitmez.
const b64=u=>{let t="";for(const c of u)t+=String.fromCharCode(c);return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const ub64=t=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function sik(t,geri){const c=geri?new DecompressionStream("deflate-raw"):new CompressionStream("deflate-raw");return new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(c)).arrayBuffer())}
async function tasimaKodu(){const d=Object.assign({},D,{acik:null}),t=new TextEncoder().encode(JSON.stringify(d));return "tasi-"+(window.CompressionStream?"s"+b64(await sik(t)):"d"+b64(t))}
async function tasimaOku(h){const u=ub64(h.slice(6)),t=h[5]==="s"?await sik(u,true):u,d=JSON.parse(new TextDecoder().decode(t));if(!d||d.v!==1||!d.k)throw 0;return d}

/* ---------- açılış ---------- */
function yonlendir(){oynKapat();if(location.hash!=="#ders")$("#duyuru").textContent="";const h=location.hash.slice(1);
  if(h!=="ders")sus();calNo++;
  if(h==="ders"&&D.acik&&!D.acik.bitti)dersGoster();else if(h==="filmler")filmler();else if(h==="defter")defter();else if(h==="ayarlar")ayarlar();else ev();
  const e=h==="ders"?"":["filmler","defter","ayarlar"].includes(h)?h:"bugun";alt.querySelectorAll("a").forEach(a=>a.getAttribute("href")==="#"+e?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  document.body.style.paddingBottom="0";if(h!=="ders")window.scrollTo(0,0);}
function tamamla(d){const b=M.bosDurum();for(const k in b)if(d[k]===undefined)d[k]=b[k];d.ayar=Object.assign({hiz:"normal",okunus:"azalt",hareket:"var"},d.ayar||{});return d;}
async function basla(tasinan){
  try{[V,SES]=await Promise.all(["veri.json?s=32","ses/dizin.json?s=32"].map(u=>fetch(u,{cache:"no-cache"}).then(r=>{if(!r.ok)throw 0;return r.json()})))}
  catch(e){$("#yuk").innerHTML=`Dosyalar yüklenemedi. <button class="dugme ince" id="yen">Yeniden dene</button>`;$("#yen").onclick=()=>location.reload();return}
  if(Array.isArray(V))V=V[0];if(Array.isArray(SES))SES=SES[0];
  D=tamamla(M.birlestir(yerelOku()||{},(tasinan&&tasinan.d)||{})||M.bosDurum());
  if(location.hash.startsWith("#tasi-")){const h=location.hash.slice(1);history.replaceState(null,"","#bugun");
    try{const g=await tasimaOku(h),n=Object.keys(g.k).length;D=tamamla(M.birlestir(D,g));kaydet();setTimeout(()=>duyur(n?`İlerlemen taşındı: ${n} kart.`:"Taşınacak ilerleme yoktu."),400)}catch(e){setTimeout(()=>duyur("Taşıma bağlantısı okunamadı. Bağlantının tamamını açtığından emin ol."),400)}}
  {const a=D.acik;if(a&&a.i===0&&a.a[0]&&a.a[0].t==="teaser"&&V.bag&&V.bag[a.a[0].id])D.acik=null} // eski açılışla kurulmuş ama başlanmamış ders
  if(location.hash==="#ders"&&!D.acik)history.replaceState(null,"","#bugun");
  window.addEventListener("hashchange",yonlendir);yonlendir();dbBaglan();}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({d:D}));
if(hot&&hot.ready)hot.ready(basla);else basla(hot&&hot.data);
window.__test={durum:()=>D,ilerletSaat:g=>{saatFarki+=g*864e5},saat:()=>simdi(),kaydet:()=>kaydet(),yaz:d=>{D=tamamla(d);kaydet();yonlendir()},dbVar:()=>!!db};
}
