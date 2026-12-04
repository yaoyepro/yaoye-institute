function yySha256(ascii){function r(v,a){return(v>>>a)|(v<<(32-a))}var mp=Math.pow,mw=mp(2,32),res="",w=[],bl=ascii.length*8,
h=yySha256.h=yySha256.h||[],k=yySha256.k=yySha256.k||[],pl=k.length,ic={};
for(var c=2;pl<64;c++){if(!ic[c]){for(var i=0;i<313;i+=c)ic[i]=c;h[pl]=(mp(c,.5)*mw)|0;k[pl++]=(mp(c,1/3)*mw)|0}}
ascii+="\x80";while(ascii.length%64-56)ascii+="\x00";
for(i=0;i<ascii.length;i++){var j=ascii.charCodeAt(i);if(j>>8)return;w[i>>2]|=j<<((3-i)%4)*8}
w[w.length]=((bl/mw)|0);w[w.length]=(bl);
var hh=h.slice(0,8);for(j=0;j<w.length;){var W=w.slice(j,j+=16),old=hh;hh=hh.slice(0,8);
for(i=0;i<64;i++){var w15=W[i-15],w2=W[i-2],a=hh[0],e=hh[4];
var t1=hh[7]+(r(e,6)^r(e,11)^r(e,25))+((e&hh[5])^((~e)&hh[6]))+k[i]+(W[i]=(i<16)?W[i]:(W[i-16]+(r(w15,7)^r(w15,18)^(w15>>>3))+W[i-7]+(r(w2,17)^r(w2,19)^(w2>>>10)))|0);
var t2=(r(a,2)^r(a,13)^r(a,22))+((a&hh[1])^(a&hh[2])^(hh[1]&hh[2]));hh=[(t1+t2)|0].concat(hh);hh[4]=(hh[4]+t1)|0}
for(i=0;i<8;i++)hh[i]=(hh[i]+old[i])|0}
for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(hh[i]>>(j*8))&255;res+=((b<16)?0:"")+b.toString(16)}return res}
function yyUtf8(s){return unescape(encodeURIComponent(s))}

(function(){
  var D=document.getElementById("yy-data"),SALT=D.getAttribute("data-salt"),IT=+D.getAttribute("data-it"),K="yy-key:"+SALT;
  var ENC=/\.(md|json|jsonl|txt|py|pptx|zip|pdf|docx|xlsx|csv|ya?ml)$/i,DL=/\.(zip|pptx|pdf|docx|xlsx)$/i;
  function u8(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
  function b64(u){var s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
  function aes(raw){return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"])}
  function derive(h){return crypto.subtle.importKey("raw",new TextEncoder().encode(h),"PBKDF2",false,["deriveBits"]).then(function(b){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:u8(SALT),iterations:IT},b,256)}).then(function(x){return new Uint8Array(x)})}
  function unlock(raw){return aes(raw).then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:u8(D.getAttribute("data-iv"))},k,u8(D.textContent.trim()))})
    .then(function(pt){return new TextDecoder().decode(pt)})}
  function store(){try{return sessionStorage.getItem(K)||localStorage.getItem(K)}catch(e){return null}}
  function files(raw){document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented)return;
    var u=new URL(a.getAttribute("href"),location.href);if(u.origin!==location.origin||!ENC.test(u.pathname))return;
    e.preventDefault();var dl=DL.test(u.pathname),w=dl?null:window.open("","_blank");
    fetch(u.pathname).then(function(r){return r.arrayBuffer()}).then(function(buf){var b=new Uint8Array(buf);
      return aes(raw).then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(4,16)},k,b.slice(16))})})
    .then(function(pt){var name=decodeURIComponent(u.pathname.split("/").pop());
      var url=URL.createObjectURL(new Blob([pt],{type:dl?"application/octet-stream":"text/plain;charset=utf-8"}));
      if(dl){var x=document.createElement("a");x.href=url;x.download=name;document.body.appendChild(x);x.click();x.remove()}else w.location=url})
    .catch(function(){if(w)w.close();alert("文件解密失败，请刷新后重试")})},true)}
  // 换掉整棵文档，再按原顺序重建脚本（DOMParser 出来的脚本不会执行）
  function run(list,i,done){if(i>=list.length)return done();var o=list[i],s=document.createElement("script");
    for(var j=0;j<o.attributes.length;j++)s.setAttribute(o.attributes[j].name,o.attributes[j].value);
    if(o.src){s.async=false;s.onload=s.onerror=function(){run(list,i+1,done)};o.replaceWith(s)}
    else{s.textContent=o.textContent;o.replaceWith(s);run(list,i+1,done)}}
  function show(raw){return unlock(raw).then(function(html){
    var doc=new DOMParser().parseFromString(html,"text/html"),root=document.importNode(doc.documentElement,true);
    document.replaceChild(root,document.documentElement);files(raw);
    run([].slice.call(root.querySelectorAll("script")),0,function(){
      document.dispatchEvent(new Event("DOMContentLoaded",{bubbles:true}));
      var id=decodeURIComponent(location.hash.slice(1)),el=id&&document.getElementById(id);
      if(el){if(el.tagName==="DETAILS")el.open=true;el.scrollIntoView()}})})}
  var f=document.getElementById("f"),err=document.getElementById("err");
  function ready(){document.body.classList.remove("yy-wait");var p=document.getElementById("pw");p&&p.focus()}
  if(!window.crypto||!crypto.subtle){err.textContent="请用 https 地址或新版浏览器打开";ready()}
  var c=store();
  // 必须等外层页解析完再 document.open，否则新内容会并进外层文档
  if(c){var once=false,go=function(){if(once)return;once=true;show(u8(c)).catch(function(){try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}ready()})};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go()}else ready();
  f.addEventListener("submit",function(e){e.preventDefault();var btn=f.querySelector("button");btn.disabled=true;err.textContent="";
    setTimeout(function(){var h=yySha256(yyUtf8("yaoye-institute:"+document.getElementById("pw").value));
      for(var i=0;i<20000;i++)h=yySha256(h);
      derive(h).then(function(raw){return unlock(raw).then(function(){
        try{(document.getElementById("keep").checked?localStorage:sessionStorage).setItem(K,b64(raw))}catch(x){}return show(raw)})})
      .catch(function(){btn.disabled=false;f.classList.remove("shake");void f.offsetWidth;f.classList.add("shake");
        err.textContent="密码不对，再试一次";document.getElementById("pw").select()})},30)});
})();
