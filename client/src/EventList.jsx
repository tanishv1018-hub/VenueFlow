import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Search, CalendarDays, Ticket, Plus, RefreshCw } from 'lucide-react';
import { Heading, Notice, Loading, EventCard, Empty, useLoad } from './components';
import { categories, eventState } from './format';

const copy={
  discover:['Explore events','Discover upcoming events and reserve your spot.'],
  mine:['My events','Manage the events you have created.'],
  tickets:['My tickets','Find your registrations and digital tickets.']
};
export default function EventList({mode='discover'}){
  const role = useOutletContext();
  const [search,setSearch]=useState(''),[category,setCategory]=useState('all'),[status,setStatus]=useState('all'),[refresh,setRefresh]=useState(0);
  const {data,error,loading}=useLoad('/events?mode='+mode,refresh);
  const events=data?.events??[];
  const filtered=useMemo(()=>events.filter(e=>(category==='all'||e.category===category)&&(status==='all'||eventState(e)===status)&&[e.name,e.venue.name,e.description].some(v=>v?.toLowerCase().includes(search.toLowerCase().trim()))),[events,category,status,search]);
  return <>
    <Heading className={'workspace-hero '+(mode==='mine'?'':'discovery-hero')} title={copy[mode][0]} subtitle={copy[mode][1]}>
      <button className="button secondary" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={16}/> Refresh</button>
      {mode==='mine'&&<Link className="button primary" to="/events/new"><Plus size={17}/> New event</Link>}
      {mode==='discover'&&role==='attendee'&&<Link className="button primary" to="/tickets"><Ticket size={17}/> View my tickets</Link>}
    </Heading>
    <div className="panel filters event-filters" role="search" aria-label="Filter events"><div className="search-input"><Search size={18}/><input placeholder="Search events or venues…" value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search events"/></div>
      <select value={category} onChange={e=>setCategory(e.target.value)} aria-label="Filter category"><option value="all">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
      <select value={status} onChange={e=>setStatus(e.target.value)} aria-label="Filter status"><option value="all">All statuses</option>{['Upcoming','Full','In progress','Ended','Cancelled'].map(c=><option key={c}>{c}</option>)}</select>
      <p className="results-label" role="status">{loading||error?'':filtered.length+' '+(filtered.length===1?'event':'events')}</p>
    </div>
    <Notice message={error}/>
    {loading?<Loading/>:filtered.length?<div className="event-grid">{filtered.map(e=><EventCard key={e.id} event={e} tickets={mode==='tickets'}/>)}</div>:!error&&<div className="panel"><Empty icon={mode==='tickets'?Ticket:CalendarDays} title={events.length?'No matching events':mode==='tickets'?'No tickets yet':mode==='mine'?'No events yet':'No upcoming events'} body={events.length?'Try a different search or filter.':mode==='tickets'?'Explore events and register to get your first ticket.':mode==='mine'?'Create your first event to start accepting registrations.':'New events will appear here when organizers publish them.'} action={!events.length?mode==='tickets'?'Explore events':mode==='mine'?'Create event':undefined:undefined} to={mode==='tickets'?'/':'/events/new'}/></div>}
  </>;
}
