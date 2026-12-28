import test from 'node:test';
import assert from 'node:assert/strict';
import {createRush,advance,toggleIngredient,beginDish,serveDish,discardDish,RECIPES,SHIFTS,readBest,writeBest,BEST_KEY} from '../assets/dinner-rush.mjs';
const load=(s,id)=>{for(const i of RECIPES[s.orders[id-1].recipe].ingredients)assert.ok(toggleIngredient(s,id,i))};
test('orders arrive sequentially and three kitchen tools can run simultaneously',()=>{
 const s=createRush('rush');advance(s,0);assert.deepEqual(s.orders.slice(0,3).map(o=>o.status),['waiting','upcoming','upcoming']);
 load(s,1);assert.ok(beginDish(s,1,'pot'));advance(s,2);load(s,2);assert.ok(beginDish(s,2,'pan'));advance(s,4);load(s,3);assert.ok(beginDish(s,3,'prep'));
 assert.equal(Object.values(s.stations).filter(Boolean).length,3);assert.equal(beginDish(s,2,'pot'),false);
 advance(s,7);assert.equal(serveDish(s,'pan').quality,70);advance(s,8);assert.equal(serveDish(s,'pot').quality,70);assert.equal(serveDish(s,'prep').quality,70);
 assert.equal(s.orders.filter(o=>o.status==='served').length,3);
});
test('wrong ingredient and station and poor timing lower score; repeat serve cannot duplicate',()=>{
 const s=createRush();advance(s,0);toggleIngredient(s,1,'egg');beginDish(s,1,'pan');advance(s,2);
 const r=serveDish(s,'pan');assert.equal(r.ingredientScore,0);assert.equal(r.correctStation,0);assert.equal(r.heatScore,0);assert.ok(r.total<100);assert.equal(serveDish(s,'pan'),null);
 assert.equal(s.score,r.total);
});
test('discard frees station but does not reset order deadline',()=>{
 const s=createRush();advance(s,0);load(s,1);beginDish(s,1,'pot');advance(s,9);
 assert.ok(discardDish(s,'pot'));assert.equal(s.orders[0].deadline,52);assert.equal(s.orders[0].status,'waiting');assert.equal(s.stations.pot,null);
 assert.ok(beginDish(s,1,'pot'));advance(s,52);assert.equal(s.orders[0].status,'missed');assert.equal(serveDish(s,'pot'),null);
});
test('all shifts are playable without missed orders on exact cooking schedule',()=>{
 for(const level of Object.keys(SHIFTS)){
  const s=createRush(level);for(let t=0;t<150&&!s.done;t++){
   advance(s,t);
   for(const [station,job] of Object.entries(s.stations))if(job&&t-job.started===RECIPES[s.orders[job.id-1].recipe].seconds)assert.equal(serveDish(s,station).quality,70);
   if(s.done)break;
   for(const o of s.orders.filter(o=>o.status==='waiting')){
    const station=RECIPES[o.recipe].station;if(!s.stations[station]){load(s,o.id);assert.ok(beginDish(s,o.id,station))}
   }
  }
  assert.ok(s.done);assert.ok(s.orders.every(o=>o.status==='served'));assert.ok(s.score>=s.orders.length*85);
 }
});
test('timeouts progress and end the run even without inputs',()=>{
 const s=createRush('rush');advance(s,100);assert.ok(s.done);assert.equal(s.score,0);assert.ok(s.orders.every(o=>o.status==='missed'));assert.equal(beginDish(s,1,'pot'),false);
});
test('separate record retains best and does not overwrite other game data',()=>{
 const data=new Map([['formwheel_cook_book_v1','original']]);
 const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const s=createRush();advance(s,100);s.score=345;writeBest(storage,s);assert.equal(readBest(storage).lunch,345);s.score=120;writeBest(storage,s);
 assert.equal(readBest(storage).lunch,345);assert.equal(data.get('formwheel_cook_book_v1'),'original');assert.ok(data.has(BEST_KEY));
 assert.deepEqual(readBest({getItem:()=>{throw new Error('blocked')}}),{lunch:0,dinner:0,rush:0});
});
