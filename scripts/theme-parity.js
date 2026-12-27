/* Compare the same real pages after toggling appearance, rather than comparing
   two unrelated screenshots. Exercise navigation and preserve active UI state. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const origin=process.env.SITE_URL||'http://127.0.0.1:4173';
const pages=[
  ...fs.readdirSync(root).filter(p=>p.endsWith('.html')).map(p=>p==='index.html'?'/':'/'+p),
  ...fs.readdirSync(path.join(root,'projects')).filter(p=>p.endsWith('.html')).map(p=>'/projects/'+p)
];
const results=[],issues=[];
const toggleSelector='.cosmic-shared-toggle';
async function theme(page,expected){
  await page.waitForFunction(value=>document.documentElement.dataset.theme===value,expected);
  const t=page.locator(toggleSelector);
  assert.equal(await t.count(),1,'one shared appearance control');
  assert.equal(await t.getAttribute('aria-pressed'),String(expected==='dark'));
  assert.equal(await t.getAttribute('aria-label'),expected==='dark'?'Switch to light mode':'Switch to dark mode');
  assert.equal(await t.locator('.theme-icon').textContent(),expected==='dark'?'☀':'☾');
  assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'),expected==='dark'?'#211a3b':'#fffbfd');
  const box=await t.boundingBox();
  assert(box&&box.width>=44&&box.height>=44,'appearance control must have a 44px target');
  const decoration=await t.evaluate(el=>({after:getComputedStyle(el,'::after').content,
    before:getComputedStyle(el,'::before').content}));
  assert(['none','normal','""'].includes(decoration.after),'legacy generated icon must not appear beside the theme icon');
  const mediaMats=await page.evaluate(()=>[...document.querySelectorAll('#selected-work .work-card>figure,.project-directory-grid .directory-card-visual')].map(el=>({background:getComputedStyle(el).backgroundColor,scheme:getComputedStyle(el.querySelector('img')||el).colorScheme})));
  for(const mat of mediaMats){
    assert.equal(mat.background,'rgba(0, 0, 0, 0)','media matte must reveal the surrounding card');
    assert.equal(mat.scheme,expected,'the embedded artwork must inherit the selected color scheme');
  }
  if(page.viewportSize().width<=490){
    const icon=await t.locator('.theme-icon').boundingBox();
    assert(icon&&Math.abs(icon.x+icon.width/2-(box.x+box.width/2))<=1,'mobile theme icon must be centered');
  }
}
async function snap(page){
  // Wait for the next two rendered frames so native controls and fonts settle.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  return page.evaluate(()=>{
    const sel='main, main h1,main h2,main h3,main a[href],main input,main button,main select,main textarea,main summary,main img,main canvas,main iframe,.cosmic-site-header,.cosmic-site-brand,.cosmic-shared-toggle,.cosmic-desktop-links a,.cosmic-mobile-menu summary,.cosmic-mobile-links a,.site-shared-footer';
    const round=n=>Math.round(n*10)/10;
    const nodes=[...document.querySelectorAll(sel)].map(el=>{
      const c=getComputedStyle(el),r=el.getBoundingClientRect(),isImg=el.tagName==='IMG';
      return {
        tag:el.tagName,id:el.id,visible:r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none',
        rect:[r.x+scrollX,r.y+scrollY,r.width,r.height].map(round),
        font:[c.fontSize,c.lineHeight,c.fontWeight],
        href:el.getAttribute('href'),src:el.getAttribute('src'),
        state:el.matches('.cosmic-shared-toggle')?null:{
          value:el.matches('input,select,textarea')?el.value:null,
          checked:el.matches('input[type=checkbox],input[type=radio]')?el.checked:null,
          disabled:!!el.disabled,selected:el.getAttribute('aria-selected'),
          pressed:el.getAttribute('aria-pressed'),
          open:el.matches('summary')?el.parentElement.open:null
        },
        image:isImg?[c.filter,c.mixBlendMode,c.opacity,c.objectFit]:null
      };
    });
    const diagnostics=[...document.querySelectorAll('main,main *')].map(el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return {name:el.tagName+' '+(el.id||el.getAttribute('class')||el.textContent.trim().slice(0,35)),height:round(r.height),style:[c.display,c.height,c.lineHeight,c.marginTop,c.marginBottom,c.paddingTop,c.paddingBottom,c.borderTopWidth,c.borderBottomWidth]};});
    return {nodes,diagnostics,mainText:document.querySelector('main')?.innerText,hash:location.hash,
      width:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth};
  });
}
function compare(a,b){
  assert.equal(a.mainText,b.mainText,'main content changed');
  assert.equal(a.hash,b.hash,'navigation or filter state changed');
  assert.equal(a.nodes.length,b.nodes.length,'visible experience must include the same elements');
  assert(a.width<=a.viewport+2&&b.width<=b.viewport+2,'horizontal overflow');
  for(let i=0;i<a.nodes.length;i++){
    const x=a.nodes[i],y=b.nodes[i],label=x.tag+' '+(x.id||x.href||x.src||'#'+i);
    assert.equal(x.visible,y.visible,label+': visibility changed');
    assert.deepEqual(x.state,y.state,label+': control state changed');
    assert.deepEqual(x.image,y.image,label+': image appearance changed');
    if(!x.visible)continue;
    assert.deepEqual(x.font,y.font,label+': typography changed');
    for(let n=0;n<4;n++)assert(Math.abs(x.rect[n]-y.rect[n])<=3,label+': layout shifted '+JSON.stringify([x.rect,y.rect]));
  }
}
async function navContrast(page){
  const failed=await page.evaluate(()=>{
    function rgb(s){const m=s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;}
    const lum=c=>c.slice(0,3).map(n=>{n/=255;return n<=0.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
    const visible=el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
    const elements=[...document.querySelectorAll('.cosmic-site-header a,.cosmic-site-header .cosmic-theme-switch,.cosmic-mobile-menu summary')].filter(visible);
    return elements.flatMap(el=>{
      const f=rgb(getComputedStyle(el).color);
      let bg=null, cur=el;
      while(cur&&!bg){const c=rgb(getComputedStyle(cur).backgroundColor);if(c&&c[3]===1)bg=c;cur=cur.parentElement}
      if(!f||!bg)return [];
      const a=lum(f),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      return ratio<4.5?[{text:el.textContent.trim(),ratio}]:[];
    });
  });
  assert.deepEqual(failed,[],'navigation text contrast');
}
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
  try{
    for(const width of [390,1440]){
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:'light',reducedMotion:'reduce'});
      // Remote reference assets and optional fonts are tested elsewhere; keep
      // layout comparison deterministic and independent of third-party timing.
      await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
      const page=await context.newPage();
      for(const route of pages){
        const label=route+' @ '+width;
        try{
          await page.goto(origin+route,{waitUntil:'load'});
          await page.evaluate(()=>document.fonts.ready);
          await theme(page,'light');
          const menu=page.locator('.cosmic-mobile-menu summary');
          if(await menu.isVisible())await menu.click();
          await page.locator(toggleSelector).focus();
          await navContrast(page);
          const light=await snap(page);
          await page.locator(toggleSelector).press('Space');
          await theme(page,'dark');
          await navContrast(page);
          const dark=await snap(page);
          try{compare(light,dark)}catch(error){
            const differences=light.diagnostics.flatMap((x,i)=>{const y=dark.diagnostics[i];return y&&Math.abs(x.height-y.height)>0.2?[{light:x,dark:y}]:[];});
            console.error('Height diagnostics:',JSON.stringify(differences.slice(0,20)));
            throw error;
          }
          assert(await page.locator(toggleSelector).evaluate(el=>document.activeElement===el),'keyboard focus lost');
          await page.locator(toggleSelector).press('Space');
          await theme(page,'light');
          results.push({page:route,width,elements:light.nodes.length});
          console.log('PASS',label,light.nodes.length+' matched elements');
        }catch(error){
          issues.push(label+': '+error.message);
          console.error('FAIL',issues.at(-1));
          // Return the next page to light through the normal saved preference.
          await page.evaluate(()=>localStorage.setItem('kailani-theme','light')).catch(()=>{});
        }
      }
      await context.close();
    }
    const c=await browser.newContext({viewport:{width:390,height:900},colorScheme:'dark',reducedMotion:'reduce'});
    const page=await c.newPage();
    await page.goto(origin+'/projects/index.html');
    await theme(page,'dark'); // fresh visitor follows device preference
    const link=page.url();
    await page.locator(toggleSelector).click();
    await theme(page,'light');
    assert.equal(page.url(),link);
    const other=await c.newPage();
    await other.goto(origin+'/workbench.html');
    await theme(other,'light'); // preference survives navigation
    await other.locator('#wb-tab-lights').click();
    await other.locator('#lights-scene').selectOption('warm');
    const scene=await other.locator('#lights-scene').inputValue();
    await other.locator(toggleSelector).click();
    await theme(other,'dark');
    await theme(page,'dark'); // existing tab reacts without reloading
    assert.equal(await other.locator('#lights-scene').inputValue(),scene);
    assert.equal(await other.locator('#wb-tab-lights').getAttribute('aria-selected'),'true');
    await other.goto(origin+'/robotics-experiment.html');
    await theme(other,'dark');
    const before=await other.locator('#exp-summary').innerText();
    await other.locator(toggleSelector).click();
    await theme(other,'light');
    assert.equal(await other.locator('#exp-summary').innerText(),before);
    assert.equal(await other.locator('#exp-csv').isEnabled(),true);
    await other.reload();
    await theme(other,'light');
    await c.close();
    console.log('PASS fresh-device preference, saved navigation, cross-tab synchronization and simulation state.');
  }catch(error){issues.push(error.message);console.error('FAIL',error.message)}
  finally{await browser.close()}
  const out=path.join(root,'quality-artifacts');fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'theme-parity.json'),JSON.stringify({comparisons:results,issues},null,2));
  console.log(results.length+'/'+(pages.length*2)+' theme pairs verified; '+issues.length+' issues.');
  if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
