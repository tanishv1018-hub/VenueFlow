import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import jsQR from 'jsqr';
import { ArrowLeft, CalendarDays, MapPin, Users, Ticket, TicketCheck, Clock3, Download, Copy, CheckCircle2, Upload, ScanLine, RefreshCw, Pencil, XCircle, AlertCircle } from 'lucide-react';
import { api } from './api';
import { Heading, Notice, Button, Field, Empty, Loading, Progress, Status, Modal, Metric, useLoad } from './components';
import { categories, dateFormat, timeRange, timeFormat } from './format';

function TicketPanel({event,onWithdraw,busy}){
  const qrRef=useRef(null);
  const [copied,setCopied]=useState(false);
  const registration=event.myRegistration;
  const valid=event.status==='published'&&new Date(event.endsAt)>new Date();
  const canWithdraw=valid&&!registration.checkedInAt&&new Date(event.startsAt)>new Date();
  function download(){
    const anchor=document.createElement('a');
    anchor.download='venueflow-ticket-'+event.id+'.png';
    anchor.href=qrRef.current.toDataURL('image/png');
    anchor.click();
  }
  async function copy(){
    try { await navigator.clipboard.writeText(registration.token);setCopied(true); }
    catch { setCopied(false);window.prompt('Copy your ticket code:',registration.token); }
  }
  return <section className="panel ticket-panel">
    <div className="ticket-details">
      <div className="ticket-header">
        <div className="ticket-icon"><Ticket size={23} aria-hidden="true"/></div>
        <div><h2>Your ticket</h2><p>{event.name}</p></div>
      </div>
      <p className="ticket-event-meta"><CalendarDays size={16} aria-hidden="true"/>{dateFormat(event.startsAt)} · {timeRange(event)}</p>
      <p className="ticket-event-meta"><MapPin size={16} aria-hidden="true"/>{event.venue.name}</p>
      {registration.checkedInAt?<Notice type="success" message={'Checked in at '+timeFormat(registration.checkedInAt)+' on '+dateFormat(registration.checkedInAt)+'.'}/>:!valid?<Notice message="This ticket is no longer valid."/>:<Notice type="success" message="Registration confirmed. Present this QR at check-in."/>}
    </div>
    <div className="ticket-perforation" aria-hidden="true"/>
    <div className="ticket-stub">
      <div className="qr-wrap"><QRCodeCanvas ref={qrRef} value={registration.token} size={190} marginSize={4} level="M" aria-label="Unique ticket QR code"/></div>
      <div className="ticket-code"><span>Ticket code</span><code>{registration.token}</code><button type="button" className="icon-button" aria-label={copied?'Ticket code copied':'Copy ticket code'} onClick={copy}>{copied?<CheckCircle2 size={18}/>:<Copy size={18}/>}</button></div>
      <Button className="full" variant="secondary" onClick={download}><Download size={17}/> Download QR ticket</Button>
      {canWithdraw&&<Button className="full" variant="ghost-danger" busy={busy} onClick={onWithdraw}>Cancel registration</Button>}
    </div>
  </section>;
}

async function readQr(file) {
  if (!file?.type.startsWith('image/')) throw new Error('Choose a PNG or JPG image of the ticket QR.');
  if (file.size>8*1024*1024) throw new Error('Choose an image smaller than 8 MB.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Could not open this image.'));img.src=url;});
    const scale=Math.min(1,1600/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const context=canvas.getContext('2d',{willReadFrequently:true});
    context.drawImage(img,0,0,canvas.width,canvas.height);
    const data=context.getImageData(0,0,canvas.width,canvas.height);
    const decoded=jsQR(data.data,canvas.width,canvas.height);
    if(!decoded)throw new Error('No QR code found. Use a clear image of the downloaded ticket.');
    return decoded.data;
  }finally{URL.revokeObjectURL(url);}
}

