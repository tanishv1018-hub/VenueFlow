import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import {readSession,storeSession,api} from './api';
import {Shell,Loading} from './components';
import AuthPage from './Auth';
import Dashboard from './Dashboard';
import EventList from './EventList';
import Venues from './Venues';
import CreateEvent from './CreateEvent';
import EventDetail from './EventDetail';
import './styles.css';

function App(){
  const [session,setSession]=useState(readSession);
  const [checking,setChecking]=useState(!!readSession());
  useEffect(()=>{
    function expired(){setSession(null);setChecking(false);}
    window.addEventListener('venueflow:expired',expired);
    const controller=new AbortController();
    if(readSession())api('/auth/me',{signal:controller.signal}).then(({user})=>{
      const updated={...readSession(),user};
      storeSession(updated);setSession(updated);
    }).catch(err=>{
      if(err.name!=='AbortError'&&err.code==='UNAUTHORIZED'){storeSession(null);setSession(null);}
    }).finally(()=>setChecking(false));
    return ()=>{controller.abort();window.removeEventListener('venueflow:expired',expired);};
  },[]);
  function login(s){storeSession(s);setSession(s);}
  function logout(){storeSession(null);setSession(null);}
  if(checking)return <div className="initial-loading"><Loading/></div>;
  if(!session)return <AuthPage onLogin={login}/>;
  const user=session.user, organizer=user.role==='organizer';
  return <Routes><Route element={<Shell user={user} onLogout={logout}/>}>
    <Route index element={organizer?<Dashboard user={user}/>:<EventList key="discover" mode="discover"/>}/>
    <Route path="explore" element={<EventList key="explore" mode="discover"/>}/>
    <Route path="my-events" element={organizer?<EventList key="mine" mode="mine"/>:<Navigate to="/" replace/>}/>
    <Route path="venues" element={organizer?<Venues/>:<Navigate to="/" replace/>}/>
    <Route path="tickets" element={!organizer?<EventList key="tickets" mode="tickets"/>:<Navigate to="/" replace/>}/>
    <Route path="events/new" element={organizer?<CreateEvent/>:<Navigate to="/" replace/>}/>
    <Route path="events/:id" element={<EventDetail user={user}/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Route></Routes>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
