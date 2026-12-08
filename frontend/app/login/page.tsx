'use client';
import { FormEvent, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function signIn(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('Signing in…');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    window.location.assign('/dashboard');
  }
  return <main className="wrap" style={{maxWidth:520,paddingTop:80}}><div className="panel">
    <a className="logo" href="/">GrowPilot <span>AI</span></a><h1 style={{fontSize:36}}>Sign in</h1>
    <p className="muted">Access your business workspace.</p>
    <form onSubmit={signIn}><input type="email" autoComplete="email" required placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
      <input type="password" autoComplete="current-password" required placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/>
      <button className="btn" disabled={busy}>{busy?'Please wait…':'Sign in'}</button></form>
    <p className="muted" aria-live="polite">{message}</p><p className="muted">Account creation is currently admin/invitation-led for the MVP.</p>
  </div></main>;
}
