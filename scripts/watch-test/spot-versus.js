const { chromium } = require('playwright');
const OUT=require('os').tmpdir()+'/';
const B='http://localhost:3999/games/hx/';
const tapAt = async (p, side, x, y) => { const box = await p.locator('[role=img]').nth(side).boundingBox(); await p.mouse.click(box.x + x*box.width, box.y + y*box.height); };
const until = async (p, what, fn, ms=15000) => { const t0=Date.now(); while(Date.now()-t0<ms){ if (await fn().catch(()=>false)) { console.log('PASS', what, ((Date.now()-t0)/1000).toFixed(1)+'s'); return true;} await p.waitForTimeout(250);} console.log('FAIL', what); return false; };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:1280,height:900} });
  const errs=[]; const S = await ctx.newPage(); S.on('pageerror',e=>errs.push('S '+e.message));
  const K = await ctx.newPage(); K.on('pageerror',e=>errs.push('K '+e.message));
  await S.goto(B+'room',{waitUntil:'networkidle',timeout:120000}); await K.goto(B+'tutor',{waitUntil:'networkidle',timeout:120000});
  await until(K,'lesson page shows nothing before she hosts', async()=> (await K.getByRole('button',{name:'Join'}).count())===0, 3000);
  // student hosts
  await S.getByRole('button',{name:/Spot the Difference/}).click(); await S.waitForTimeout(600);
  await S.getByRole('button',{name:'vs Mr Ken'}).click(); await S.getByText(/^Medium:/).click(); await S.getByRole('button',{name:'Start'}).click();
  await until(S,'student sees waiting', async()=> (await S.getByText('Waiting for Mr Ken…').count())>0);
  await until(K,'Mr Ken gets the invite', async()=> (await K.getByText(/Angela wants to play Spot the Difference/).count())>0);
  await K.screenshot({path:OUT+'vs-invite.png'});
  await K.getByRole('button',{name:'Join'}).click();
  await until(S,'game starts on her screen', async()=> (await S.locator('[role=img]').count())===2);
  await until(K,'game starts on his screen', async()=> (await K.locator('[role=img]').count())===2);
  const sd = await S.evaluate(()=>window.__spot.diffs.map(d=>[d.cx,d.cy])); const kd = await K.evaluate(()=>window.__spot.diffs.map(d=>[d.cx,d.cy]));
  console.log(JSON.stringify(sd)===JSON.stringify(kd) ? 'PASS same puzzle on both screens' : 'FAIL different puzzles');
  // she finds 0, he finds 1, both tap 2 at once
  await tapAt(S,0,sd[0][0],sd[0][1]);
  await until(K,'her find shows on his screen (orange)', async()=> (await K.locator('[aria-label="1 of 8 found"]').count())>0);
  await tapAt(K,1,sd[1][0],sd[1][1]);
  await until(S,'his find shows on her screen', async()=> (await S.locator('[aria-label="2 of 8 found"]').count())>0);
  await Promise.all([tapAt(S,0,sd[2][0],sd[2][1]), tapAt(K,0,sd[2][0],sd[2][1])]);
  await S.waitForTimeout(3500);
  const sc = async (p)=> p.evaluate(()=>[...document.querySelectorAll('span.rounded-full span.font-sport')].map(e=>e.textContent).join('-'));
  console.log('after a tie-tap, scores agree:', await sc(S), await sc(K));
  await S.screenshot({path:OUT+'vs-student.png'}); await K.screenshot({path:OUT+'vs-tutor.png'});
  // wrong tap waits
  // finish: student takes 3,4,5,6 → she reaches 5 (or 4 if she lost the tie)
  for (const i of [3,4,5,6,7]) { if (!(await S.locator('[role=img]').count())) break; await tapAt(S,0,sd[i][0],sd[i][1]); await S.waitForTimeout(300); }
  await until(S,'her result', async()=> (await S.getByText(/You win!|wins!|draw/).count())>0);
  await until(K,'his result', async()=> (await K.getByText(/Angela wins!|You win!|draw/).count())>0);
  await K.screenshot({path:OUT+'vs-tutor-end.png'});
  // rematch from Mr Ken
  await K.getByRole('button',{name:'New puzzle'}).click();
  await until(K,'new puzzle on his screen', async()=> (await K.locator('[aria-label="0 of 8 found"]').count())>0, 15000);
  await until(S,'new puzzle on her screen', async()=> (await S.locator('[aria-label="0 of 8 found"]').count())>0, 15000);
  const sd2 = await S.evaluate(()=>window.__spot.diffs.map(d=>[d.cx,d.cy])); const kd2 = await K.evaluate(()=>window.__spot.diffs.map(d=>[d.cx,d.cy]));
  console.log(JSON.stringify(sd2)===JSON.stringify(kd2) && JSON.stringify(sd2)!==JSON.stringify(sd) ? 'PASS rematch: same new puzzle' : 'FAIL rematch puzzle');
  // he reloads his page mid-game → invite again, rejoin keeps score
  await tapAt(S,0,sd2[0][0],sd2[0][1]); await S.waitForTimeout(500);
  await K.reload({waitUntil:'networkidle'});
  await until(K,'after his reload: rejoin offered', async()=> (await K.getByRole('button',{name:'Rejoin'}).count())>0, 8000);
  await K.getByRole('button',{name:'Rejoin'}).click();
  await until(K,'after rejoining, he sees her earlier find', async()=> (await K.locator('[aria-label="1 of 8 found"]').count())>0, 8000);
  await until(S,'her screen says he is back', async()=> (await S.getByText('Playing Mr Ken online ✓').count())>0, 8000);
  // a lost message: his find goes missing once, then is sent again
  await fetch('http://localhost:4013/drop?n=1');
  await tapAt(K,0,sd2[1][0],sd2[1][1]);
  await until(S,'his find reaches her', async()=> (await S.locator('[aria-label="2 of 8 found"]').count())>0, 8000);
  // lost messages: drop his claim once
  // she leaves
  await S.getByRole('button',{name:'Leave'}).click();
  await until(K,'he is told she left', async()=> (await K.getByText('Angela left the game.').count())>0, 15000);
  console.log('errors', errs.slice(0,5)); await b.close(); })();