function CheckIn({event,onUpdate}){
  const [code,setCode]=useState(''),[error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false);
  const fileRef=useRef(null);
  const active=event.status==='published'&&new Date(event.endsAt)>new Date();
  async function scan(e){
    const file=e.target.files?.[0];e.target.value='';
    if(!file)return;
    setBusy(true);setError('');setSuccess('');
    try{ const token=await readQr(file);setCode(token); }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');setSuccess('');
    try{ const {attendee}=await api('/events/'+event.id+'/check-in',{method:'POST',body:{token:code.trim()}});setSuccess(attendee.name+' successfully checked in.');setCode('');onUpdate(); }
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <section className="panel checkin-panel">
    <div className="sub-heading"><span className="metric-icon green"><ScanLine size={23}/></span><div><h2>Ticket check-in</h2><p>Verify a ticket for this event.</p></div></div>
    {active?<form onSubmit={submit} className="form-stack"><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={scan} className="visually-hidden" tabIndex={-1} aria-label="Upload a QR ticket image"/>
      <button type="button" className="upload-qr" disabled={busy} onClick={()=>fileRef.current.click()}><span className="upload-icon"><Upload size={23} aria-hidden="true"/></span><strong>Upload ticket QR image</strong><small>PNG, JPG or WebP · max 8 MB</small></button>
      <Field label="Or enter ticket code"><input value={code} onChange={e=>setCode(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" required maxLength={64} autoComplete="off"/></Field>
      <Button type="submit" busy={busy} disabled={!code.trim()} className="full"><TicketCheck size={18}/> Verify & check in</Button>
      <Notice message={error}/><Notice type="success" message={success}/>
    </form>:<Notice message="Check-in is closed for this event."/>}
  </section>;
}
function AttendeeList({eventId,refresh}){
  const {data,error,loading}=useLoad('/events/'+eventId+'/attendees',refresh);
  return <section className="section attendees-section"><div className="section-heading"><div><h2>Attendees</h2><p>Registration and verified check-in records.</p></div></div><div className="panel table-panel"><Notice message={error}/>{loading?<Loading/>:data?.attendees.length?<div className="table-scroll" tabIndex={0} role="region" aria-label="Attendee records"><table><thead><tr><th>Attendee</th><th>Registered</th><th>Check-in status</th></tr></thead><tbody>{data.attendees.map(a=><tr key={a.id}><td><div className="table-person"><span className="avatar mini">{a.name[0].toUpperCase()}</span><div><strong>{a.name}</strong><small className="table-sub">{a.email}</small></div></div></td><td>{dateFormat(a.registeredAt)}<small className="table-sub">{timeFormat(a.registeredAt)}</small></td><td>{a.checkedInAt?<span className="status upcoming"><span/>Checked in · {timeFormat(a.checkedInAt)}</span>:<span className="status pending"><span/>Not checked in</span>}</td></tr>)}</tbody></table></div>:!error&&<Empty icon={Users} title="No registrations yet" body="Attendees will appear here as they register for the event."/>}</div></section>;
}
function EditEvent({event,onSaved,onClose}){
  const [form,setForm]=useState({name:event.name,category:event.category,description:event.description});
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const update=e=>setForm(f=>({...f,[e.target.name]:e.target.value}));
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try{await api('/events/'+event.id,{method:'PATCH',body:form});onSaved();}catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <Modal title="Edit event details" onClose={onClose}><form className="form-stack" onSubmit={submit}><Field label="Event name"><input name="name" value={form.name} onChange={update} required minLength={3} maxLength={100}/></Field><Field label="Category"><select name="category" value={form.category} onChange={update}>{categories.map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Description"><textarea name="description" value={form.description} onChange={update} maxLength={1500} rows={4}/></Field><Notice message={error}/><div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy}>Save changes</Button></div></form></Modal>;
}
export default function EventDetail({user}){
  const {id}=useParams();
  const [refresh,setRefresh]=useState(0),[attendeeRefresh,setAttendeeRefresh]=useState(0);
  const {data,error,loading}=useLoad('/events/'+id,refresh);
  const [busy,setBusy]=useState(false),[actionError,setActionError]=useState(''),[success,setSuccess]=useState(''),[edit,setEdit]=useState(false),[confirm,setConfirm]=useState(null);
  const [override,setOverride]=useState(null);
  const event=override?.id===id?override:data?.event;
  function reload(){setOverride(null);setRefresh(n=>n+1);setAttendeeRefresh(n=>n+1);}
  // Keep the check-in component mounted while its result message is displayed.
  async function updateCheckIn(){
    try{const d=await api('/events/'+id);setOverride(d.event);setAttendeeRefresh(n=>n+1);}catch(e){setActionError(e.message);}
  }
  async function action(path,method,message){
    setBusy(true);setActionError('');setSuccess('');
    try{const result=await api('/events/'+id+path,{method});setOverride(result.event);setAttendeeRefresh(n=>n+1);setSuccess(message);setConfirm(null);}
    catch(e){setActionError(e.message);setConfirm(null);}finally{setBusy(false);}
  }
  if(loading&&!event)return <Loading/>;
  if(error||!event)return <><Link className="back-link" to="/"><ArrowLeft size={16}/> Back</Link><Notice message={error||'Event not found.'}/></>;
  const owner=event.isOwner&&user.role==='organizer';
  const open=event.status==='published'&&new Date(event.startsAt)>new Date();
  return <><Link className="back-link" to={owner?'/my-events':user.role==='attendee'?'/':'/explore'}><ArrowLeft size={16}/> Back to events</Link>
    <Heading className="workspace-hero event-hero" eyebrow={event.category} title={event.name} subtitle={event.venue.name+' · '+dateFormat(event.startsAt)}>
      <Status event={event}/><Button variant="secondary" onClick={reload}><RefreshCw size={16}/> Refresh</Button>{owner&&open&&<Button variant="secondary" onClick={()=>setEdit(true)}><Pencil size={16}/> Edit</Button>}
    </Heading>
    <Notice message={actionError}/><Notice type="success" message={success}/>
    {owner&&<div className="metrics-grid three"><Metric label="Registered" value={event.registeredCount} detail={'Capacity: '+event.capacity+' seats'} icon={Users}/><Metric label="Checked in" value={event.checkedInCount} detail="Verified tickets" icon={TicketCheck} tone="green"/><Metric label="Remaining seats" value={event.capacity-event.registeredCount} detail="Available for registration" icon={Ticket} tone="violet"/></div>}
    <div className="detail-layout"><section className="panel event-info">
      <h2>About this event</h2><p className="event-description">{event.description||'No description has been provided.'}</p>
      <div className="event-information"><div><span className="metric-icon blue"><CalendarDays size={20}/></span><span><small>Date</small><strong>{dateFormat(event.startsAt)}</strong></span></div><div><span className="metric-icon violet"><Clock3 size={20}/></span><span><small>Time</small><strong>{timeRange(event)}</strong></span></div><div><span className="metric-icon green"><MapPin size={20}/></span><span><small>Venue</small><strong>{event.venue.name}</strong><small>{event.venue.location}</small></span></div><div><span className="metric-icon orange"><Users size={20}/></span><span><small>Capacity</small><strong>{event.capacity} attendees</strong></span></div></div>
      <Progress count={event.registeredCount} capacity={event.capacity}/>
      {owner&&open&&!event.checkedInCount&&<div className="event-danger-zone"><button className="text-button danger-text" onClick={()=>setConfirm('event')}><XCircle size={16}/> Cancel event</button><small>Releases the booked venue slots and invalidates tickets.</small></div>}
    </section>
    <aside>{owner?<CheckIn event={event} onUpdate={updateCheckIn}/>:user.role==='attendee'&&event.myRegistration?<TicketPanel event={event} busy={busy} onWithdraw={()=>setConfirm('registration')}/>:<section className="panel register-panel"><span className="metric-icon blue"><Ticket size={23}/></span><h2>Reserve your spot</h2><p className="muted">{user.role==='organizer'?'Sign in as an attendee to register.':!open?'Registration is closed.':event.registeredCount>=event.capacity?'All seats have been reserved.':'Register to receive a unique digital ticket.'}</p><div className="remaining"><strong>{event.capacity-event.registeredCount}</strong><span>seats remaining</span></div>{user.role==='attendee'&&<Button className="full" disabled={!open||event.registeredCount>=event.capacity} busy={busy} onClick={()=>action('/register','POST','Registration confirmed. Your ticket is ready.')}>Register for event <Ticket size={18}/></Button>}</section>}</aside></div>
    {owner&&<AttendeeList eventId={id} refresh={attendeeRefresh}/>}
    {edit&&<EditEvent event={event} onClose={()=>setEdit(false)} onSaved={()=>{setEdit(false);setSuccess('Event details updated.');reload();}}/>}
    {confirm&&<Modal title={confirm==='event'?'Cancel this event?':'Cancel your registration?'} onClose={()=>!busy&&setConfirm(null)}><div className="confirm-body"><AlertCircle size={28}/><p>{confirm==='event'?'The reservation will be released and all issued tickets will become invalid.':'Your ticket will become invalid and the seat will be released.'}</p></div><div className="form-actions"><Button variant="secondary" onClick={()=>setConfirm(null)} disabled={busy}>Keep {confirm==='event'?'event':'ticket'}</Button><Button variant="danger" busy={busy} onClick={()=>confirm==='event'?action('/cancel','POST','Event cancelled. Venue slots released.'):action('/registration','DELETE','Registration cancelled.')}>Confirm cancellation</Button></div></Modal>}
  </>;
}
