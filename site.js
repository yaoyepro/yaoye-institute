// 瑶叶营销研究院 · 交互（模式切换、复制、目录高亮）
(function(){
  var KEY="yy-mode";
  function setMode(m){document.body.classList.toggle("agent",m==="agent");
    document.querySelectorAll("[data-mode]").forEach(function(b){b.classList.toggle("on",b.dataset.mode===m)});
    try{localStorage.setItem(KEY,m)}catch(e){}}
  document.addEventListener("click",function(e){
    var b=e.target.closest("[data-mode]");if(b){setMode(b.dataset.mode);return}
    var go=e.target.closest("[data-go-agent]");if(go){e.preventDefault();setMode("agent");scrollTo({top:0,behavior:"smooth"});return}
    var c=e.target.closest("[data-copy]");if(c){var t=c.dataset.copy;var done=function(){var o=c.textContent;c.textContent="已复制";c.classList.add("copied");setTimeout(function(){c.textContent=o;c.classList.remove("copied")},1400)};
      if(navigator.clipboard){navigator.clipboard.writeText(t).then(done,function(){prompt("复制以下内容",t)})}else{prompt("复制以下内容",t)}}
  });
  var saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  if(location.hash==="#agent")saved="agent";
  if(document.querySelector("[data-mode]"))setMode(saved==="agent"?"agent":"human");
  // 二级页：本页导航高亮
  var links=[].slice.call(document.querySelectorAll(".localnav a"));
  if(links.length){var secs=links.map(function(a){return document.getElementById(a.getAttribute("href").slice(1))}).filter(Boolean);
    var tick=function(){var cur=secs[0]&&secs[0].id;secs.forEach(function(s){if(s.getBoundingClientRect().top<170)cur=s.id});
      links.forEach(function(a){a.classList.toggle("on",a.getAttribute("href")==="#"+cur)})};
    addEventListener("scroll",tick,{passive:true});tick();}
  // 打开锚点指向的手法
  function openHash(){var h=location.hash.slice(1);if(!h)return;var el=document.getElementById(h);if(el&&el.tagName==="DETAILS")el.open=true}
  addEventListener("hashchange",openHash);openHash();
  // 案例图集按打法筛选 + 展开更多
  document.querySelectorAll("[data-filter]").forEach(function(bar){
    var grid=document.getElementById(bar.dataset.filter),more=grid&&grid.parentNode.querySelector(".more-cases button"),limit=9,expanded=false;
    function apply(){var cur=bar.querySelector(".on").dataset.v,i=0;
      grid.querySelectorAll(".shot").forEach(function(s){var ok=cur==="all"||s.dataset.g===cur;var show=ok&&(expanded||cur!=="all"||i<limit);if(ok)i++;s.hidden=!show});
      if(more){more.parentNode.hidden=expanded||cur!=="all"||i<=limit;more.textContent="展开全部 "+i+" 个案例"}}
    bar.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;bar.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b)});apply()});
    if(more)more.addEventListener("click",function(){expanded=true;apply()});apply();});
})();
