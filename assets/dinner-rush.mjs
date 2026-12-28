// Dinner Rush has its own game state and does not use free/solo/battle records.
export const STATIONS = Object.freeze({pot:'🍲 냄비',pan:'🍳 프라이팬',prep:'🔪 작업대'});
export const INGREDIENTS = Object.freeze({
  noodle:'🍜 면',tomato:'🍅 토마토',egg:'🥚 달걀',cheese:'🧀 치즈',
  chicken:'🍗 닭고기',rice:'🍚 밥',carrot:'🥕 당근',broccoli:'🥦 브로콜리',
  shrimp:'🦐 새우',lemon:'🍋 레몬',lettuce:'🥬 상추',bread:'🍞 식빵',
  banana:'🍌 바나나',strawberry:'🍓 딸기',yogurt:'🥣 요거트',water:'💧 물'
});
export const RECIPES = Object.freeze({
  pasta:{name:'토마토 파스타',emoji:'🍝',station:'pot',ingredients:['noodle','tomato','water'],seconds:8},
  omelet:{name:'치즈 오믈렛',emoji:'🍳',station:'pan',ingredients:['egg','cheese'],seconds:5},
  salad:{name:'채소 샐러드',emoji:'🥗',station:'prep',ingredients:['lettuce','tomato','carrot'],seconds:4},
  soup:{name:'닭고기 수프',emoji:'🥣',station:'pot',ingredients:['chicken','carrot','water'],seconds:9},
  friedrice:{name:'새우 볶음밥',emoji:'🍤',station:'pan',ingredients:['shrimp','rice','egg'],seconds:7},
  sandwich:{name:'달걀 샌드위치',emoji:'🥪',station:'prep',ingredients:['bread','egg','lettuce'],seconds:5},
  noodles:{name:'새우 국수',emoji:'🍜',station:'pot',ingredients:['noodle','shrimp','water'],seconds:8},
  fruit:{name:'과일 요거트',emoji:'🍓',station:'prep',ingredients:['banana','strawberry','yogurt'],seconds:4},
  grill:{name:'닭고기 구이',emoji:'🍗',station:'pan',ingredients:['chicken','broccoli','lemon'],seconds:8}
});
const shift=(label,patience,arrivals)=>({label,patience,arrivals});
export const SHIFTS = Object.freeze({
  lunch:shift('점심 · 입문',52,[['pasta',0],['omelet',3],['salad',8],['soup',14],['fruit',21]]),
  dinner:shift('저녁 · 기본',40,[['soup',0],['friedrice',2],['sandwich',5],['noodles',10],['grill',15],['fruit',18]]),
  rush:shift('피크타임 · 도전',28,[['pasta',0],['omelet',2],['salad',4],['soup',6],['friedrice',10],['sandwich',12],['noodles',16],['grill',19],['fruit',21]])
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createRush(level='lunch'){
  const config=SHIFTS[level]; if(!config)throw new Error('Unknown shift');
  return {level,now:0,done:false,score:0,orders:config.arrivals.map(([recipe,arrival],i)=>({
    id:i+1,recipe,arrival,deadline:arrival+config.patience,status:'upcoming',ingredients:[],result:null
  })),stations:{pot:null,pan:null,prep:null}};
}
export function advance(s,elapsed){
  if(s.done)return false;
  if(!Number.isFinite(elapsed))return false;
  s.now=Math.max(s.now,elapsed);
  let changed=false;
  for(const order of s.orders){
    if(order.status==='upcoming'&&s.now>=order.arrival){order.status='waiting';changed=true}
    if((order.status==='waiting'||order.status==='cooking')&&s.now>=order.deadline){
      for(const key of Object.keys(s.stations))if(s.stations[key]?.id===order.id)s.stations[key]=null;
      order.status='missed';order.result={quality:0,speed:0,total:0,reason:'대기 시간 초과'};changed=true;
    }
  }
  if(s.orders.every(o=>o.status==='served'||o.status==='missed')){s.done=true;changed=true}
  return changed;
}
export function toggleIngredient(s,id,name){
  const o=s.orders.find(o=>o.id===id);
  if(s.done||o?.status!=='waiting'||!Object.hasOwn(INGREDIENTS,name))return false;
  if(o.ingredients.includes(name))o.ingredients=o.ingredients.filter(x=>x!==name);
  else o.ingredients.push(name);
  return true;
}
export function beginDish(s,id,station){
  const o=s.orders.find(o=>o.id===id);
  if(s.done||o?.status!=='waiting'||!o.ingredients.length||!Object.hasOwn(STATIONS,station)||s.stations[station])return false;
  o.status='cooking';s.stations[station]={id,started:s.now,ingredients:[...o.ingredients]};return true;
}
export function discardDish(s,station){
  if(!Object.hasOwn(STATIONS,station))return false;
  const job=s.stations[station];if(!job||s.done)return false;
  const o=s.orders.find(o=>o.id===job.id);o.status='waiting';s.stations[station]=null;return true;
}
export function dishQuality(o,job,station,now){
  const recipe=RECIPES[o.recipe];const required=new Set(recipe.ingredients);
  const got=new Set(job.ingredients);
  const match=[...required].filter(x=>got.has(x)).length;
  const extras=[...got].filter(x=>!required.has(x)).length;
  const ingredientScore=clamp(Math.round(40*match/required.size)-6*extras,0,40);
  const correctStation=station===recipe.station?10:0;
  const cookTime=now-job.started, delta=Math.abs(cookTime-recipe.seconds);
  // A short, visible target window allows comfortable touch or keyboard play.
  const heatScore=clamp(Math.round(20-5*Math.max(0,delta-1)),0,20);
  const speed=Math.round(30*clamp((o.deadline-now)/(o.deadline-o.arrival)*1.8,0,1));
  return {quality:ingredientScore+correctStation+heatScore,speed,total:ingredientScore+correctStation+heatScore+speed,
    ingredientScore,correctStation,heatScore,reason:delta<=1?'적정 조리':cookTime<recipe.seconds?'덜 조리됨':'과조리됨'};
}
export function serveDish(s,station){
  if(!Object.hasOwn(STATIONS,station))return null;
  const job=s.stations[station];if(!job||s.done)return null;
  const o=s.orders.find(o=>o.id===job.id);
  if(o.status!=='cooking'||s.now>=o.deadline)return null;
  const result=dishQuality(o,job,station,s.now);
  o.result=result;o.status='served';s.score+=result.total;s.stations[station]=null;
  advance(s,s.now);return result;
}
export const BEST_KEY='formwheel_cook_dinner_rush_v1';
export function readBest(storage){
  try{const record=JSON.parse(storage.getItem(BEST_KEY)||'{}');
    return Object.fromEntries(Object.keys(SHIFTS).map(k=>[k,Number.isInteger(record?.[k])?clamp(record[k],0,SHIFTS[k].arrivals.length*100):0]));
  }catch{return {lunch:0,dinner:0,rush:0}}
}
export function writeBest(storage,s){
  const best=readBest(storage);if(!s.done)return best;
  best[s.level]=Math.max(best[s.level],s.score);
  try{storage.setItem(BEST_KEY,JSON.stringify(best));}catch{}
  return best;
}
