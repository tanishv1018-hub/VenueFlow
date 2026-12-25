import { useState } from 'react';
import { ArrowRight, CalendarDays, Ticket, ShieldCheck, Building2, Mail, LockKeyhole, UserRound } from 'lucide-react';
import { api } from './api';
import { Brand, Button, Field, Notice } from './components';

export default function AuthPage({ onLogin }) {
  const [register,setRegister]=useState(false);
  const [form,setForm]=useState({name:'',email:'',password:'',role:'attendee'});
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  const update=(e)=>setForm(f=>({...f,[e.target.name]:e.target.value}));
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try {
      const session=await api('/auth/'+(register?'register':'login'),{method:'POST',body:register?form:{email:form.email,password:form.password},authenticated:false});
      onLogin(session);
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <main className="auth-page">
    <section className="auth-brand-panel">
      <Brand/>
      <div className="auth-story"><span className="auth-kicker">EVENT MANAGEMENT, SIMPLIFIED</span><h1>Make room for<br/>better events<span>.</span></h1><p>Schedule venues, manage registrations and welcome attendees — all in one place.</p>
        <div className="auth-features"><div><Building2 size={21}/><span><strong>Conflict-free scheduling</strong><small>Reserve shared spaces without double bookings.</small></span></div><div><Ticket size={21}/><span><strong>Digital tickets</strong><small>Register and verify a unique QR ticket.</small></span></div><div><ShieldCheck size={21}/><span><strong>Reliable check-in</strong><small>Prevent duplicate entries and track attendance.</small></span></div></div>
      </div>
      <div className="auth-decoration"><div className="orbit one"/><div className="orbit two"/><div className="orbit three"/><CalendarDays size={150} strokeWidth={0.6}/></div>
      <small className="auth-foot">VenueFlow · Built for organizers and attendees</small>
    </section>
    <section className="auth-form-panel">
      <div className="auth-form-inner"><div className="mobile-brand"><Brand/></div><span className="eyebrow">{register?'CREATE ACCOUNT':'WELCOME BACK'}</span><h2>{register?'Get started':'Sign in to VenueFlow'}</h2><p>{register?'Choose how you want to use VenueFlow.':'Enter your account details to continue.'}</p>
      <form className="form-stack" onSubmit={submit}>
        {register&&<div className="field"><span>Account type</span><div className="role-picker" role="group" aria-label="Account type"><button type="button" aria-label="Organizer" aria-pressed={form.role==='organizer'} className={form.role==='organizer'?'selected':''} onClick={()=>setForm(f=>({...f,role:'organizer'}))}><Building2 size={20}/><strong>Organizer</strong><small>Create and manage events</small></button><button type="button" aria-label="Attendee" aria-pressed={form.role==='attendee'} className={form.role==='attendee'?'selected':''} onClick={()=>setForm(f=>({...f,role:'attendee'}))}><Ticket size={20}/><strong>Attendee</strong><small>Find events and get tickets</small></button></div></div>}
        {register&&<Field label="Full name"><div className="input-icon"><UserRound size={17}/><input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="Your name" required minLength={2} maxLength={80}/></div></Field>}
        <Field label="Email address"><div className="input-icon"><Mail size={17}/><input type="email" name="email" value={form.email} onChange={update} autoComplete="email" placeholder="you@example.com" required/></div></Field>
        <Field label="Password" hint={register?'At least 8 characters.':undefined}><div className="input-icon"><LockKeyhole size={17}/><input type="password" name="password" value={form.password} onChange={update} autoComplete={register?'new-password':'current-password'} required minLength={register?8:1} maxLength={128} placeholder="Enter your password"/></div></Field>
        <Notice message={error}/>
        <Button busy={busy} type="submit" className="full">{register?'Create account':'Sign in'}<ArrowRight size={18}/></Button>
      </form>
      <p className="auth-switch">{register?'Already have an account?':'New to VenueFlow?'} <button className="text-button" onClick={()=>{setRegister(!register);setError('');}}>{register?'Sign in':'Create an account'}</button></p></div>
    </section>
  </main>;
}
