/* YouTube'un kendi gömülü oynatıcısı (IFrame Player API). Üstüne hiçbir şey çizilmez, en küçük boy 200x200'den büyüktür. */
(function(root){
"use strict";
var hazir=null;
function api(){ // resmî oynatıcı kodu; 8 saniyede gelmezse bağlantıya dönülür
  if(root.YT&&root.YT.Player)return Promise.resolve(root.YT);
  return hazir||(hazir=new Promise(function(ok,no){
    var eski=root.onYouTubeIframeAPIReady;root.onYouTubeIframeAPIReady=function(){if(eski)eski();ok(root.YT)};
    var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=function(){hazir=null;s.remove();no(new Error("ag"))};document.head.appendChild(s);
    setTimeout(function(){if(!(root.YT&&root.YT.Player)){hazir=null;no(new Error("zaman"))}},8000);}));}
/* kutu: boş öğe. s:{v,b,a,son}. olay(ad,deger): basladi | soz | durdu | hata */
function ac(kutu,s,olay){
  var p=null,sayac=0,bitti=false,sozGecti=false,durdurulacak=s.son||0,ilk=false;
  function ol(a,d){if(!bitti&&olay)olay(a,d)}
  function izle(){clearInterval(sayac);sayac=setInterval(function(){if(!p||!p.getCurrentTime)return;var t=p.getCurrentTime();
    if(!sozGecti&&t>=s.a+1&&p.getPlayerState()===1){sozGecti=true;ol("soz",t)}
    if(durdurulacak&&t>=durdurulacak&&p.getPlayerState()===1){durdurulacak=0;p.pauseVideo();ol("durdu",t)}},250)}
  var soz=api().then(function(YT){if(bitti)return;var d=document.createElement("div");kutu.replaceChildren(d);
    p=new YT.Player(d,{width:"100%",height:"100%",videoId:s.v,playerVars:{start:Math.floor(s.b),autoplay:1,playsinline:1,rel:0,cc_load_policy:s.alt?1:0,cc_lang_pref:s.alt||"ja",hl:"tr",origin:location.origin},
      events:{onReady:function(){ol("hazir");try{p.playVideo()}catch(e){}},onStateChange:function(e){if(e.data===1){if(!ilk){ilk=true;ol("basladi",p.getCurrentTime())}izle()}},onError:function(e){ol("hata",e.data)}}});
  }).catch(function(e){ol("hata",e.message)});
  return {bekle:soz,geri:function(n){if(p&&p.seekTo){var t=Math.max(0,p.getCurrentTime()-n);if(s.son&&t<s.son)durdurulacak=s.son;p.seekTo(t,true);p.playVideo()}},
    bastan:function(){if(p&&p.seekTo){if(s.son)durdurulacak=s.son;p.seekTo(s.b,true);p.playVideo()}},
    devam:function(){durdurulacak=0;if(p&&p.playVideo)p.playVideo()},hiz:function(h){if(p&&p.setPlaybackRate)p.setPlaybackRate(h)},
    zaman:function(){return p&&p.getCurrentTime?p.getCurrentTime():null},durum:function(){return p&&p.getPlayerState?p.getPlayerState():null},
    kapat:function(){bitti=true;clearInterval(sayac);try{if(p)p.destroy()}catch(e){}p=null}};}
root.OYNATICI={ac:ac,api:api};
})(window);
