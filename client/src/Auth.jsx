import { useState } from 'react';
import { ArrowRight, Ticket, ShieldCheck, Building2, Mail, LockKeyhole, UserRound } from 'lucide-react';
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
    <section className="auth-showcase" aria-label="VenueFlow features">
      <div className="auth-story">
        <Brand/>
        <div><h2>Make room for better events.</h2><p>Reserve venues, manage registrations, and check in attendees.</p></div>
      </div>
      <div className="auth-features">
        <div><Building2 size={23} aria-hidden="true"/><strong>Venue reservations</strong><p>See when a shared space is available.</p></div>
        <div><Ticket size={23} aria-hidden="true"/><strong>Digital tickets</strong><p>Get a unique QR code when you register.</p></div>
        <div><ShieldCheck size={23} aria-hidden="true"/><strong>Ticket check-in</strong><p>Verify tickets and prevent duplicate entries.</p></div>
      </div>
    </section>
    <section className="auth-form-panel" aria-labelledby="auth-title">
      <div className="auth-form-inner"><div className="mobile-brand"><Brand/></div><h1 id="auth-title">{register?'Get started':'Sign in to VenueFlow'}</h1>
      <form className="form-stack" onSubmit={submit}>
        {register&&<div className="field"><span>Account type</span><div className="role-picker" role="group" aria-label="Account type"><button type="button" aria-label="Organizer" aria-pressed={form.role==='organizer'} className={form.role==='organizer'?'selected':''} onClick={()=>setForm(f=>({...f,role:'organizer'}))}><Building2 size={20}/><strong>Organizer</strong><small>Create and manage events</small></button><button type="button" aria-label="Attendee" aria-pressed={form.role==='attendee'} className={form.role==='attendee'?'selected':''} onClick={()=>setForm(f=>({...f,role:'attendee'}))}><Ticket size={20}/><strong>Attendee</strong><small>Find events and get tickets</small></button></div></div>}
        {register&&<Field label="Full name"><div className="input-icon"><UserRound size={17}/><input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="Your name" required minLength={2} maxLength={80}/></div></Field>}
        <Field label="Email address"><div className="input-icon"><Mail size={17}/><input type="email" name="email" value={form.email} onChange={update} autoComplete="email" placeholder="you@example.com" required/></div></Field>
        <Field label="Password" hint={register?'At least 8 characters.':undefined}><div className="input-icon"><LockKeyhole size={17}/><input type="password" name="password" value={form.password} onChange={update} autoComplete={register?'new-password':'current-password'} required minLength={register?8:1} maxLength={128} placeholder="Enter your password"/></div></Field>
        <Notice message={error}/>
        <Button busy={busy} type="submit" className="full">{register?'Create account':'Sign in'}<ArrowRight size={18}/></Button>
      </form>
      <p className="auth-switch">{register?'Already have an account?':'New to VenueFlow?'} <button type="button" className="text-button" disabled={busy} onClick={()=>{setRegister(!register);setError('');}}>{register?'Sign in':'Create an account'}</button></p></div>
    </section>
  </main>;
}
