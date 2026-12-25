import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, Building2, Compass, Ticket, LogOut, Menu, X, ArrowUpRight, Calendar, MapPin, Users, AlertCircle, LoaderCircle, CircleCheck, ArrowRight, CalendarPlus, Layers3, ChevronRight } from 'lucide-react';
import { api } from './api';
import { dateFormat, eventState, timeRange, percent } from './format';

export function Brand() {
  return <div className="brand"><span className="brand-mark"><Layers3 size={23} strokeWidth={2.4}/></span><span>venue<span className="brand-accent">flow</span><span className="brand-dot">.</span></span></div>;
}

export function Button({ children, variant='primary', className='', busy=false, disabled=false, ...props }) {
  return <button className={'button '+variant+' '+className} disabled={busy || disabled} {...props}>{busy && <LoaderCircle className="spin" size={16}/>} {children}</button>;
}
export function Notice({ message, type='error' }) {
  if(!message) return null;
  const Icon=type==='success'?CircleCheck:AlertCircle;
  return <div className={'notice '+type} role={type==='error'?'alert':'status'}><Icon size={18}/><span>{message}</span></div>;
}
export function Loading() { return <div className="loading"><LoaderCircle className="spin" size={22}/> Loading…</div>; }
export function Empty({ icon:Icon=CalendarDays, title, body, action, to }) {
  return <div className="empty"><div className="empty-icon"><Icon size={28}/></div><h3>{title}</h3><p>{body}</p>{action && <Link to={to} className="button primary">{action}<ArrowRight size={16}/></Link>}</div>;
}
export function Heading({ eyebrow, title, subtitle, children }) {
  return <div className="page-heading"><div>{eyebrow&&<span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{children&&<div className="heading-actions">{children}</div>}</div>;
}
export function Field({ label, hint, children }) {
  return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;
}
export function Status({ event }) {
  const status=eventState(event);
  return <span className={'status '+status.toLowerCase().replaceAll(' ','-')}><span/>{status}</span>;
}
export function Progress({ count, capacity }) {
  return <div className="progress-wrap"><div className="progress-label"><span>{count} of {capacity} seats</span><strong>{percent(count,capacity)}%</strong></div><div className="progress"><div style={{width:Math.min(percent(count,capacity),100)+'%'}}/></div></div>;
}
export function EventCard({ event, tickets=false }) {
  const Icon=event.category==='Workshop'?Layers3:event.category==='Conference'?Users:event.category==='Meetup'?Compass:CalendarDays;
  const categoryClass=event.category.toLowerCase().replaceAll(' ','-');
  return <Link className="event-card" to={'/events/'+event.id}>
    <div className={'event-cover '+categoryClass}><Icon size={40} strokeWidth={1.5}/><span className="event-category">{event.category}</span><div className="cover-date"><strong>{new Date(event.startsAt).getDate()}</strong><span>{new Date(event.startsAt).toLocaleDateString(undefined,{month:'short'})}</span></div></div>
    <div className="event-content">
      <div className="event-title-line"><h3>{event.name}</h3><ArrowUpRight size={18}/></div>
      <div className="event-meta"><Calendar size={15}/>{dateFormat(event.startsAt)} · {timeRange(event)}</div>
      <div className="event-meta"><MapPin size={15}/>{event.venue.name || 'Venue'}</div>
      <div className="event-footer"><Status event={event}/>{tickets && event.myRegistration?<span className="small-ticket"><Ticket size={14}/>{event.myRegistration.checkedInAt?'Checked in':'Ticket issued'}</span>:<span><Users size={14}/>{event.registeredCount}/{event.capacity}</span>}</div>
    </div>
  </Link>;
}
export function Metric({ label, value, detail, icon:Icon, tone='blue' }) {
  return <div className="metric"><span className={'metric-icon '+tone}><Icon size={20}/></span><span className="metric-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
export function useLoad(path, refresh=0) {
  const [state,setState]=useState({data:null,error:'',loading:true});
  useEffect(()=>{
    const controller=new AbortController();
    setState(s=>({...s,error:'',loading:true}));
    api(path,{signal:controller.signal}).then(data=>setState({data,error:'',loading:false})).catch(error=>{
      if(error.name!=='AbortError')setState({data:null,error:error.message,loading:false});
    });
    return ()=>controller.abort();
  },[path,refresh]);
  return state;
}
export function Modal({ title, children, onClose }) {
  useEffect(()=>{
    function onKey(e){if(e.key==='Escape')onClose();}
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[onClose]);
  return <div className="modal-backdrop" onClick={onClose}><section className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={e=>e.stopPropagation()}><div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={21}/></button></div>{children}</section></div>;
}

export function Shell({ user, onLogout }) {
  const [mobile,setMobile]=useState(false);
  const organizer=user.role==='organizer';
  const links=organizer?[
    ['Overview','/',LayoutDashboard,true], ['My events','/my-events',CalendarDays], ['Venues','/venues',Building2], ['Explore events','/explore',Compass]
  ]:[['Explore events','/',Compass,true],['My tickets','/tickets',Ticket]];
  return <div className="shell">
    {mobile&&<button className="mobile-overlay" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className={'sidebar '+(mobile?'open':'')}>
      <Link to="/" className="brand-link" onClick={()=>setMobile(false)}><Brand/></Link>
      <div className="workspace-label"><span className="workspace-avatar">{organizer?<Building2 size={18}/>:<Ticket size={18}/>}</span><div><strong>{organizer?'Organizer workspace':'Attendee workspace'}</strong><small>VenueFlow</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{links.map(([text,to,Icon,end])=><NavLink key={to} to={to} end={end} onClick={()=>setMobile(false)}><Icon size={19}/><span>{text}</span></NavLink>)}</nav>
      {organizer&&<Link className="button primary create-nav" to="/events/new" onClick={()=>setMobile(false)}><CalendarPlus size={18}/> New event</Link>}
      <div className="sidebar-bottom"><div className="sidebar-user"><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.role}</small></div></div><button className="logout" onClick={onLogout}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-toggle" onClick={()=>setMobile(true)} aria-label="Open navigation"><Menu size={23}/></button><span className="breadcrumb">Workspace <ChevronRight size={15}/> <strong>{organizer?'Organizer':'Attendee'}</strong></span></div><div className="topbar-right"><span className="today"><CalendarDays size={16}/>{new Date().toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><span className="avatar mini">{user.name.slice(0,1).toUpperCase()}</span></div></header>
      <main className="main-content"><Outlet/></main>
    </div>
  </div>;
}
