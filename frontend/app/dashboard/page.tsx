'use client';
import { FormEvent, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Membership = { business_id: string; role: string; businesses: { id: string; name: string } | null };
type Lead = { id: string; name: string; phone: string | null; email: string | null; source: string | null; status: string; notes: string | null };
const API = process.env.NEXT_PUBLIC_API_URL;
const STATUSES = ['New','Interested','Follow-up','Converted','Lost'];

export default function Dashboard() {
  const [memberships,setMemberships] = useState<Membership[]>([]);
  const [businessId,setBusinessId] = useState('');
  const [leads,setLeads] = useState<Lead[]>([]);
  const [name,setName] = useState(''); const [phone,setPhone] = useState('');
  const [email,setEmail] = useState(''); const [error,setError] = useState('');
  const [loading,setLoading] = useState(true); const [userEmail,setUserEmail] = useState('');

  async function getToken() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.assign('/login'); throw new Error('Please sign in again.'); }
    return session.access_token;
  }
  async function api(path:string, init:RequestInit = {}) {
    const token = await getToken();
    const response = await fetch(`${API}${path}`, { ...init, headers: {
      'Content-Type':'application/json', 'Authorization':`Bearer ${token}`, 'X-Business-ID':businessId, ...(init.headers||{})
    }});
    if (!response.ok) throw new Error((await response.text()) || `Request failed (${response.status})`);
    return response.status === 204 ? null : response.json();
  }
  async function loadLeads() { if (!businessId) return; setError(''); try { setLeads(await api('/api/leads')); } catch(e) { setError(e instanceof Error?e.message:'Could not load leads'); } }
  useEffect(()=>{ (async()=>{
    try {
      const {data:{session}} = await supabase.auth.getSession();
      if (!session) { window.location.assign('/login'); return; }
      setUserEmail(session.user.email||'');
      const {data,error:membershipError} = await supabase.from('business_members').select('business_id,role,businesses(id,name)');
      if (membershipError) throw membershipError;
      const rows = (data||[]) as unknown as Membership[]; setMemberships(rows);
      if (rows.length) setBusinessId(rows[0].business_id); else setError('No business is linked to this account yet. Ask the GrowPilot admin to complete your onboarding.');
    } catch(e) { setError(e instanceof Error?e.message:'Could not initialize dashboard'); }
    finally { setLoading(false); }
  })(); },[]);
  useEffect(()=>{ if (businessId) loadLeads(); },[businessId]);
  async function addLead(e:FormEvent) { e.preventDefault(); try { await api('/api/leads',{method:'POST',body:JSON.stringify({name,phone,email,source:'Dashboard'})}); setName('');setPhone('');setEmail('');await loadLeads(); } catch(e) {setError(e instanceof Error?e.message:'Could not save lead');} }
  async function changeStatus(id:string,status:string) { try { await api(`/api/leads/${id}`,{method:'PATCH',body:JSON.stringify({status})}); await loadLeads(); } catch(e) {setError(e instanceof Error?e.message:'Could not update lead');} }
  async function signOut() { await supabase.auth.signOut(); window.location.assign('/login'); }
  const businessName = memberships.find(m=>m.business_id===businessId)?.businesses?.name || 'Business workspace';
  return <main className="wrap"><nav className="nav"><a className="logo" href="/">GrowPilot <span>AI</span></a><div style={{display:'flex',gap:12,alignItems:'center'}}><span className="muted">{userEmail}</span><button className="btn secondary" onClick={signOut}>Sign out</button></div></nav>
    <section className="section"><span className="pill">CUSTOMER WORKSPACE</span><h1 style={{fontSize:42}}>{businessName}</h1><p className="muted">Manage enquiries and your lead pipeline.</p>
    {memberships.length>1&&<div className="panel"><label htmlFor="business">Business workspace</label><select id="business" value={businessId} onChange={e=>setBusinessId(e.target.value)}>{memberships.map(m=><option key={m.business_id} value={m.business_id}>{m.businesses?.name||m.business_id}</option>)}</select></div>}
    {error&&<div className="panel" role="alert"><p style={{color:'#b42318'}}>{error}</p></div>}
    {loading?<p className="muted">Loading workspace…</p>:<>
      <div className="stats"><div className="stat"><b>{leads.length}</b><small>Total leads</small></div><div className="stat"><b>{leads.filter(x=>x.status==='New').length}</b><small>New</small></div><div className="stat"><b>{leads.filter(x=>x.status==='Interested').length}</b><small>Interested</small></div><div className="stat"><b>{leads.filter(x=>x.status==='Converted').length}</b><small>Converted</small></div></div>
      <div className="panel"><h2>Add a lead</h2><form onSubmit={addLead}><input value={name} onChange={e=>setName(e.target.value)} placeholder="Customer name" required/><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number"/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email (optional)"/><button className="btn" disabled={!businessId}>Save lead</button></form></div>
      <div className="panel"><h2>Lead pipeline</h2><div style={{overflowX:'auto'}}><table><thead><tr><th>Name</th><th>Phone</th><th>Source</th><th>Status</th></tr></thead><tbody>{leads.map(l=><tr key={l.id}><td>{l.name}</td><td>{l.phone||'—'}</td><td>{l.source||'—'}</td><td><select value={l.status} onChange={e=>changeStatus(l.id,e.target.value)}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}{leads.length===0&&<tr><td colSpan={4}>No leads yet. Add your first lead above.</td></tr>}</tbody></table></div></div>
    </>}</section></main>;
}
