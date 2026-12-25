import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createApp } from '../src/app.js';

let server, browser, base;
const output=fileURLToPath(new URL('../../test-results/screenshots/',import.meta.url));
before(async ()=>{
  await fs.mkdir(output,{recursive:true});
  server=createApp({jwtSecret:'test-only-jwt-secret-with-more-than-32-characters',staticFiles:true,authRateLimit:false}).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
});
after(async()=>{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));});

test('desktop sign-in, signup role switch, and real API validation',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(base);
  await page.getByRole('heading',{name:'Sign in to VenueFlow'}).waitFor();
  await page.screenshot({path:output+'sign-in.png'});
  await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByRole('heading',{name:'Get started'}).waitFor();
  await page.getByRole('button',{name:'Organizer',exact:false}).click();
  assert.equal(await page.getByRole('button',{name:'Organizer',exact:false}).getAttribute('aria-pressed'),'true');
  await page.screenshot({path:output+'create-account.png'});
  await page.getByLabel('Full name').fill('  ');
  await page.getByLabel('Email address').fill('organizer@example.test');
  await page.getByLabel('Password').fill('example-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await page.getByRole('alert').waitFor();
  assert.match(await page.getByRole('alert').innerText(),/Name must contain/);
  await page.close();
});

test('mobile sign-in fits viewport without horizontal overflow',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1});
  await page.goto(base);
  await page.getByRole('heading',{name:'Sign in to VenueFlow'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:output+'mobile-sign-in.png'});
  await page.close();
});

// This is explicitly a client-contract test. The browser generates and decodes a
// real QR PNG; API responses are fixtures only here, not part of the application.
test('ticket QR download and image decoding submit the exact code (client contract)',{timeout:30000},async()=>{
  const token='2f0bf210-4dcf-48b3-a98f-563acc13d120';
  const eventId='0123456789abcdef01234567';
  const event={id:eventId,name:'QR workflow test',description:'Client contract fixture',category:'Workshop',
    venue:{id:'venue',name:'Test venue',location:'Test location',capacity:2},
    startsAt:new Date(Date.now()+3600000).toISOString(),endsAt:new Date(Date.now()+7200000).toISOString(),
    capacity:2,status:'published',registeredCount:1,checkedInCount:0,isOwner:false,myRegistration:{token,registeredAt:new Date().toISOString(),checkedInAt:null}};
  const user={id:'attendee',name:'Test Attendee',email:'attendee@example.test',role:'attendee'};
  const attendee=await browser.newPage({acceptDownloads:true});
  await attendee.addInitScript(s=>sessionStorage.setItem('venueflow.session',JSON.stringify(s)),{token:'test-only-fixture',user});
  await attendee.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    await route.fulfill({json:path.endsWith('/me')?{user}:{event}});
  });
  await attendee.goto(base+'/events/'+eventId);
  await attendee.getByRole('heading',{name:'Your ticket'}).waitFor();
  const file=attendee.waitForEvent('download');
  await attendee.getByRole('button',{name:'Download QR ticket'}).click();
  const download=await file;
  const filePath=output+'qr-contract-test.png';
  await download.saveAs(filePath);
  await attendee.close();

  const organizerUser={id:'organizer',name:'Test Organizer',email:'organizer@example.test',role:'organizer'};
  const organizer=await browser.newPage();
  await organizer.addInitScript(s=>sessionStorage.setItem('venueflow.session',JSON.stringify(s)),{token:'test-only-fixture',user:organizerUser});
  let submitted;
  await organizer.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith('/me')) return route.fulfill({json:{user:organizerUser}});
    if(path.endsWith('/attendees')) return route.fulfill({json:{attendees:[]}});
    if(path.endsWith('/check-in')){
      submitted=route.request().postDataJSON().token;
      return route.fulfill({json:{attendee:{name:'Test Attendee'},event:{...event,checkedInCount:1,isOwner:true,myRegistration:null}}});
    }
    return route.fulfill({json:{event:{...event,isOwner:true,myRegistration:null}}});
  });
  await organizer.goto(base+'/events/'+eventId);
  await organizer.getByRole('heading',{name:'Ticket check-in'}).waitFor();
  await organizer.getByLabel('Upload a QR ticket image').setInputFiles(filePath);
  await organizer.waitForFunction(expected=>document.querySelector('.checkin-panel input:not([type=file])')?.value===expected,token);
  await organizer.getByRole('button',{name:'Verify & check in'}).click();
  await organizer.getByText('Test Attendee successfully checked in.').waitFor();
  assert.equal(submitted,token);
  await organizer.close();
  await fs.rm(filePath,{force:true});
});
