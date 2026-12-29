/* Aralıklı tekrar motoru. Sayfadan bağımsız: yalnızca durum nesnesi üzerinde çalışır. */
(function(root){
"use strict";
var MERDIVEN=[1,2,4,8,16,32,64,120];
var ENFAZLA_TEKRAR=12, BORC_SINIRI=20, GUNLUK_YENI=2, ISABET_SINIRI=0.6;

function bosDurum(){return {v:1,k:{},u:1,p:"A",m:0,gunler:{},cevap:[],sahne:{},not:{},acik:null,z:0};}
function gunNo(ms){var d=new Date(ms-3*3600e3);return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);} // gün gece 03:00'te döner

function miniler(V){ // 30. üniteden sonra: 3 katakana çifti, 1 kanji çifti
  if(V._mini)return V._mini;var a=[],b=[],r=[],i;
  for(i=0;i<V.katakana.length;i+=2)a.push(V.katakana.slice(i,i+2).map(function(x){return "t_"+x.k;}));
  for(i=0;i<V.kanji.length;i+=2)b.push(V.kanji.slice(i,i+2).map(function(x){return "j_"+x.k;}));
  while(a.length||b.length){for(i=0;i<3&&a.length;i++)r.push(a.shift());if(b.length)r.push(b.shift());}
  V._mini=r;return r;}

function tur(k){return k.charAt(0);}
function vadesi(D,gun){var a=[];for(var k in D.k)if(D.k[k].d<=gun)a.push(k);
  a.sort(function(x,y){var p=D.k[x],q=D.k[y];return (p.b-q.b)||(p.d-q.d)||(x<y?-1:1);});return a;}
function isabet(D,gun){var n=0,o=0;D.cevap.forEach(function(c){if(c[0]>gun-3){n++;o+=c[1];}});return {n:n,oran:n?o/n:1};}
function yeniOlur(D,gun){var g=D.gunler[gun]||{y:0},i=isabet(D,gun);
  if(vadesi(D,gun).length>BORC_SINIRI)return "borc";
  if(i.n>=10&&i.oran<ISABET_SINIRI)return "isabet";
  if((g.y||0)>=GUNLUK_YENI)return "gunluk";
  return "";}
function bitti(D,V){return D.u>30&&D.m>=miniler(V).length;}

// tekrar kartı için soru biçimi: seçenekli soru yok, hatırlamaya dayalı
function bicim(k,c,V){var n=c.s||0,eb=V&&tur(k)==="c"&&V.cumle[k.slice(2)]&&V.cumle[k.slice(2)].eb;
  switch(tur(k)){
    case "w":return c.b<2?(n%3===2?"dinleAkil":"hece"):(n%3===0?"hece":n%3===1?"akil":"dinleAkil");
    case "c":if(eb)return ["ekSec","diz","dinleAnla"][n%3];return c.b<2?"diz":(n%2?"dinleAnla":"diz");
    case "h":case "t":return n%2?"sesHarf":"harfSes";
    case "j":return "kanji";}
}
function sor(k,b,x){var s={t:"sor",k:k,b:b};if(x)for(var i in x)s[i]=x[i];return s;}

function tanitim(yeni){ // yeni kelimeler: tanış, sonra eşit aralıklarla üç kez hatırla
  var a=yeni.map(function(k){return "w_"+k;}),r=[];
  var T=function(k){return {t:"tanis",k:k};},Y={yeni:1};
  var d=function(k){return sor(k,"dinleSec",Y);},s=function(k){return sor(k,"trSec",Y);},h=function(k){return sor(k,"hece",{yeni:1,son:1});};
  if(a.length===1)return [T(a[0]),d(a[0]),s(a[0]),h(a[0])];
  if(a.length===2)return [T(a[0]),T(a[1]),d(a[0]),d(a[1]),s(a[0]),s(a[1]),h(a[0]),h(a[1])];
  r=[T(a[0]),T(a[1]),d(a[0]),d(a[1]),T(a[2]),s(a[0]),d(a[2]),s(a[1]),h(a[0]),s(a[2]),h(a[1]),h(a[2])];
  if(a.length===4)r=r.concat([T(a[3]),d(a[3]),h(a[0]),s(a[3]),h(a[1]),h(a[3])].filter(function(x){return !(x.b==="hece"&&x.k!==a[3]);}));
  return r;}
function harfTanit(hs){var r=[],Y={yeni:1};hs.forEach(function(k){r.push({t:"tanis",k:k});});
  hs.forEach(function(k){r.push(sor(k,tur(k)==="j"?"kanji":"harfSes",Y));});
  hs.slice().reverse().forEach(function(k){r.push(sor(k,tur(k)==="j"?"kanji":"sesHarf",{yeni:1,son:1}));});return r;}
function serpistir(tek,yeni){ // tekrarların bir kısmı başa, kalanı yeni soruların arasına
  var bas=tek.slice(0,Math.ceil(tek.length*0.6)),kal=tek.slice(bas.length),r=bas.slice();
  yeni.forEach(function(x,i){r.push(x);if(i%3===2&&kal.length)r.push(kal.shift());});return r.concat(kal);}
function karistir(a,R){for(var i=a.length-1;i>0;i--){var j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}

function eskiSahne(D,V,R){var a=[];for(var i=1;i<Math.min(D.u,30);i++)V.unite[i-1].s.forEach(function(s){a.push(s);});
  if(!a.length)return null;
  a.sort(function(x,y){return ((D.sahne[x]||{}).z||0)-((D.sahne[y]||{}).z||0);});return a[Math.floor(R()*Math.min(4,a.length))];}

/* tur: "" = sıradaki ders, "tekrar" = yalnız tekrar turu */
function oturumKur(D,V,ms,istek,R){
  R=R||Math.random;var gun=gunNo(ms),neden=yeniOlur(D,gun),v=vadesi(D,gun),adim=[],o={gun:gun,ms:ms,i:0,ilk:{},hata:{},u:0,p:"",tur:"tekrar",neden:neden};
  if(istek==="yeni"&&neden==="gunluk")neden=o.neden=""; // kişi isterse günlük sınırı geçer
  var yeniVar=!neden&&istek!=="tekrar"&&!bitti(D,V);
  // yeni ders olan oturumda daha az tekrar
  var sinir=yeniVar?10:ENFAZLA_TEKRAR+2, sec=v.slice(0,sinir);
  if(!yeniVar&&sec.length<8){ // vade yoksa en zayıf kartlar: takvimi ilerletmez
    var ek=Object.keys(D.k).filter(function(k){return sec.indexOf(k)<0;}).sort(function(x,y){return D.k[x].b-D.k[y].b||(D.k[x].z||0)-(D.k[y].z||0);}).slice(0,8-sec.length);
    o.fazla=ek;sec=sec.concat(ek);}
  var tek=karistir(sec.slice(),R).map(function(k){return sor(k,bicim(k,D.k[k],V));});
  if(yeniVar&&D.u<=30){
    var U=V.unite[D.u-1];o.tur="ders";o.u=D.u;o.p=D.p;
    if(D.u===30){adim=tek.concat([{t:"onan"}]);}
    else if(D.p==="A"){
      var ilk=U.k.slice(0,3);
      var once=V.bag&&V.bag[U.s[0]],son={t:"sahne",id:U.s[0],ip:1};if(once)son.ikinci=1; // önce izle, sonra öğren
      adim=[{t:once?"izle":"teaser",id:U.s[0]}].concat(serpistir(tek,tanitim(ilk)),[son]);
    }else{
      var y=[],kal=U.k.slice(3);if(kal.length)y=y.concat(tanitim(kal));
      if(U.ek)y.push({t:"ek",u:U.no});if(U.ek2)y.push({t:"ek",u:U.no,iki:1});
      var cs=U.c.map(function(x){return "c_"+x;});
      cs.forEach(function(k){y.push({t:"tanis",k:k});y.push(sor(k,"diz",{yeni:1,kolay:1}));});
      cs.forEach(function(k){if(V.cumle[k.slice(2)].eb)y.push(sor(k,"ekSec",{yeni:1}));});
      if(U.harf.length)y=y.concat(harfTanit(U.harf.map(function(h){return "h_"+h;})));
      if(U.no===27)y.push({t:"harfnot",n:"kalin"});if(U.no===28)y.push({t:"harfnot",n:"kucuk"});if(U.no===29)y.push({t:"harfnot",n:"uzun"});
      cs.forEach(function(k){y.push(sor(k,"diz",{yeni:1,son:1}));});
      adim=serpistir(tek,y).concat([{t:"sahne",id:U.s[1]||U.s[0],ip:0}]);
    }
  }else if(yeniVar){
    o.tur="mini";adim=serpistir(tek,harfTanit(miniler(V)[D.m]));var es=eskiSahne(D,V,R);if(es)adim.push({t:"sahne",id:es,ip:0,eski:1});
  }else{adim=tek;var e2=eskiSahne(D,V,R);if(e2)adim.push({t:"sahne",id:e2,ip:0,eski:1});}
  adim.push({t:"bitti"});o.a=adim;return o;}

/* istenen dersi açmak: kartların takvimine ve ders sırasına dokunmaz, yarım oturum varsa sonra geri gelir. Sırası gelmemiş ders denemedir, hiçbir şey kaydetmez */
function dersYapildi(D,u){return u<30&&(u<D.u||(u===D.u&&D.p==="B"));}
function yenidenDers(D,V,u,ms,p){
  if(!(u>=1&&u<=30))return null;p=p==="B"&&u<30?"B":"A";var a=D.acik,G=bosDurum();G.u=u;G.p=p;
  var o=oturumKur(G,V,ms,"");o.tur="yeniden";o.neden="";if(!(u<D.u||(u===D.u&&p==="A"&&D.p==="B")))o.deneme=1;
  if(a&&!a.bitti&&a.i>0)o.bekle=a.tur==="yeniden"?a.bekle||null:a;
  return o;}

function gunSec(D,gun,ara){ // büyük aralıklarda en boş güne kaydır
  var en=gun+ara,pay=Math.floor(ara*0.15);if(!pay)return en;var say={},k,i,s=1e9,g=en;
  for(k in D.k)say[D.k[k].d]=(say[D.k[k].d]||0)+1;
  for(i=-pay;i<=pay;i++){var n=say[en+i]||0;if(n<s){s=n;g=en+i;}}return g;}

/* Cevabı işler. true dönerse kart bu oturumda yeniden sorulacak demektir. */
function cevapla(D,o,ok,ms){
  var s=o.a[o.i],k=s.k,gun=o.gun,yeniden=false,secenekli=/Sec$|Harf$|harfSes|kanji/.test(s.b);
  if(!s.tekrar&&!s.yeni){
    var c=D.k[k];
    if(!secenekli){D.cevap.push([gun,ok?1:0]);if(D.cevap.length>80)D.cevap=D.cevap.slice(-80);}
    var fazla=o.fazla&&o.fazla.indexOf(k)>=0;
    if(ok){if(!fazla){c.b=Math.min(MERDIVEN.length-1,c.b+1);c.d=gunSec(D,gun,MERDIVEN[c.b]);}c.s=(c.s||0)+1;}
    else{c.b=Math.max(0,c.b-2);c.d=gun+1;c.y=(c.y||0)+1;c.s=(c.s||0)+1;}
    c.z=ms;
  }
  if(!o.deneme&&s.yeni&&s.son&&(ok||(o.hata[k]||0)>=2)&&!D.k[k])D.k[k]={b:0,d:gun+1,s:0,y:o.hata[k]||0,z:ms};
  if(!ok){o.hata[k]=(o.hata[k]||0)+1;
    if(o.hata[k]<=2){var y={};for(var q in s)y[q]=s[q];y.tekrar=1;y.ipucu=1;
      var yer=Math.min(o.i+4,o.a.length-1);while(yer>o.i+1&&o.a[yer].t!=="sor"&&o.a[yer].t!=="sahne"&&o.a[yer].t!=="bitti"&&o.a[yer].t!=="onan"&&o.a[yer].t!=="tanis")yer--;
      o.a.splice(yer,0,y);yeniden=true;}
    else if(!o.deneme&&s.yeni&&!D.k[k])D.k[k]={b:0,d:gun+1,s:0,y:o.hata[k],z:ms};
  }
  D.z=ms;return yeniden;}
function oturumBitir(D,V,o,ms){
  if(o.bitti)return;o.bitti=1;if(o.deneme){D.acik=o.bekle||null;D.z=ms;return;}var g=D.gunler[o.gun]=D.gunler[o.gun]||{y:0,o:0};g.o=(g.o||0)+1;g.z=ms;
  if(o.tur==="ders"){g.y=(g.y||0)+1;
    if(D.u===o.u&&D.p===o.p){if(o.u===30){D.u=31;D.p="A";}else if(o.p==="A")D.p="B";else{D.p="A";D.u++;}}
    if(o.u===27&&o.p==="B")D.not.kalin=1;}
  if(o.tur==="mini"){g.y=(g.y||0)+1;D.m++;}
  var ks=Object.keys(D.gunler).map(Number).sort(function(a,b){return a-b;});while(ks.length>400)delete D.gunler[ks.shift()];
  D.acik=o.bekle||null;D.z=ms;}
function kalan(o){var n=0;for(var i=o.i;i<o.a.length;i++)if(o.a[i].t!=="bitti")n++;return n;}
function harfBilinir(D,h){var t={"が":"か","ぎ":"き","ぐ":"く","げ":"け","ご":"こ","ざ":"さ","じ":"し","ず":"す","ぜ":"せ","ぞ":"そ","だ":"た","ぢ":"ち","づ":"つ","で":"て","ど":"と","ば":"は","び":"ひ","ぶ":"ふ","べ":"へ","ぼ":"ほ","ぱ":"は","ぴ":"ひ","ぷ":"ふ","ぺ":"へ","ぽ":"ほ","ゃ":"や","ゅ":"ゆ","ょ":"よ","っ":"つ"};
  if(h==="ー")return !!D.not.kalin;
  for(var i=0;i<h.length;i++){var c=h[i],kat=c>="ァ"&&c<="ヶ";if(c==="ー")continue;if(kat)c=String.fromCharCode(c.charCodeAt(0)-96);if(t[c]){if(!D.not.kalin)return false;c=t[c];}
    var x=D.k[kat?"t_"+String.fromCharCode(c.charCodeAt(0)+96):"h_"+c];if(!x||x.b<2)return false;}return true;}
/* iki cihazın kaydını birleştir: kart kart en yenisi */
function birlestir(a,b){if(!a||!a.v)return b;if(!b||!b.v)return a;if((a.sifir||0)!==(b.sifir||0))return (a.sifir||0)>(b.sifir||0)?a:b;var r=a.z>=b.z?JSON.parse(JSON.stringify(a)):JSON.parse(JSON.stringify(b)),o=a.z>=b.z?b:a,k;
  for(k in o.k)if(!r.k[k]||(o.k[k].z||0)>(r.k[k].z||0))r.k[k]=o.k[k];
  for(k in o.sahne)if(!r.sahne[k]||(o.sahne[k].z||0)>(r.sahne[k].z||0))r.sahne[k]=o.sahne[k];
  for(k in o.gunler){var g=o.gunler[k],h=r.gunler[k];if(!h)r.gunler[k]=g;else{h.y=Math.max(h.y||0,g.y||0);h.o=Math.max(h.o||0,g.o||0);}}
  for(k in o.not)r.not[k]=1;
  var s=function(x){return x.u*2+(x.p==="B"?1:0);};if(s(o)>s(r)){r.u=o.u;r.p=o.p;r.acik=null;}r.m=Math.max(r.m||0,o.m||0);return r;}

root.MOTOR={bosDurum:bosDurum,gunNo:gunNo,vadesi:vadesi,isabet:isabet,yeniOlur:yeniOlur,oturumKur:oturumKur,yenidenDers:yenidenDers,dersYapildi:dersYapildi,cevapla:cevapla,oturumBitir:oturumBitir,kalan:kalan,harfBilinir:harfBilinir,birlestir:birlestir,miniler:miniler,bitti:bitti,karistir:karistir,MERDIVEN:MERDIVEN};
})(typeof window!=="undefined"?window:globalThis);
