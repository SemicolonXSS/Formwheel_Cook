import {STATIONS,INGREDIENTS,RECIPES,SHIFTS,createRush,advance,toggleIngredient,beginDish,discardDish,serveDish,readBest,writeBest} from './dinner-rush.mjs';
const root=document.getElementById('dinnerRush');
if(root&&document.documentElement.classList.contains('dinner-rush-mode')){
  const $=selector=>root.querySelector(selector);
  const orderList=$('.dr-orders'), preparation=$('.dr-preparation'), stationList=$('.dr-stations');
  const status=$('.dr-status'), summary=$('.dr-summary'), start=$('#dr-start'), pause=$('#dr-pause'), level=$('#dr-level');
  let s=null,selected=null,paused=false,clockBase=0,elapsed=0,interval=null;
  const say=message=>status.textContent=message;
  const storage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
  function syncBest(){const best=readBest(storage)[level.value];$('.dr-best').textContent='최고 '+best+'점 / '+SHIFTS[level.value].arrivals.length*100+'점';}
  function setFocus(key){if(key){const node=[...root.querySelectorAll('[data-focus]')].find(n=>n.dataset.focus===key&&!n.disabled);if(node)node.focus({preventScroll:true});}}
  function paint(){
    if(!s)return;
    const focus=root.contains(document.activeElement)?document.activeElement.dataset.focus:null;
    const current=s.orders.find(o=>o.id===selected&&o.status==='waiting');
    if(!current)selected=s.orders.find(o=>o.status==='waiting')?.id??null;
    orderList.innerHTML=s.orders.map(o=>{
      if(o.status==='upcoming')return '<li class="dr-order dr-upcoming"><b>주문 '+o.id+'</b><span>곧 도착</span><small data-arrival="'+o.id+'"></small></li>';
      const r=RECIPES[o.recipe],done=o.status==='served'||o.status==='missed',active=o.id===selected;
      return '<li class="dr-order '+(active?'dr-selected ':'')+(done?'dr-complete':'')+'"><b>'+r.emoji+' #'+o.id+' '+r.name+'</b><span>'+STATIONS[r.station]+' · '+r.seconds+'초</span><small>'+r.ingredients.map(i=>INGREDIENTS[i]).join(' · ')+'</small>'+
        (done?'<strong>'+o.result.total+'점 · '+(o.status==='missed'?'놓침':'제공 완료')+'</strong><small>'+o.result.reason+' · 품질 '+o.result.quality+'/70 · 속도 '+o.result.speed+'/30</small>':
          '<progress aria-label="손님 남은 시간" max="'+(o.deadline-o.arrival)+'" data-deadline="'+o.id+'"></progress><small data-left="'+o.id+'"></small>'+(o.status==='waiting'?'<button type="button" data-select="'+o.id+'" data-focus="order-'+o.id+'" aria-pressed="'+active+'" '+(paused?'disabled':'')+'>'+ (active?'선택됨':'이 주문 준비')+'</button>':'<strong>조리 중</strong>'))+'</li>';
    }).join('');
    const o=s.orders.find(v=>v.id===selected);
    if(o){
      const r=RECIPES[o.recipe];
      // Include all ingredients: wrong or missing selections affect quality.
      preparation.innerHTML='<h3>'+r.emoji+' #'+o.id+' '+r.name+' 준비</h3><p>레시피: '+r.ingredients.map(i=>INGREDIENTS[i]).join(' · ')+' · '+STATIONS[r.station]+' '+r.seconds+'초</p><div class="dr-ingredients">'+Object.entries(INGREDIENTS).map(([key,label])=>'<button type="button" data-ingredient="'+key+'" data-order="'+o.id+'" data-focus="ing-'+key+'" aria-pressed="'+o.ingredients.includes(key)+'" '+(paused?'disabled':'')+'>'+label+'</button>').join('')+'</div><div class="dr-controls">'+Object.entries(STATIONS).map(([key,label])=>'<button type="button" data-begin="'+key+'" data-order="'+o.id+'" data-focus="begin-'+key+'" '+(paused||s.stations[key]||!o.ingredients.length?'disabled':'')+'>'+label+'에 넣기'+(s.stations[key]?' (사용 중)':'')+'</button>').join('')+'</div>';
    }else preparation.innerHTML='<h3>주문 대기</h3><p>새로운 주문을 기다리거나 조리 중인 음식을 제공하세요.</p>';
    stationList.innerHTML=Object.entries(STATIONS).map(([key,label])=>{
      const j=s.stations[key];if(!j)return '<article class="dr-station"><h3>'+label+'</h3><p>비어 있음</p></article>';
      const o=s.orders.find(o=>o.id===j.id),r=RECIPES[o.recipe];
      return '<article class="dr-station"><h3>'+label+'</h3><b>'+r.emoji+' #'+o.id+' '+r.name+'</b><small>'+j.ingredients.map(i=>INGREDIENTS[i]).join(' · ')+'</small><progress aria-label="조리 진행 시간" max="'+(r.seconds+5)+'" data-cook-bar="'+key+'"></progress><strong data-cook-time="'+key+'"></strong><div class="dr-controls"><button class="dr-serve" type="button" data-serve="'+key+'" data-focus="serve-'+key+'" '+(paused?'disabled':'')+'>🍽️ 제공하기</button><button type="button" data-discard="'+key+'" data-focus="discard-'+key+'" '+(paused?'disabled':'')+'>다시 준비</button></div></article>';
    }).join('');
    summary.textContent=s.done?'영업 종료 · '+s.score+' / '+s.orders.length*100+'점 · 제공 '+s.orders.filter(o=>o.status==='served').length+' / '+s.orders.length+'건':'진행 '+s.orders.filter(o=>o.status==='served'||o.status==='missed').length+' / '+s.orders.length+'건 · '+s.score+'점';
    pause.disabled=s.done;pause.textContent=paused?'▶ 재개':'⏸ 잠시 멈춤';
    paintTime();setFocus(focus);
  }
  function paintTime(){
    if(!s)return;
    $('.dr-clock').textContent=Math.floor(s.now/60)+':'+String(Math.floor(s.now%60)).padStart(2,'0');
    for(const o of s.orders){
      const remaining=Math.max(0,o.deadline-s.now);
      const arrival=root.querySelector('[data-arrival="'+o.id+'"]');if(arrival)arrival.textContent=Math.ceil(Math.max(0,o.arrival-s.now))+'초 후';
      const progress=root.querySelector('[data-deadline="'+o.id+'"]');if(progress)progress.value=remaining;
      const left=root.querySelector('[data-left="'+o.id+'"]');if(left)left.textContent='남은 시간 '+Math.ceil(remaining)+'초';
    }
    for(const key of Object.keys(STATIONS)){
      const job=s.stations[key];if(!job)continue;
      const r=RECIPES[s.orders.find(o=>o.id===job.id).recipe],t=s.now-job.started,delta=t-r.seconds;
      const bar=root.querySelector('[data-cook-bar="'+key+'"]'),label=root.querySelector('[data-cook-time="'+key+'"]');
      if(bar)bar.value=t;
      if(label){label.textContent=t.toFixed(1)+' / '+r.seconds+'초 · '+(Math.abs(delta)<=1?'지금 제공!':delta<0?'조리 중':'과조리 주의');label.className=Math.abs(delta)<=1?'dr-ready':delta>1?'dr-late':'';}
    }
  }
  function finish(){if(!s?.done)return;clearInterval(interval);interval=null;writeBest(storage,s);syncBest();start.textContent='새 영업 시작';level.disabled=false;say('영업을 마쳤습니다. 품질 70점 + 속도 30점씩 주문별로 합산했어요.');}
  function tick(){
    if(!s||paused||s.done)return;
    const changed=advance(s,elapsed+(performance.now()-clockBase)/1000);
    if(changed)paint();else paintTime();
    if(s.done)finish();
  }
  function setPaused(value){if(!s||s.done||paused===value)return;
    if(value){tick();if(s.done)return;elapsed=s.now;paused=true;say('시간이 멈췄습니다. 재개 버튼을 누르세요.');}
    else{clockBase=performance.now();paused=false;say('영업을 재개했습니다.');}paint();
  }
  level.addEventListener('change',syncBest);
  start.addEventListener('click',()=>{
    if(s&&!s.done&&!confirm('현재 영업을 끝내고 다시 시작할까요?'))return;
    clearInterval(interval);s=createRush(level.value);selected=null;paused=false;elapsed=0;clockBase=performance.now();
    level.disabled=true;advance(s,0);paint();start.textContent='다시 시작';say('첫 손님이 도착했습니다. 레시피에 맞게 재료와 도구를 선택하세요.');
    interval=setInterval(tick,100);
  });
  pause.addEventListener('click',()=>setPaused(!paused));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPaused(true);});
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!s||s.done||paused)return;
    if(!['select','ingredient','begin','serve','discard'].some(k=>b.dataset[k]!==undefined))return;
    tick();if(s.done)return;
    if(b.dataset.select){selected=+b.dataset.select;say('주문 '+selected+' 준비를 시작하세요.');}
    else if(b.dataset.ingredient)toggleIngredient(s,+b.dataset.order,b.dataset.ingredient);
    else if(b.dataset.begin){if(beginDish(s,+b.dataset.order,b.dataset.begin))say(STATIONS[b.dataset.begin]+' 조리 시작! 다른 주문도 준비할 수 있어요.');}
    else if(b.dataset.serve){const r=serveDish(s,b.dataset.serve);if(r)say('주문 제공 '+r.total+'점 · 품질 '+r.quality+' · 속도 '+r.speed+' · '+r.reason);}
    else if(b.dataset.discard){if(discardDish(s,b.dataset.discard))say('주문을 다시 준비할 수 있어요. 손님 대기 시간은 계속 흐릅니다.');}
    paint();if(s.done)finish();
  });
  syncBest();
}
