import { useState } from 'react';
import { Building2, CalendarDays, MapPin, Users, Plus, RefreshCw } from 'lucide-react';
import { api } from './api';
import { Heading, Notice, Loading, Empty, Field, Button, Modal, useLoad } from './components';
import { dateFormat, timeRange } from './format';

export function VenueForm({ onCreated, onClose }) {
  const [form,setForm]=useState({name:'',location:'',capacity:'',description:''});
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const update=e=>setForm(f=>({...f,[e.target.name]:e.target.value}));
  async function submit(e){
    e.preventDefault();setError('');setBusy(true);
    try { const {venue}=await api('/venues',{method:'POST',body:{...form,capacity:Number(form.capacity)}});onCreated(venue); }
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <form className="form-stack" onSubmit={submit}>
    <Field label="Venue name"><input name="name" required minLength={2} maxLength={100} value={form.name} onChange={update} placeholder="e.g. Seminar Hall"/></Field>
    <Field label="Location"><input name="location" required minLength={2} maxLength={160} value={form.location} onChange={update} placeholder="e.g. Main building, 2nd floor"/></Field>
    <Field label="Maximum capacity"><input type="number" name="capacity" min="1" max="500" required value={form.capacity} onChange={update} placeholder="50"/></Field>
    <Field label="Description (optional)"><textarea name="description" rows={3} maxLength={500} value={form.description} onChange={update} placeholder="Facilities and useful details"/></Field>
    <Notice message={error}/>
    <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy}>Add venue</Button></div>
  </form>;
}
export function ScheduleList({ reservations }) {
  return <ul className="schedule-list">
    {reservations.map(event => <li key={event.id}>
      <CalendarDays size={19} aria-hidden="true"/>
      <div><strong>{event.name}</strong><small>{dateFormat(event.startsAt)} · {timeRange(event)}</small></div>
    </li>)}
  </ul>;
}

function Schedule({venue,onClose}){
  const {data,error,loading}=useLoad('/venues/'+venue.id+'/schedule');
  return <Modal title={venue.name+' schedule'} onClose={onClose}>
    <Notice message={error}/>
    {loading?<Loading/>:data?.schedule.length?<ScheduleList reservations={data.schedule}/>:!error&&<Empty icon={CalendarDays} title="No upcoming reservations" body="This venue is available for new events."/>}
  </Modal>;
}
export default function Venues(){
  const [refresh,setRefresh]=useState(0),[create,setCreate]=useState(false),[selected,setSelected]=useState(null);
  const {data,error,loading}=useLoad('/venues',refresh);
  const venues=data?.venues??[];
  return <><Heading className="workspace-hero" title="Venues" subtitle="Manage shared spaces and view their reservation schedules.">
      <button className="button secondary" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={16}/> Refresh</button><Button onClick={()=>setCreate(true)}><Plus size={17}/> Add venue</Button></Heading>
    <Notice message={error}/>
    {loading?<Loading/>:venues.length?<div className="venue-grid">{venues.map(venue=><article className="panel venue-card" key={venue.id}>
      <div className="venue-top"><span className="venue-icon"><Building2 size={23} aria-hidden="true"/></span><span className="capacity-chip"><Users size={15} aria-hidden="true"/>{venue.capacity} seats</span></div>
      <h2>{venue.name}</h2>
      <div className="event-meta"><MapPin size={15} aria-hidden="true"/>{venue.location}</div>
      {venue.description&&<p className="venue-description">{venue.description}</p>}
      <button className="button secondary full" onClick={()=>setSelected(venue)}><CalendarDays size={17}/> View schedule</button>
    </article>)}</div>:!error&&<div className="panel"><Empty icon={Building2} title="Add your first venue" body="Venues are shared resources that organizers can reserve for their events."/><div className="center-button"><Button onClick={()=>setCreate(true)}><Plus size={17}/> Add venue</Button></div></div>}
    {create&&<Modal title="Add a venue" onClose={()=>setCreate(false)}><VenueForm onClose={()=>setCreate(false)} onCreated={()=>{setCreate(false);setRefresh(n=>n+1);}}/></Modal>}
    {selected&&<Schedule venue={selected} onClose={()=>setSelected(null)}/>}
  </>;
}
