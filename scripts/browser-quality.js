/* Responsive, image and WCAG browser checks for the professional portfolio. */
'use strict';
const { chromium }=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'quality-artifacts');
const screenshotDir=path.join(out,'screenshots');
fs.mkdirSync(screenshotDir,{recursive:true});
const origin=process.env.SITE_URL || 'http://127.0.0.1:4173';
const slugs=['nasa','leg','thermal','vna','iverify','ur3e','fingerprint',
  'alu','controls','dmx','hall','huemotion','motor','powershell','prodriver','vhdl'];
const cases=[
  {path:'/selected-portfolio.html',width:1440,images:true},
  {path:'/selected-portfolio.html',width:390,theme:'dark',images:true},
  ...['regolith','contact-mechanics','instron'].flatMap(slug=>[{path:'/projects/'+slug+'.html',width:1440},{path:'/projects/'+slug+'.html',width:390,theme:'dark'}]),
  {path:'/',width:1440,screenshot:true,images:true},
  {path:'/404.html',width:390,screenshot:true},
  {path:'/',width:768},
  {path:'/',width:390,screenshot:true,images:true},
  {path:'/',width:320},
  {path:'/research.html',width:1440,screenshot:true},
  {path:'/research.html',width:320},
  {path:'/about.html',width:1440,images:true},
  {path:'/about.html',width:390,images:true},
  {path:'/about.html',width:320,theme:'dark',images:true},
  {path:'/academic-cv.html',width:1440},
  {path:'/academic-cv.html',width:320},
  {path:'/resume.html',width:1440},
  {path:'/resume.html',width:390},
  {path:'/projects/index.html',width:1440,screenshot:true},
  {path:'/projects/index.html',width:390},
  {path:'/workbench.html',width:1440},
  {path:'/workbench.html',width:320},
  {path:'/robotics-experiment.html',width:1440,screenshot:true},
  {path:'/robotics-experiment.html',width:390,screenshot:true},
  {path:'/robotics-experiment.html',width:320},
  ...slugs.map(slug=>({path:'/projects/'+slug+'.html',width:390,screenshot:slug==='thermal'})),
  {path:'/projects/thermal.html',width:320,screenshot:true},
  {path:'/',width:1440,screenshot:true,theme:'dark'},
  {path:'/404.html',width:390,theme:'dark'},
  {path:'/',width:390,screenshot:true,theme:'dark'},
  {path:'/research.html',width:390,screenshot:true,theme:'dark'},
  {path:'/projects/index.html',width:390,screenshot:true,theme:'dark'},
  ...slugs.flatMap(slug=>[390,1440].map(width=>({
    path:'/projects/'+slug+'.html',width,theme:'dark',screenshot:slug==='thermal'&&width===390
  }))),
  {path:'/workbench.html',width:390,theme:'dark'},
  {path:'/robotics-experiment.html',width:390,theme:'dark',screenshot:true},
  {path:'/academic-cv.html',width:390,theme:'dark'},
  {path:'/resume.html',width:390,theme:'dark'},
  ...['/', '/research.html', '/projects/index.html', '/projects/nasa.html',
    '/workbench.html', '/robotics-experiment.html', '/academic-cv.html', '/resume.html']
    .map(path=>({path,width:390,theme:'invalid'}))
];
const issues=[];
const reports=[];
function note(s){issues.push(s);console.error('::error::'+s)}
function label(test){return (test.path==='/'?'home':test.path.replace(/^\//,'').replace(/\//g,'-'))+'-'+test.width+(test.theme?'-'+test.theme:'')}
async function checkPrintLayout(page,name,researchPage=false,nasaPage=false){
  // Test actual Chromium print output, including when the saved theme is dark.
  await page.emulateMedia({media:'print'});
  try{
    if(!researchPage){
      // An on-demand print stylesheet can finish loading after media switches.
      await page.waitForFunction(()=>[...document.styleSheets].some(sheet=>
        sheet.href?.includes('/projects/case-print.css') &&
        [...sheet.cssRules].some(rule=>rule.conditionText==='print')),null,{timeout:8000});
    }
    await page.waitForTimeout(220);
    const printed=await page.evaluate(isResearch=>{
      const get=selector=>document.querySelector(selector);
      const style=selector=>get(selector)?getComputedStyle(get(selector)):null;
      const color=isResearch?style('.research-deck'):style('.project-evidence-first__item p');
      const footer=isResearch?style('.research-footer'):style('.footer');
      const nav=style('.cosmic-site-header');
      const critical=isResearch?style('.research-concept__boundary'):style('.project-evidence-first');
      return {
        title:get('h1')?.textContent.trim(),
        printMedia:matchMedia('print').matches,
        theme:document.documentElement.dataset.theme,
        printSheet:document.querySelector('link[href*="case-print.css"]')?.media||null,
        printSheetLoaded:[...document.styleSheets].some(sheet=>sheet.href?.includes('/projects/case-print.css')),
        printSelectorMatches:document.querySelectorAll('html[data-theme="dark"] body.project-page.project-page').length,
        nav:nav?.display,footer:footer?.display,
        background:getComputedStyle(document.body).backgroundColor,
        foreground:color?.color,critical:critical?.display,
        emphasis:style('.research-concept h2 em')?.color||null,
        disclaimer:style('.nasa-disclaimer')?.display||null,
        sourceLinks:document.querySelectorAll('main a[href^="https://"]').length
      };
    },researchPage);
    if(printed.nav!=='none' || printed.footer!=='none' ||
      printed.background!=='rgb(255, 255, 255)' ||
      printed.foreground!=='rgb(17, 17, 17)' ||
      printed.critical==='none' || !printed.title)
      note(name+': print styles do not provide a readable, uncluttered document '+JSON.stringify(printed));
    if(nasaPage&&printed.disclaimer==='none')
      note(name+': the NASA affiliation disclaimer must remain visible in print');
    if(researchPage&&printed.emphasis!=='rgb(17, 17, 17)')
      note(name+': research headings need readable print emphasis in dark mode');
    const pdf=await page.pdf({format:'A4',printBackground:false});
    if(pdf.length<5000 || pdf.subarray(0,5).toString()!=='%PDF-')
      note(name+': browser Save as PDF did not generate a valid document');
  } finally {
    await page.emulateMedia({media:'screen'});
  }
}

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
  try {
    for(const test of cases) {
      const context=await browser.newContext({
        viewport:{width:test.width,height:900},
        colorScheme:'light',
        reducedMotion:'reduce',
        deviceScaleFactor:1
      });
      if(test.theme==='invalid'){
        await context.addInitScript(()=>{try{localStorage.setItem('kailani-theme','invalid-value')}catch(_){}});
      }
      if(test.theme==='dark'){
        await context.addInitScript(()=>{try{localStorage.setItem('kailani-theme','dark')}catch(_){}});
      }
      const page=await context.newPage();
      const name=label(test);
      let earlyTheme;
      if(test.theme==='dark' && ['/', '/academic-cv.html', '/resume.html'].includes(test.path)){
        // Observe the saved preference before the deferred toggle script is delivered.
        await page.route(url=>url.pathname.endsWith('/unified-theme.js'),async route=>{
          await page.locator('link[rel="stylesheet"]').first().waitFor({state:'attached'});
          earlyTheme=await page.locator('html').getAttribute('data-theme');
          await route.continue();
        });
      }
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      try {
        const response=await page.goto(origin+test.path,{waitUntil:'domcontentloaded',timeout:40000});
        if(!response || response.status()>=400)note(name+': document did not load');
        await page.waitForTimeout(230);
        if(test.theme==='invalid'){
          const chosen=await page.locator('html').getAttribute('data-theme');
          if(chosen!=='light')note(name+': invalid preference should fall back to light mode');
        }
        if(test.theme==='dark'){
          const chosen=await page.locator('html').getAttribute('data-theme');
          if(chosen!=='dark')note(name+': dark theme did not initialize');
          if(['/', '/academic-cv.html', '/resume.html'].includes(test.path) && earlyTheme!=='dark')
            note(name+': saved dark theme was not applied before the deferred script');
        }
        const expectedThemeColor=test.theme==='dark'?'#211a3b':'#fffbfd';
        const actualThemeColor=await page.locator('meta[name="theme-color"]').getAttribute('content');
        if(actualThemeColor!==expectedThemeColor)
          note(name+': browser theme-color mismatch, got '+actualThemeColor);
        if(test.width===1440 && !test.theme && ['/', '/workbench.html'].includes(test.path)){
          const toggle=page.locator(test.path==='/'?'.cosmic-shared-toggle':'#wb-theme');
          await toggle.click();
          if(await page.locator('html').getAttribute('data-theme')!=='dark' ||
            await page.locator('meta[name="theme-color"]').getAttribute('content')!=='#211a3b')
            note(name+': switching to dark mode did not synchronize browser theme color');
          await toggle.click();
          if(await page.locator('html').getAttribute('data-theme')!=='light' ||
            await page.locator('meta[name="theme-color"]').getAttribute('content')!=='#fffbfd')
            note(name+': switching to light mode did not synchronize browser theme color');
        }
        const state=await page.evaluate(()=>{
          const doc=document.documentElement;
          const viewport=doc.clientWidth;
          const full=Math.max(doc.scrollWidth,document.body.scrollWidth);
          const h1=document.querySelectorAll('h1').length;
          return {viewport,full,h1,bodyText:document.body.innerText.length};
        });
        const design=await page.evaluate(()=>{
          const root=getComputedStyle(document.documentElement),foot=document.querySelector('footer.site-shared-footer');
          const links=[...foot?.querySelectorAll('nav[aria-label="Footer navigation"] a')||[]].map(link=>link.textContent.trim());
          const tint=document.querySelector('.directory-card-visual--paper');
          return {radius:root.getPropertyValue('--site-radius').trim(),links,tint:tint?getComputedStyle(tint,'::after').display:null};
        });
        if(design.radius!=='12px'||design.links.join('|')!=='Home|Research|Projects|About|Résumé|Back to top')note(name+': common visual system or shared footer missing');
        if(design.tint&&design.tint!=='none')note(name+': directory image tint must stay disabled');
        if(state.full>state.viewport+3)note(name+': horizontal overflow '+state.full+'px / '+state.viewport+'px');
        if(state.h1!==1)note(name+': expected one page-level heading, found '+state.h1);
        if(state.bodyText<150)note(name+': unexpectedly little readable content');
        if(errors.length)note(name+': JavaScript error: '+errors.join('; ').slice(0,320));
        if(test.path==='/research.html' || test.path.startsWith('/projects/')){
          const structured=await page.evaluate(()=>{
            const node=document.querySelector('script[data-portfolio-structured]');
            if(!node)return {missing:true};
            try{
              const data=JSON.parse(node.textContent);
              return {
                type:data['@type'],url:data.url,
                canonical:document.querySelector('link[rel="canonical"]')?.href,
                breadcrumbs:data.breadcrumb?.itemListElement?.length,
                entries:data.mainEntity?.itemListElement?.length
              };
            }catch(error){return {error:String(error)}}
          });
          const isArchive=test.path==='/projects/index.html';
          if(structured.missing || structured.error ||
            structured.type!==(isArchive?'CollectionPage':'WebPage') ||
            structured.url!==structured.canonical ||
            structured.breadcrumbs!==(isArchive?2:test.path==='/research.html'?2:3) ||
            (isArchive&&structured.entries!==21))
            note(name+': structured page metadata or breadcrumbs do not match visible content');
          if(!isArchive){
            const print=page.locator('button[data-print-page]');
            if(await print.count()!==1 || !await print.isVisible())
              note(name+': print/Save as PDF action is not available');
            if((test.path==='/research.html'&&test.width===1440&&!test.theme) ||
              (test.path==='/projects/nasa.html'&&test.width===390&&test.theme==='dark')){
              await page.evaluate(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++}});
              await print.click();
              if(await page.evaluate(()=>window.__printCalls)!==1)
                note(name+': print control did not invoke browser print');
            }
          }
        }
        if(/\/projects\/(regolith|contact-mechanics|instron)\.html$/.test(test.path)){
          const demo=page.locator('[data-research-demo]');
          if(!await demo.locator('[data-demo-live]').isVisible())note(name+': educational model not initialized');
          else{const before=await demo.locator('[data-demo-summary]').textContent();await demo.locator('input').focus();await page.keyboard.press('ArrowRight');if(await demo.locator('[data-demo-summary]').textContent()===before)note(name+': model did not update');}
        }
        if(test.path==='/robotics-experiment.html'){
          const summary=page.locator('#exp-batch-summary .exp-metric');
          await page.locator('#exp-status').filter({hasText:'Simulation complete'}).waitFor();
          if(await summary.count()!==3 ||
             await page.locator('#exp-sensitivity-rows tr').count()!==5 ||
             await page.locator('#exp-error-plot path').count()!==2)
            note(name+': numerical trials, sensitivity table, or error chart missing');
        }
        if(test.path==='/404.html'){
          if(!await page.locator('meta[name="robots"][content="noindex"]').count())
            note(name+': missing noindex directive on custom 404 page');
          if(!await page.locator('a[href="projects/index.html"]').count())
            note(name+': not-found page needs a way back to projects');
        }
        if(test.path==='/') {
          const cards=await page.locator('.work-card').count();
          if(cards!==3)note(name+': expected three curated project cards, found '+cards);
          const mediaLabels=page.locator('.work-card figure .work-media-note');
          if(await mediaLabels.count()!==3)note(name+': expected a visible provenance label on each project');
          else {
            const visible=await mediaLabels.evaluateAll(els=>els.every(el=>{
              const s=getComputedStyle(el),r=el.getBoundingClientRect();
              return s.visibility==='visible'&&s.display!=='none'&&r.width>0&&r.height>0;
            }));
            if(!visible)note(name+': a project visual provenance label is not visible');
          }
          const resultBorders=await page.locator('#selected-work .work-card').evaluateAll(cards=>
            cards.every(card=>{
              const style=getComputedStyle(card.querySelector('.work-result'));
              return parseFloat(style.lineHeight)>=18 && parseFloat(style.fontSize)>=13;
            }));
          if(!resultBorders)note(name+': project outcomes need readable text');
          const gridLayout=await page.locator('#selected-work .work-grid').evaluate(grid=>{
            const list=[...grid.querySelectorAll('.work-card')];
            const media=list.map(card=>card.querySelector('figure')?.getBoundingClientRect().height||0);
            const rects=list.map(card=>card.getBoundingClientRect());
            return {
              columns:getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length,
              mediaRange:Math.max(...media)-Math.min(...media),
              pairsAligned:rects.every(r=>Math.abs(r.top-rects[0].top)<2),
              equalCardRows:rects.every(r=>Math.abs(r.height-rects[0].height)<2)
            };
          });
          if(test.width>980){
            if(gridLayout.columns!==3 || !gridLayout.pairsAligned || !gridLayout.equalCardRows ||
               gridLayout.mediaRange>2)
              note(name+': three featured projects are not evenly aligned in one desktop row');
          } else if(gridLayout.columns!==1 || gridLayout.mediaRange>2){
            note(name+': featured projects should stack with even media heights on narrow screens');
          }
          const intro=await page.locator('#hero-title').textContent();
          if(!intro.includes('reliable robots'))note(name+': main engineering focus not visible');
          if(await page.locator('#bookshelf, #robot-lab, #repo-orbit-shell, #case-explorer').count())
            note(name+': redundant homepage section still present');
          if(await page.locator('a[href="projects/index.html"]').count()<1 ||
            await page.locator('a[href="resume.html#cv-documents"]').count()<1 ||
            await page.locator('a[href="resume.html"]').count()<1)
            note(name+': required portfolio navigation missing');
          if(test.width===390) {
            const nav=await page.locator('nav.cosmic-site-nav').isVisible();
            const menu=page.locator('.cosmic-mobile-menu summary');
            const visible=await menu.isVisible();
            if(nav && visible) await menu.click();
            const homeLink=visible && await page.locator('.cosmic-mobile-links a[href="index.html"]').isVisible();
            const labels=await page.locator(".cosmic-mobile-links a").allTextContents();
            if(labels.join("|")!=="Home|Research|Projects|About|Résumé")note(name+": mobile menu must have five requested links");
            if(!nav || !visible || !homeLink)note(name+': mobile navigation is not accessible');
            if(visible && homeLink){
              await menu.press('Escape');
              const closedOnEscape=await page.locator('.cosmic-mobile-menu').evaluate(el=>!el.open);
              const focusReturned=await menu.evaluate(el=>document.activeElement===el);
              if(!closedOnEscape || !focusReturned)
                note(name+': Escape did not close the menu and return focus');
              await menu.click();
              await page.locator('.cosmic-mobile-links a[href="index.html"]').click();
              if(await page.locator('.cosmic-mobile-menu').evaluate(el=>el.open))
                note(name+': mobile menu did not close after following the Home link');
              if(new URL(page.url()).pathname!=='/index.html')
                note(name+': mobile Home link did not navigate');
            }
          }
        }
        if(test.path.startsWith('/projects/')) {
          const bundle=await page.evaluate(()=>{
            const refs=[...document.querySelectorAll('link[rel="stylesheet"]')]
              .map(link=>link.getAttribute('href')||'');
            return {
              lean:refs.some(ref=>ref.includes('portfolio-projects.css?v=')),
              legacy:refs.some(ref=>ref.split('?')[0].endsWith('/portfolio.css')),
              rulesLoaded:[...document.styleSheets].some(sheet=>
                sheet.href?.includes('/portfolio-projects.css')),
              paper:getComputedStyle(document.querySelector('.project-paper')).display
            };
          });
          if(!bundle.lean || bundle.legacy || !bundle.rulesLoaded ||
            bundle.paper==='none')
            note(name+': project styles should load the dedicated lean bundle without hiding content');
        }
        if(test.path==='/projects/index.html') {
          const toolbarGap=await page.evaluate(()=>{
            const input=document.querySelector('#directory-search');
            const filters=document.querySelector('.directory-filter-set');
            return filters.getBoundingClientRect().top-input.getBoundingClientRect().bottom;
          });
          if(toolbarGap>30||toolbarGap<0)
            note(name+': project search and filters should sit together, gap '+Math.round(toolbarGap)+'px');
          const more=page.locator('#directory-more');
          if(await more.evaluate(el=>el.open)||await page.locator('#project-archive').evaluate(el=>el.open))note(name+': secondary browsing controls must start collapsed');
          if(await page.locator('.detail-heading h1').textContent()!=='Engineering projects')note(name+': archive heading should be compact');
          await more.locator('summary').click();
          const badges=await page.locator('[data-gallery-filter]').evaluateAll(buttons=>
            Object.fromEntries(buttons.map(button=>[
              button.dataset.galleryFilter,
              Number(button.querySelector('.directory-filter-count')?.textContent)
            ])));
          if(badges.all!==21 || badges.research!==2 || badges.source!==5 || badges.perception!==2)
            note(name+': initial discipline counts should cover all 21 indexed entries');
          const archiveMedia=await page.locator('.project-directory-grid img')
            .evaluateAll(imgs=>imgs.map(img=>({
              loading:img.getAttribute('loading'),
              priority:img.getAttribute('fetchpriority'),
              alt:img.getAttribute('alt'),
              width:img.getAttribute('width'),
              height:img.getAttribute('height')
            })));
          if(archiveMedia.length!==19 ||
            archiveMedia.some((m,i)=>m.loading!=='lazy' ||
              (i>=3?m.priority!=='low':m.priority==='low') ||
              !m.alt || !m.width || !m.height))
            note(name+': offscreen archive illustrations should retain lazy loading, provenance and low network priority');
          const jumpLinks=page.locator('#directory-jump [data-directory-jump]');
          const initialJumps=await jumpLinks.evaluateAll(links=>
            Object.fromEntries(links.map(link=>[
              link.dataset.directoryJump,
              Number(link.querySelector('.directory-jump__count')?.textContent)
            ])));
          if(await jumpLinks.count()!==3 || initialJumps['group-featured']!==3 ||
            initialJumps['group-supporting']!==6 || initialJumps['group-archive']!==12 ||
            await page.locator('[data-gallery-category]:visible').count()!==9)
            note(name+': project tiers must show nine priority projects and twelve collapsed archive entries');
          await page.locator('[data-gallery-filter="perception"]').click();
          if(await page.locator('[data-gallery-category]:visible').count()!==2 || await page.locator('[data-brief-category]:visible').count()!==0)note(name+': perception filter must return HueMotion and regolith analysis');
          await page.locator('#directory-clear').click();
          const briefs=page.locator('#additional-project-briefs .directory-brief-card');
          if(await briefs.count()!==2)note(name+': expected two archived project briefs');
          else {
            const briefUrls=await briefs.locator('a').evaluateAll(links=>
              links.map(link=>link.getAttribute('href')));
            for(const target of [
              'instron.html','motor.html#arduino-pi-control'
            ]) if(!briefUrls.includes(target))note(name+': project brief missing destination '+target);
            await page.locator('#project-archive summary').click();
            const gridColumns=await page.locator('#additional-project-briefs .directory-brief-grid')
              .evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
            if(test.width<=720 && gridColumns!==1)
              note(name+': additional briefs must stack on narrow screens');
            await page.locator('#project-archive summary').click();
          }
          // Both main cards and the archived project briefs participate in search.
          const archiveSearch=page.locator('#directory-search');
          for(const [query,title] of [
            ['imagej contamination','Lunar-regolith'],
            ['instron friction','Instron'],
            ['motor generator','DC motor']
          ]) {
            await archiveSearch.fill(query);
            if(query==='imagej contamination'){
              const availableJumps=await page.locator('#directory-jump [data-directory-jump]:visible')
                .evaluateAll(links=>links.map(link=>link.dataset.directoryJump));
              if(availableJumps.length!==1 || availableJumps[0]!=='group-featured' ||
                !await page.locator('#directory-jump [data-directory-jump="group-featured"]')
                  .getAttribute('aria-label').then(text=>text?.includes('1 matching project')))
                note(name+': section shortcuts should hide empty groups after search');
              const counts=await page.locator('[data-gallery-filter]').evaluateAll(buttons=>
                Object.fromEntries(buttons.map(button=>[
                  button.dataset.galleryFilter,
                  Number(button.querySelector('.directory-filter-count')?.textContent)
                ])));
              if(counts.all!==1 || counts.measurement!==1 || counts.source!==0)
                note(name+': filter counts should respond to a live technical search');
            }
            const found=query==='imagej contamination'?page.locator('[data-gallery-category]:visible strong'):page.locator('#additional-project-briefs .directory-brief-card:visible h3');
            if(await found.count()!==1 ||
              !(await found.first().textContent()).includes(title) ||
              await page.locator('#directory-empty').isVisible())
              note(name+': search should find the additional brief for '+query);
          }
          await page.locator('[data-gallery-filter="embedded"]').click();
          if(await page.locator('#additional-project-briefs .directory-brief-card:visible').count()!==1)
            note(name+': category and query together should find the Arduino motor brief');
          await page.locator('#directory-clear').click();
          if(await page.locator('#additional-project-briefs .directory-brief-card:visible').count()!==0 || await page.locator('#project-archive').evaluate(el=>el.open))
            note(name+': resetting search and category should collapse the archive');
          const faculty=page.locator('[data-gallery-filter="research"]');
          if(!await faculty.count()) {
            note(name+': faculty research filter is missing');
          } else {
            await faculty.click();
            const visible=await page.locator('[data-gallery-category]:visible').count();
            const text=await page.locator('#directory-count').textContent();
            const url=new URL(page.url());
            if(visible!==2 || !text.includes('2 of 21') || url.searchParams.get('area')!=='research')
              note(name+': faculty research filter should return two shareable results');
            const cards=await page.locator('[data-gallery-category]:visible').allTextContents();
            if(!cards.some(x=>x.includes('Three-Link')) || !cards.some(x=>x.includes('Virtual Network Analyzer')))
              note(name+': faculty research filter omitted an Honors Signature Experience');
            // Category selections create browser-history steps without one per keystroke.
            await page.evaluate(()=>history.back());
            await page.waitForFunction(()=>!new URLSearchParams(location.search).has('area'));
            await page.waitForFunction(()=>[...document.querySelectorAll('[data-gallery-category]')].every(el=>!el.hidden));
            await page.evaluate(()=>history.forward());
            await page.waitForFunction(()=>new URLSearchParams(location.search).get('area')==='research');
            await page.waitForFunction(()=>[...document.querySelectorAll('[data-gallery-category]')].filter(el=>!el.hidden).length===2);
            const search=page.locator('#directory-search');
            await search.fill('not-a-real-engineering-project-xyz');
            if(await page.locator('[data-gallery-category]:visible').count()!==0 ||
              await page.locator('#directory-jump').isVisible() ||
              !await page.locator('#directory-empty').isVisible() ||
              !new URL(page.url()).searchParams.has('q'))
              note(name+': no-results search should display the empty state and shareable query');
            await search.press('Escape');
            if(await search.inputValue()!=='' ||
              await page.locator('[data-gallery-category]:visible').count()!==2 ||
              new URL(page.url()).searchParams.has('q'))
              note(name+': Escape should clear only the search while retaining faculty filter');
            await page.locator('.detail-heading h1').click();
            await page.keyboard.press('/');
            if(!await search.evaluate(el=>document.activeElement===el))
              note(name+': slash shortcut did not focus project search');
            const clear=page.locator('#directory-clear');
            await clear.click();
            if(await page.locator('[data-gallery-category]:visible').count()!==9 ||
              new URL(page.url()).searchParams.has('area'))
              note(name+': clearing faculty filter did not restore complete archive');
            const source=page.locator('[data-gallery-filter="source"]');
            await source.click();
            const sourceCards=page.locator('[data-gallery-category]:visible');
            if(await sourceCards.count()!==5 ||
              !(await page.locator('#directory-count').textContent()).includes('5 of 21') ||
              new URL(page.url()).searchParams.get('area')!=='source')
              note(name+': public-code filter should show five shareable project results');
            const projectNames=await sourceCards.locator('strong').allTextContents();
            if(!['Three-Link Leg Dynamics','Thermal Controller & Logger','ProDriver Sim','HueMotion','DMX Controller']
              .every(x=>projectNames.some(y=>y.replace(/\s+/g,' ').trim()===x)))
              note(name+': public-code filter omitted a project with verified source');
            await page.locator('#directory-clear').click();
            if(await page.locator('[data-gallery-category]:visible').count()!==9)
              note(name+': clearing public-code filter failed');
            // Search verified technical methods without requiring exact phrase order.
            await search.fill('Jacobian MATLAB');
            const roboticsTitles=await page.locator('[data-gallery-category]:visible strong').allTextContents();
            if(roboticsTitles.length!==2 ||
              !roboticsTitles.some(x=>x.includes('UR3e')) ||
              !roboticsTitles.some(x=>x.includes('Leg Dynamics')))
              note(name+': multiword technical search did not find both kinematics projects');
            await search.fill('python logging');
            const logger=await page.locator('[data-gallery-category]:visible strong').allTextContents();
            if(logger.length!==1 || !logger[0].includes('Thermal'))
              note(name+': technical keyword search did not find Python thermal logging');
            await search.fill('gestures webcam');
            const gestures=await page.locator('[data-gallery-category]:visible strong').allTextContents();
            if(gestures.length!==1 || !gestures[0].includes('HueMotion'))
              note(name+': reordered query should match verified webcam gesture work');
            await search.fill('SOLT S-parameters');
            const calibration=await page.locator('[data-gallery-category]:visible strong').allTextContents();
            if(calibration.length!==1 || !calibration[0].includes('Virtual Network Analyzer'))
              note(name+': punctuation-aware query should find VNA calibration');
            await search.fill('');
            await source.click();
            await search.fill('python');
            const currentLink=page.url();
            await page.context().grantPermissions(['clipboard-read','clipboard-write']);
            await page.locator('#directory-copy-link').click();
            // Clipboard writes are asynchronous; wait for success feedback before
            // reading the clipboard, especially on slower mobile CI workers.
            await page.waitForFunction(()=>
              document.querySelector('#directory-copy-link')?.textContent?.trim()==='Link copied');
            const copied=await page.evaluate(()=>navigator.clipboard.readText());
            if(copied!==currentLink ||
              (await page.locator('#directory-copy-link').textContent()).trim()!=='Link copied')
              note(name+': copy filtered view did not preserve search and category');
            await search.fill('matlab');
            if((await page.locator('#directory-copy-link').textContent()).trim()!=='Copy view link')
              note(name+': copy confirmation did not reset after changing the view');
            await page.locator('#directory-clear').click();
            if(await page.locator('[data-gallery-category]:visible').count()!==9)
              note(name+': clearing combined filters failed');
            const softwareJump=page.locator('#directory-jump [data-directory-jump="group-archive"]');
            if(!await softwareJump.isVisible())
              note(name+': section shortcuts should reappear when filters are cleared');
            else{
              await softwareJump.click();
              if(new URL(page.url()).hash!=='#group-archive' ||
                !await page.locator('#group-archive').isVisible() || !await page.locator('#project-archive').evaluate(el=>el.open))
                note(name+': section shortcut did not navigate to the visible project group');
            }
          }
        }
        if(test.path==='/research.html') {
          const crosswalk=page.locator('#research-evidence-crosswalk');
          if(await crosswalk.count()!==1 ||
            await crosswalk.locator('.research-evidence-crosswalk__item').count()!==3)
            note(name+': research evidence-to-question crosswalk is missing');
          else{
            const columns=await crosswalk.locator('.research-evidence-crosswalk__grid')
              .evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(' ').length);
            const expected=test.width<870?1:3;
            if(columns!==expected)
              note(name+': research crosswalk should use '+expected+' column(s) here');
          }
          const sections=await page.locator('main.research-container > section.research-section[id]')
            .evaluateAll(els=>els.map(el=>el.id));
          if(!['questions','investigations','writing','directions','research-concept'].every((id,index)=>sections[index]===id))
            note(name+': clearly labeled research questions should lead, followed by completed work, publications, and the proposed study');
          if(!await page.locator('#investigations .research-study').count())
            note(name+': documented research card grid is missing');
          if(test.theme==='dark' && test.width===390)
            await checkPrintLayout(page,name,true,false);
        }
        if(test.path.startsWith('/projects/') && !test.path.endsWith('/index.html')) {
          const slug=test.path.split('/').pop().replace('.html','');
          if(['alu','controls','fingerprint','motor','vhdl'].includes(slug)){
            const drawing=page.locator('#'+slug+'-visual-method img');
            if(await drawing.count()!==1 ||
              !await page.locator('#'+slug+'-visual-method figcaption').count())
              note(name+': missing documented method illustration');
            else if(test.width===390 && !test.theme){
              await drawing.scrollIntoViewIfNeeded();
              const image=await drawing.evaluate(async img=>{
                try{await img.decode()}catch(_){}
                return {width:img.naturalWidth,height:img.naturalHeight,
                  alt:img.alt,overflow:img.getBoundingClientRect().right >
                    document.documentElement.clientWidth+3};
              });
              if(!image.width || !image.height || !image.alt || image.overflow)
                note(name+': method diagram did not load or fit the phone viewport');
            }
          }
          if(slug==='vna'){
            const diagnostics=page.locator('#vna-twoport-diagnostics');
            if(await diagnostics.count()!==1 ||
              await diagnostics.locator('.technical-methods__item').count()!==3 ||
              !((await diagnostics.textContent())||'').includes('1.96'))
              note(name+': reconstructed RF diagnostics and example values missing');
          }
          if(slug==='thermal'){
            const table=page.locator('.thermal-source-table-wrap');
            if(await table.count()!==1 ||
              await table.getAttribute('role')!=='region' ||
              await table.getAttribute('tabindex')!=='0' ||
              await table.locator('tbody tr').count()!==5)
              note(name+': source-backed thermal trend comparison missing or not keyboard accessible');
            if(test.width<=390){
              await table.focus();
              if(!await table.evaluate(el=>el===document.activeElement))
                note(name+': thermal source comparison cannot take keyboard focus');
              await table.press('ArrowRight');
              await page.waitForTimeout(220);
              const left=await table.evaluate(el=>el.scrollLeft);
              if(left<=0)note(name+': thermal comparison table does not scroll with the keyboard');
            }
          }
          if(['leg','vna','ur3e','thermal'].includes(slug) &&
            await page.locator('#'+slug+'-repro-title').count()!==1)
            note(name+': evidence verification checklist missing');
          if(!await page.locator('.project-evidence-first').count())note(name+': case study missing evidence summary');
           if(await page.locator('nav.project-reading-shortcuts, nav.detail-jump').count()!==1)
             note(name+': case study should have one reading navigation');
           if(!(await page.locator('#evidence-summary-title').textContent()).includes('Contribution, evidence, and limitations'))
             note(name+': case study heading should clarify evidence limitations');
           const evidenceFont=await page.locator('.project-evidence-first__item p').first()
             .evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
           if(evidenceFont<14)note(name+': evidence summaries should use readable text');
          const evidenceFacets=await page.locator('.project-evidence-first__item h3').allTextContents();
          if(evidenceFacets.length!==6 ||
            !['Problem','My contribution','Documented result','Engineering tools','Validation method','Limitations']
              .every((label,index)=>evidenceFacets[index]===label || (index===1 && evidenceFacets[index]==='Team contribution')))
            note(name+': engineering evidence summary does not follow the shared six-facet structure');
          if(['/projects/nasa.html','/projects/leg.html','/projects/vna.html','/projects/thermal.html']
            .includes(test.path)) {
            const supporting=page.locator('#project-evidence');
            if(!await supporting.count() || !(await supporting.locator('a').count()))
              note(name+': flagship case study missing an inspectable evidence trail');
          }
          const crumb=page.locator('nav.case-breadcrumb');
          if(!await crumb.count() || !await crumb.isVisible()) {
            note(name+': project breadcrumb missing or hidden');
          } else {
            const current=(await crumb.locator('[aria-current="page"]').textContent())?.trim();
            const title=(await page.locator('h1').textContent())?.trim();
            if(current!==title)note(name+': breadcrumb title and heading differ');
            const archive=crumb.locator('a[href="index.html"]');
            if(!await archive.isVisible())note(name+': project archive breadcrumb link is not visible');
          }
          const returnLink=page.locator('nav.detail-footer a.case-archive-return[href="index.html"]');
          if(!await returnLink.count())note(name+': missing return link to full project directory');
          if(test.theme==='dark' && test.width===1440 &&
            ['/projects/nasa.html','/projects/leg.html'].includes(test.path))
            await checkPrintLayout(page,name,false,test.path==='/projects/nasa.html');
        }
        if(test.images) {
          await page.locator('img').evaluateAll(imgs=>imgs.forEach(img=>{img.loading='eager'}));
          await page.waitForTimeout(350);
          const broken=await page.locator('img').evaluateAll(imgs=>imgs.filter(x=>x.complete && x.naturalWidth===0).map(x=>x.getAttribute('src')));
          if(broken.length)note(name+': image failed to load: '+broken.slice(0,4).join(', '));
        }
        if(await page.locator('.cosmic-desktop-links a').count()!==5 || await page.locator('.cosmic-mobile-links a').count()!==5)note(name+': shared navigation should contain five links');
        if(test.path==='/projects/leg.html'){
          const demo=page.locator('#leg-interactive-demo');
          if(!await demo.locator('.portfolio-demo-live').isVisible())note(name+': interactive kinematics model not initialized');
          else{
            const before=await demo.locator('polyline').getAttribute('points');
            await demo.locator('#leg-demo-j1').focus();
            await page.keyboard.press('ArrowLeft');
            if(await demo.locator('polyline').getAttribute('points')===before)note(name+': kinematics slider did not change the plotted pose');
            await demo.getByRole('button',{name:'Reset angles'}).click();
            if(await demo.locator('#leg-demo-j1').inputValue()!=='35')note(name+': kinematics reset did not restore angles');
          }
        }
        if(test.path==='/about.html'){
          const photos=page.locator('.portfolio-gallery img');
          if(await photos.count()<3)note(name+': about page should include original photographs');
          if(await page.locator('.portfolio-gallery figure a').count()!==await photos.count())note(name+': each photograph should open at full size');
          if(test.width===1440&&!test.theme){
            await photos.evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));const first=photos.first();await first.scrollIntoViewIfNeeded();await first.click();
            const preview=page.locator('dialog.portfolio-preview');
            if(!await preview.isVisible())note(name+': image preview did not open');
            else{
              await preview.getByRole('button',{name:'Zoom in',exact:true}).click();
              if(await preview.locator('.portfolio-preview-viewport img').evaluate(img=>img.style.width)!=='150%')note(name+': image zoom did not update');
              await preview.getByRole('button',{name:'Next',exact:true}).click();
              if(!(await preview.locator('img').getAttribute('alt')))note(name+': next image missing description');
              await page.keyboard.press('Escape');
              if(await preview.isVisible())note(name+': Escape did not close preview');
            }
          }
        }
        if(test.path==='/resume.html'){
          const sheet=page.locator('.resume-sheet');
          if(!await sheet.isVisible())note(name+': web résumé must be readable without opening a PDF');
          if(!await page.locator('button[data-print-page]').isVisible())note(name+': web résumé print button is not visible');
          if(await page.locator('.resume-archive').getAttribute('open')!==null)
            note(name+': optional PDF preview should be collapsed on initial load');
        }
        if(test.path==='/'){
          if(await page.locator('.recent-work-grid article').count()!==0 || await page.locator('#selected-work a[href="projects/index.html"]').count()===0)
            note(name+': additional work should live in All projects, not on the homepage');
        }
        await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const axe=await page.evaluate(async()=>{
          const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
          return r.violations.filter(v=>['critical','serious'].includes(v.impact))
            .map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,summary:v.help,
              targets:v.nodes.slice(0,3).map(n=>({selector:n.target?.join(', '),html:n.html?.slice(0,140),failure:n.failureSummary?.slice(0,220)}))}));
        });
        if(axe.length)note(name+': serious WCAG issues '+JSON.stringify(axe).slice(0,500));
        const buttonStates=[];
        if(test.theme==='dark'){
          const buttons=page.locator('.case-contact .btn-primary');
          for(let i=0;i<await buttons.count();i++){
            const button=buttons.nth(i);
            for(const interaction of ['default','hover','focus']){
              if(interaction==='hover')await button.hover();
              else if(interaction==='focus'){
                await page.mouse.move(0,0);
                await button.focus();
              }
              // Let color transitions settle before sampling the interactive state.
              await page.waitForTimeout(250);
              const contrast=await button.evaluate(async el=>{
                const result=await window.axe.run(el,{runOnly:{type:'rule',values:['color-contrast']}});
                // axe cannot resolve the ancestor's decorative grid pseudo-element.
                // These buttons have opaque fills above that grid; measure their
                // rendered foreground/background pair as an independent check.
                const style=getComputedStyle(el);
                const rgba=value=>(value.match(/[\d.]+/g)||[]).map(Number);
                const foreground=rgba(style.color),background=rgba(style.backgroundColor);
                const opaque=[foreground,background].every(c=>c.length===3 || (c.length===4 && c[3]===1));
                let fullOpacity=true;
                for(let node=el;node;node=node.parentElement)
                  if(getComputedStyle(node).opacity!=='1')fullOpacity=false;
                const luminance=channels=>channels.slice(0,3).map(v=>v/255)
                  .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
                  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
                const a=luminance(foreground),b=luminance(background);
                const ratio=opaque && fullOpacity && style.backgroundImage==='none'
                  ? (Math.max(a,b)+.05)/(Math.min(a,b)+.05) : null;
                return {violations:result.violations,incomplete:result.incomplete,
                  foreground:style.color,background:style.backgroundColor,ratio};
              });
              buttonStates.push({button:i,state:interaction,...contrast});
              await button.screenshot({path:path.join(screenshotDir,name+'-contact-'+i+'-'+interaction+'.png')});
              if(contrast.violations.length || contrast.ratio===null || contrast.ratio<4.5)
                note(name+': contact button '+interaction+' contrast did not pass');
            }
          }
        }
        if(test.screenshot) {
          await page.screenshot({path:path.join(screenshotDir,name+'.png'),fullPage:true,animations:'disabled'});
        }
        reports.push({page:test.path,width:test.width,document:state,jsErrors:errors,axe,earlyTheme,buttonStates});
      } catch(e) {
        note(name+': '+String(e.message||e).slice(0,300));
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(out,'browser-quality.json'),JSON.stringify({cases:reports,issues},null,2));
  console.log('Checked '+reports.length+' browser layouts. '+issues.length+' issue(s).');
  if(issues.length)process.exitCode=1;
})().catch(err=>{console.error(err);process.exitCode=1});
