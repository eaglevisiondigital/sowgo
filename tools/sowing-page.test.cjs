// Run with jsdom available on NODE_PATH. No requests, submissions or payments.
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {resolve}=require('node:path');
const {execFileSync}=require('node:child_process');
const {JSDOM}=require('jsdom');
const root=resolve(__dirname,'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const provider='https://www.community.givehub.com/forms/outreach-main-giving';
const base='d068b3b90d79e9b355937a9702c18dcad24508d3';
let checks=0;
function check(value,message){assert(value,message);checks++;}
function setup(path,url){const dom=new JSDOM(read(path),{url,runScripts:'outside-only'});dom.window.matchMedia=()=>({matches:false,addEventListener(){}});dom.window.eval(read('public/site-data.js'));return dom;}
const home=setup('public/index.html','https://sowgo.org/');
home.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
home.window.Date=class extends Date { constructor(){super('2027-01-01T14:00:00Z');} };
home.window.eval(read('public/site.js'));
check(home.window.document.querySelectorAll('.event-card').length===16,'all current outreach cards retained');
check(home.window.document.querySelectorAll('a[href="/sow/"]').length===4,'nav, hero, participation and footer use internal route');
for(const event of home.window.SOWGO_CONFIG.events){
 const link=home.window.document.querySelector('[data-event-id="'+event.id+'"] .event-actions a[href^="/sow/"]');
 check(link&&link.getAttribute('href')==='/sow/?outreach='+encodeURIComponent(event.id),'card sow link: '+event.id);
}
home.window.document.querySelector('[data-open-schedule]').click();
check(home.window.document.querySelectorAll('.schedule-row a[href^="/sow/"]').length===16,'full schedule uses same internal destination');
const trip=home.window.SOWGO_CONFIG.events.find(event=>event.id==='st-thomas-2027');
check(trip.start==='2027-02-25'&&trip.end==='2027-03-01','St Thomas trip dates');
for(const selector of ['[data-event-id="st-thomas-2027"]','#schedule-st-thomas-2027']){
 const row=home.window.document.querySelector(selector);
 check(row.textContent.includes('FEB 25–MAR 1, 2027'),'St Thomas dates on '+selector);
 check(row.textContent.includes('$200'),'St Thomas deposit on '+selector);
 check(row.querySelector('a[href="https://championlifefwb.com/st-thomas/"]'),'St Thomas signup on '+selector);
}
check(!home.window.document.querySelector('#sow-dialog'),'old external giving modal removed');
check(!read('public/site.js').includes('data-sow-event'),'no modal interception prevents normal sow navigation');
for(const element of home.window.document.querySelectorAll('a'))check(!element.href.includes('outreach-giving'),'no Champion Life giving link remains');
const oldConfig={};require('node:vm').runInNewContext(execFileSync('git',['show',base+':public/site-data.js'],{cwd:root,encoding:'utf8'}),{window:oldConfig});
const current=JSON.parse(JSON.stringify(home.window.SOWGO_CONFIG));const original=JSON.parse(JSON.stringify(oldConfig.SOWGO_CONFIG));delete current.sowUrl;delete original.sowUrl;delete current.partnerUrl;delete original.partnerUrl;
const afterLiveOak=original.events.findIndex(event=>event.id==='live-oak-2027')+1;
original.events.splice(afterLiveOak,0,{
 id:'st-thomas-2027', title:'St. Thomas, U.S. Virgin Islands',
 subtitle:'A $200 non-refundable deposit is required to hold your spot.',
 location:'Caribbean Outreach', label:'FEB 25–MAR 1, 2027',
 start:'2027-02-25', end:'2027-03-01', signup:'https://championlifefwb.com/st-thomas/',
 status:'open', image:'event-community', category:'International'
});
assert.deepEqual(current,original);checks++;
check(home.window.SOWGO_CONFIG.partnerUrl==='/partner/','partnership remains on SowGo');
check(home.window.document.querySelectorAll('a[href="/partner/"]').length===5,'all partnership CTAs use the same-site form');
check(!home.window.document.querySelector('a[href="/partner/"][target="_blank"]'),'same-site partnership has normal navigation');
const qrPaths = new Set(['/go', '/go/', '/register', '/register/', '/registration', '/registration/']);
const unrelatedRoutes = source => source.split(/\r?\n/).map(line => line.trim())
 .filter(line => line && !line.startsWith('#') && !qrPaths.has(line.split(/\s+/)[0]));
assert.deepEqual(unrelatedRoutes(read('public/_redirects')),
 unrelatedRoutes(execFileSync('git',['show',base+':public/_redirects'],{cwd:root,encoding:'utf8'})));
checks++;
for(const query of ['', '?outreach=minden-2026','?outreach=unknown','?outreach=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E','?outreach=https%3A%2F%2Fevil.example']){
 const page=setup('public/sow/index.html','https://sowgo.org/sow/'+query);const w=page.window;w.eval(read('public/sow/sow.js'));
 check(w.document.querySelector('iframe').src===provider,'provider source fixed for '+query);
 check(w.document.querySelectorAll('iframe').length===1&&w.document.querySelectorAll('form,input').length===0,'card data stays in hosted form');
 check(w.document.getElementById('outreach-context').hidden===(query!=='?outreach=minden-2026'),'known reference only');
 check(!w.document.querySelector('[onerror]'),'query never becomes markup');
 const menu=w.document.querySelector('.menu-toggle');menu.click();check(menu.getAttribute('aria-expanded')==='true','menu opens');w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));check(menu.getAttribute('aria-expanded')==='false','Escape closes menu');
 page.window.close();
}
for(const path of ['public/index.html','public/sow/index.html']){
 const doc=new JSDOM(read(path)).window.document;
 check(doc.body.textContent.includes('Corporate HQ')&&doc.body.textContent.includes('650 Denton Blvd NW'),'HQ retained and labeled');
 check(doc.body.textContent.includes('Office Location')&&doc.body.textContent.includes('27 Warwick')&&doc.body.textContent.includes('Shalimar, FL'),'office added');
}
const page=new JSDOM(read('public/sow/index.html')).window.document;
for(const el of page.querySelectorAll('[src],link[href]')){
 const value=el.getAttribute('src')||el.getAttribute('href');if(value.startsWith('/'))check(existsSync(resolve(root,'public',value.slice(1))),'asset exists: '+value);
}
check(page.querySelector('img[src*="accepted-cards"]').alt==='American Express, Mastercard, Visa, and Discover','payment marks described accessibly');
const headers=read('public/_headers');
check(headers.includes('frame-src https://www.community.givehub.com;'),'only supplied frame origin permitted');
for(const token of ["script-src 'self'","connect-src 'none'","frame-ancestors 'none'","X-Frame-Options: DENY"])check(headers.includes(token),'retained protection: '+token);
home.window.close();console.log('PASS '+checks+' sowing navigation, event context, assets, locations, menu and boundary checks. No network calls or payments.');
