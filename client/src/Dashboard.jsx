import { Link } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Users, TicketCheck, Building2, ArrowRight, Plus, MapPin, Clock3, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Heading, Metric, EventCard, Status, Notice, Empty, Loading, useLoad } from './components';
import { dateFormat, timeRange } from './format';

export default function Dashboard({user}){
  const [refresh,setRefresh]=useState(0);
  const eventsLoad=useLoad('/events?mode=mine',refresh);
  const venuesLoad=useLoad('/venues',refresh);
  const events=eventsLoad.data?.events??[];
  const active=events.filter(e=>e.status==='published');
  const upcoming=active.filter(e=>new Date(e.endsAt)>new Date());
  const total=active.reduce((sum,e)=>sum+e.registeredCount,0);
  const checked=active.reduce((sum,e)=>sum+e.checkedInCount,0);
  return <>
    <Heading className="workspace-hero" title={'Good to see you, '+user.name.split(' ')[0]+'.'} subtitle="Manage your events, venues and registrations.">
      <button className="button secondary" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={16}/> Refresh</button><Link to="/events/new" className="button primary"><Plus size={18}/> Create event</Link>
    </Heading>
    <Notice message={eventsLoad.error||venuesLoad.error}/>
    {eventsLoad.loading||venuesLoad.loading?<Loading/>:<>
      <div className="metrics-grid">
        <Metric label="Upcoming events" value={upcoming.length} detail="Published & not ended" icon={CalendarDays}/>
        <Metric label="Registrations" value={total} detail="Across published events" icon={Users} tone="violet"/>
        <Metric label="Checked in" value={checked} detail="Verified attendance" icon={TicketCheck} tone="green"/>
        <Metric label="Shared venues" value={venuesLoad.data?.venues.length??0} detail="Available to schedule" icon={Building2} tone="orange"/>
      </div>
      <section className="section">
        <div className="section-heading"><h2>Your upcoming events</h2><Link className="text-link" to="/my-events">All events <ArrowRight size={16}/></Link></div>
        {upcoming.length? <div className="event-grid">{upcoming.slice(0,3).map(event=><EventCard key={event.id} event={event}/>)}</div>:<div className="panel"><Empty title="Your next event starts here" body="Add a venue and schedule your first event to get started." action="Create an event" to="/events/new" icon={CalendarPlus}/></div>}
      </section>
      <section className="section">
        <div className="section-heading"><div><h2>Event overview</h2><p>Registrations and attendance across your events.</p></div></div>
        <div className="panel table-panel">{events.length?<div className="table-scroll" tabIndex={0} role="region" aria-label="Event overview table"><table><thead><tr><th scope="col">Event</th><th scope="col">Schedule</th><th scope="col">Registrations</th><th scope="col">Checked in</th><th scope="col">Status</th></tr></thead><tbody>{events.map(event=><tr key={event.id}><td><Link className="table-event-link" to={'/events/'+event.id}>{event.name}</Link><small className="table-sub"><MapPin size={12}/>{event.venue.name}</small></td><td>{dateFormat(event.startsAt)}<small className="table-sub"><Clock3 size={12}/>{timeRange(event)}</small></td><td>{event.registeredCount} / {event.capacity}</td><td>{event.checkedInCount}</td><td><Status event={event}/></td></tr>)}</tbody></table></div>:<Empty icon={CalendarDays} title="No events yet" body="Your event activity will appear here as soon as you create one."/>}</div>
      </section>
    </>}
  </>;
}
