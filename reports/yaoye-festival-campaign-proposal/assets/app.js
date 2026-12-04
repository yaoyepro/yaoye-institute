(function(){
  function openNode(){
    var target=document.getElementById(location.hash.slice(1));
    if(target && target.matches('.node-panel')){
      target.open=true;
      target.scrollIntoView({block:'start'});
    }
  }
  window.addEventListener('hashchange',openNode);
  document.addEventListener('click',function(event){
    var link=event.target.closest('a.cal-event');
    if(link && link.hash===location.hash){event.preventDefault();openNode()}
  });
  openNode();

  var search=document.getElementById('case-search'), source=document.getElementById('case-source');
  if(search && source){
    var archives=Array.from(document.querySelectorAll('[data-collection]')).map(function(group){
      return {node:group,cards:Array.from(group.querySelectorAll('[data-case]')).map(function(card){
        return {node:card,text:(card.textContent+' '+(card.dataset.keywords||'')).toLowerCase()};
      })};
    });
    function searchCases(){
      var tokens=search.value.toLowerCase().trim().split(/\s+/), total=0;
      archives.forEach(function(group){
        var count=0, allowed=!source.value||source.value===group.node.dataset.collection;
        group.cards.forEach(function(card){
          card.node.hidden=!allowed||!tokens.every(function(token){return card.text.includes(token)});
          if(!card.node.hidden)count++;
        });
        group.node.hidden=!count;
        total+=count;
      });
      document.getElementById('case-count').textContent=total ? '找到 '+total+' 个案例' : '没有匹配的案例，试试品牌名或节日名。';
    }
    search.addEventListener('input',searchCases);
    source.addEventListener('change',searchCases);
    searchCases();
  }
  document.querySelectorAll('.external-media img').forEach(function(img){
    function failed(){
      var figure=img.closest('figure');
      figure.setAttribute('data-failed','');
      figure.querySelector('figcaption').textContent='外部配图暂不可用，可打开案例来源查看。';
    }
    img.addEventListener('error',failed);
    if(img.complete && !img.naturalWidth)failed();
  });
  var els=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.05});
    els.forEach(function(el){io.observe(el)});
  }else{els.forEach(function(el){el.classList.add('in')})}
  var f=document.querySelector('.filter');
  if(f){
    var btns=f.querySelectorAll('button'),secs=document.querySelectorAll('.fam'),cards=document.querySelectorAll('.eng'),cnt=document.getElementById('ecount');
    function upd(k){
      secs.forEach(function(s){s.classList.toggle('hide',k!=='all'&&s.dataset.f!==k)});
      btns.forEach(function(b){b.classList.toggle('on',b.dataset.f===k)});
      var n=0;cards.forEach(function(c){if(k==='all'||c.dataset.f===k){n++;c.classList.add('in')}});
      if(cnt)cnt.textContent='共 '+n+' 个引擎';
      window.scrollTo({top:0,behavior:'smooth'});
    }
    btns.forEach(function(b){b.addEventListener('click',function(){upd(b.dataset.f)})});
    if(cnt)cnt.textContent='共 '+cards.length+' 个引擎';
  }
})();
