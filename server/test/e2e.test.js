import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { chromium } from 'playwright';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Event } from '../src/models/Event.js';
import { Venue } from '../src/models/Venue.js';

const output=fileURLToPath(new URL('../../test-results/screenshots/',import.meta.url));
let mongo, server, browser, base;
before(async()=>{
  await fs.mkdir(output,{recursive:true});
  if(!process.env.TEST_MONGODB_URI)mongo=await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || "7.0.24" } });
  await mongoose.connect(process.env.TEST_MONGODB_URI||mongo.getUri(),{dbName:'venueflow_e2e_'+Date.now()});
  await Promise.all([User.createIndexes(),Venue.createIndexes(),Event.createIndexes()]);
  server=createApp({jwtSecret:'e2e-test-jwt-secret-with-more-than-32-characters',staticFiles:true,authRateLimit:false}).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
});
after(async()=>{
  await browser?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  if(mongoose.connection.readyState===1)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if(mongo)await mongo.stop();
});
async function account(name,role){
  const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await context.newPage();
  await page.goto(base);
  await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByRole('button',{name:role==='organizer'?'Organizer':'Attendee',exact:false}).click();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email address').fill(name.replaceAll(' ','').toLowerCase()+'@example.test');
  await page.getByLabel('Password').fill('e2e-password-123');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await page.getByRole('link',{name:role==='organizer'?'Overview':'My tickets',exact:true}).waitFor();
  return {context,page};
}

test('real browser workflow: organizer publishes event, attendee registers, QR image check-in and duplicate rejection',{timeout:90000},async()=>{
  const organizer=await account('Demo Organizer','organizer');
  const p=organizer.page;
  await p.getByRole('link',{name:'Venues',exact:true}).click();
  await p.getByRole('button',{name:'Add venue',exact:true}).first().click();
  await p.getByLabel('Venue name').fill('Seminar Hall');
  await p.getByLabel('Location').fill('Campus, Main Building');
  await p.getByLabel('Maximum capacity').fill('20');
  await p.getByRole('dialog').getByRole('button',{name:'Add venue',exact:true}).click();
  await p.getByRole('heading',{name:'Seminar Hall'}).waitFor();
  await p.screenshot({path:output+'venues.png'});
  await p.getByRole('link',{name:'New event',exact:true}).click();
  await p.getByLabel('Event name').fill('Engineering Workshop');
  await p.getByLabel('Description (optional)').fill('Hands-on demonstration of the complete registration process.');
  await p.getByLabel('Venue',{exact:true}).selectOption({label:'Seminar Hall · 20 seats'});
  await p.getByLabel('Registration capacity').fill('1');
  await p.screenshot({path:output+'create-event.png'});
  await p.getByRole('button',{name:'Publish event'}).click();
  await p.getByRole('heading',{name:'Engineering Workshop',exact:true}).waitFor();
  await p.waitForURL(/\/events\/[a-f0-9]{24}$/i);
  const eventUrl=p.url();

  const attendee=await account('Demo Attendee','attendee');
  const a=attendee.page;
  await a.getByRole('heading',{name:'Engineering Workshop',exact:true}).click();
  await a.getByRole('button',{name:'Register for event'}).click();
  await a.getByRole('heading',{name:'Your ticket'}).waitFor();
  const code=await a.locator('.ticket-code code').innerText();
  await a.screenshot({path:output+'attendee-ticket.png'});
  const downloadPromise=a.waitForEvent('download');
  await a.getByRole('button',{name:'Download QR ticket'}).click();
  const download=await downloadPromise;
  const ticketPath=output+'test-ticket.png';
  await download.saveAs(ticketPath);

  const another=await account('Second Attendee','attendee');
  await another.page.getByRole('heading',{name:'Engineering Workshop',exact:true}).click();
  await another.page.getByRole('button',{name:'Register for event'}).waitFor();
  assert.equal(await another.page.getByRole('button',{name:'Register for event'}).isDisabled(),true);

  await p.goto(eventUrl);
  await p.getByRole('heading',{name:'Ticket check-in'}).waitFor();
  await p.getByLabel('Upload a QR ticket image').setInputFiles(ticketPath);
  await p.waitForFunction(expected=>document.querySelector('.checkin-panel input:not([type=file])')?.value===expected,code);
  await p.getByRole('button',{name:'Verify & check in'}).click();
  await p.getByText('Demo Attendee successfully checked in.').waitFor();
  await p.getByText(/Checked in ·/).waitFor();
  await p.screenshot({path:output+'verified-check-in.png'});
  await p.getByLabel('Or enter ticket code').fill(code);
  await p.getByRole('button',{name:'Verify & check in'}).click();
  await p.getByText('This ticket has already been checked in.').waitFor();
  await p.getByRole('link',{name:'Overview',exact:true}).click();
  await p.getByRole('heading',{name:/Good to see you/}).waitFor();
  await p.getByRole('heading',{name:'Engineering Workshop'}).waitFor();
  await p.screenshot({path:output+'organizer-dashboard.png'});
  await organizer.context.close();await attendee.context.close();await another.context.close();
});
