import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Users, Plus, Info } from 'lucide-react';
import { api } from './api';
import { Heading, Notice, Loading, Field, Button, Modal, useLoad } from './components';
import { ScheduleList, VenueForm } from './Venues';
import { categories, nextSlot, localDateTime, dateFormat, timeRange } from './format';

export default function CreateEvent(){
  const navigate=useNavigate();
  const [refresh,setRefresh]=useState(0),[createVenue,setCreateVenue]=useState(false);
  const {data,error,loading}=useLoad('/venues',refresh);
  const venues=data?.venues??[];
  const [form,setForm]=useState(()=>({name:'',description:'',category:'Workshop',venueId:'',startsAt:localDateTime(nextSlot()),endsAt:localDateTime(nextSlot()+3600000),capacity:''}));
  const [busy,setBusy]=useState(false),[submitError,setSubmitError]=useState('');
  const [scheduleResult,setScheduleResult]=useState(null);
  const venue=venues.find(v=>v.id===form.venueId);
  const currentSchedule=scheduleResult?.venueId===form.venueId?scheduleResult:null;
  const schedule=currentSchedule?.reservations??[];
  useEffect(()=>{
    if(!form.venueId)return;
    const controller=new AbortController();
    const venueId=form.venueId;
    setScheduleResult(null);
    api('/venues/'+venueId+'/schedule',{signal:controller.signal})
      .then(({schedule:reservations})=>setScheduleResult({venueId,reservations}))
      .catch(error=>{if(error.name!=='AbortError')setScheduleResult({venueId,error:error.message});});
    return ()=>controller.abort();
  },[form.venueId]);
  const conflicts=venue?schedule.filter(e=>new Date(e.startsAt)<new Date(form.endsAt)&&new Date(e.endsAt)>new Date(form.startsAt)):[];
  function update(e){
    const {name,value}=e.target;
    setForm(f=>({...f,[name]:value,...(name==='venueId'?{capacity:String(venues.find(v=>v.id===value)?.capacity??'')}:{}),...(name==='startsAt'&&new Date(value)>=new Date(f.endsAt)?{endsAt:localDateTime(+new Date(value)+3600000)}:{})}));
  }
  async function submit(e){
    e.preventDefault();setBusy(true);setSubmitError('');
    try{
      const {event}=await api('/events',{method:'POST',body:{...form,startsAt:new Date(form.startsAt).toISOString(),endsAt:new Date(form.endsAt).toISOString(),capacity:Number(form.capacity)}});
      navigate('/events/'+event.id);
    }catch(e){setSubmitError(e.message);}finally{setBusy(false);}
  }
  return <><Link className="back-link" to="/my-events"><ArrowLeft size={16}/> Back to my events</Link>
    <Heading title="Create an event" subtitle="Choose a venue, set a schedule and start accepting registrations."/>
    <Notice message={error}/>{loading?<Loading/>:<div className="create-layout"><form className="form-stack create-form" onSubmit={submit}>
      <section className="panel form-stack" aria-labelledby="create-details">
      <h2 id="create-details">Event details</h2>
      <Field label="Event name"><input name="name" value={form.name} onChange={update} required minLength={3} maxLength={100} placeholder="e.g. Engineering workshop"/></Field>
      <Field label="Category"><select name="category" value={form.category} onChange={update}>{categories.map(c=><option key={c}>{c}</option>)}</select></Field>
      <Field label="Description (optional)"><textarea name="description" rows={4} value={form.description} onChange={update} maxLength={1500} placeholder="Tell attendees what to expect."/></Field>
      </section>
      <section className="panel form-stack" aria-labelledby="create-reservation">
      <h2 id="create-reservation">Venue & scheduling</h2>
      <div className="field"><div className="field-heading"><label htmlFor="venueId">Venue</label><button type="button" className="text-button" onClick={()=>setCreateVenue(true)}><Plus size={15}/> Add a venue</button></div><select id="venueId" name="venueId" value={form.venueId} onChange={update} required><option value="">Select a venue</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name} · {v.capacity} seats</option>)}</select></div>
      <div className="two-cols"><Field label="Start date & time"><input type="datetime-local" name="startsAt" value={form.startsAt} onChange={update} required step={1800} min={localDateTime(nextSlot()-1800000)}/></Field><Field label="End date & time"><input type="datetime-local" name="endsAt" value={form.endsAt} onChange={update} required step={1800}/></Field></div>
      <div className="info-line"><Info size={15}/> Times are shown in your local time zone, on 30-minute boundaries.</div>
      <Field label="Registration capacity" hint={venue?'Maximum '+venue.capacity+' seats at this venue.':'Select a venue first.'}><input type="number" name="capacity" value={form.capacity} onChange={update} required min="1" max={venue?.capacity??500} placeholder="Enter capacity"/></Field>
      <Notice message={conflicts.length?'This time overlaps with '+conflicts.map(c=>c.name).join(', ')+'. Choose a different time.':''}/>
      </section>
      <Notice message={submitError}/>
      <div className="form-actions"><Link className="button secondary" to="/my-events">Cancel</Link><Button busy={busy} type="submit" disabled={!venue||conflicts.length>0}>Publish event</Button></div>
    </form><aside className="create-aside"><div className="panel preview-panel"><h2>Reservation summary</h2><div className="preview-icon"><CalendarDays size={27}/></div><h3>{form.name.trim()||'Event name'}</h3><p className="muted">{form.category}</p><div className="preview-detail"><MapPin size={17}/>{venue?.name||'No venue selected'}</div><div className="preview-detail"><CalendarDays size={17}/>{form.startsAt&&form.endsAt?dateFormat(form.startsAt)+' · '+timeRange(form):'Select start and end times'}</div><div className="preview-detail"><Users size={17}/>{form.capacity||'0'} attendees</div></div>
      {venue&&<section className="panel schedule-panel"><h2>Venue schedule</h2>
        {!currentSchedule?<Loading/>:currentSchedule.error?<Notice message={currentSchedule.error}/>:schedule.length?<ScheduleList reservations={schedule}/>:<p className="muted">No upcoming reservations.</p>}
      </section>}
    </aside></div>}
    {createVenue&&<Modal title="Add a venue" onClose={()=>setCreateVenue(false)}><VenueForm onClose={()=>setCreateVenue(false)} onCreated={v=>{setCreateVenue(false);setRefresh(n=>n+1);setForm(f=>({...f,venueId:v.id,capacity:String(v.capacity)}));}}/></Modal>}
  </>;
}
