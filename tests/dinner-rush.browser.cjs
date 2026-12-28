const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.statusCode=404;res.end();return}
 const type={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'}[path.extname(f)]||'text/plain';
 res.setHeader('Content-Type',type);res.end(fs.readFileSync(f));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
 browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 for(const width of [320,390,1280]){
 const context=await browser.newContext({viewport:{width,height:850}});const page=await context.newPage(),errors=[];
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/index.html');
 await page.locator('#dinnerRushLink').click();
 await page.locator('#dr-start').waitFor({state:'visible'});
 assert.equal(await page.locator('#soloChallenge').isVisible(),false);
 assert.equal(await page.locator('#dinnerRushLink').getAttribute('aria-current'),'page');
 await page.evaluate(()=>localStorage.setItem('formwheel_cook_book_v1',JSON.stringify({})));
 await page.clock.install();
 await page.locator('#dr-start').click();
 const select=async id=>{await page.locator('[data-select="'+id+'"]').click()};
 const prepare=async(id,ingredients,station)=>{
  await select(id);for(const name of ingredients)await page.locator('[data-ingredient="'+name+'"]').click();
  await page.locator('[data-begin="'+station+'"]').click();
 };
 const cook=async (delta)=>{await page.clock.runFor(delta*1000)};
 // Choose correct ingredients; first two stations overlap.
 await prepare(1,['noodle','tomato','water'],'pot');
 await cook(3);
 await prepare(2,['egg','cheese'],'pan');
 assert.equal(await page.locator('[data-serve]').count(),2);
 await page.locator('#dr-pause').click();const before=await page.locator('.dr-clock').textContent();await cook(10);assert.equal(await page.locator('.dr-clock').textContent(),before);
 await page.locator('#dr-pause').click();
 await cook(5);
 await page.locator('[data-serve="pot"]').click();await page.locator('[data-serve="pan"]').click();
 await prepare(3,['lettuce','tomato','carrot'],'prep');await cook(4);await page.locator('[data-serve="prep"]').click();
 await cook(2);
 await prepare(4,['chicken','carrot','water'],'pot');await cook(7);
 await prepare(5,['banana','strawberry','yogurt'],'prep');
 await cook(2);await page.locator('[data-serve="pot"]').click();await cook(2);await page.locator('[data-serve="prep"]').click();
 assert.match(await page.locator('.dr-summary').textContent(),/영업 종료.*제공 5 \/ 5건/);
 const score=Number((await page.locator('.dr-summary').textContent()).match(/종료 · (\d+)/)[1]);assert.ok(score>=400,score);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel_cook_dinner_rush_v1')).lunch),score);
 assert.equal(await page.evaluate(()=>localStorage.getItem('formwheel_cook_book_v1')),'{}');
 assert.equal(await page.evaluate(()=>document.getElementById('dinnerRush').scrollWidth<=document.getElementById('dinnerRush').clientWidth+1),true,'rush horizontal overflow');
 assert.deepEqual(errors,[]);
 await page.reload();await page.locator('#dr-start').waitFor({state:'visible'});assert.match(await page.locator('.dr-best').textContent(),new RegExp('최고 '+score+'점'));
 // Return to the normal app and verify the existing free mode + solo UI still operate.
 await page.locator('nav a[href="./index.html"]').click();assert.equal(await page.locator('#dinnerRush').isVisible(),false);
 assert.equal(await page.locator('#inventory .ing').count()>0,true);
 await page.locator('#inventory .ing').first().click();assert.equal(await page.locator('#counter .food').count(),1);
 await page.locator('#soloStart').click();assert.equal(await page.locator('#soloExit').isVisible(),true);
 await page.locator('#soloExit').click();assert.equal(await page.locator('#soloExit').isVisible(),false);
 await page.goto(url+'/index.html?battleEmbed=1&mode=dinner-rush');assert.equal(await page.locator('#dinnerRush').isVisible(),false);assert.equal(await page.evaluate(()=>typeof window.setCookBattleRules),'function');
 assert.deepEqual(errors,[]);
 await context.close();console.log('PASS '+width+'px full 5-order dinner rush, pause/record, normal+solo/battle entry, score '+score);
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
