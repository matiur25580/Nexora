import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Building2, CalendarClock, CirclePlus, RefreshCw, Search, Users } from 'lucide-react';

type Organization = { id: string; name: string; role: string };
type Contact = { name: string; email?: string; title?: string; phone?: string; isPrimary?: boolean };
type Customer = { _id: string; name: string; domain?: string | null; industry?: string | null; segment: string; lifecycleStage: string; description?: string | null; ownerUserId?: { displayName: string; email: string } | string; contacts: Contact[]; updatedAt: string };
type TimelineEvent = { _id: string; type: string; title: string; description?: string | null; occurredAt: string; actorUserId?: { displayName: string } };
type Props = { accessToken: string; onAccessTokenChange: (token: string) => void };
const API = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api/v1';
const stages = ['prospect','onboarding','customer','former'];
const stageLabels: Record<string,string> = { prospect:'Prospect',onboarding:'Onboarding',customer:'Customer',former:'Former' };
const segmentLabels: Record<string,string> = { smb:'SMB',mid_market:'Mid-market',enterprise:'Enterprise',strategic:'Strategic' };
const transitions: Record<string,string[]> = { prospect:['onboarding'],onboarding:['customer','prospect'],customer:['former'],former:['onboarding'] };

export default function CustomersWorkspace({accessToken,onAccessTokenChange}:Props) {
 const [organizations,setOrganizations]=useState<Organization[]>([]);
 const [organizationId,setOrganizationId]=useState('');
 const [customers,setCustomers]=useState<Customer[]>([]);
 const [selectedId,setSelectedId]=useState('');
 const [timeline,setTimeline]=useState<TimelineEvent[]>([]);
 const [query,setQuery]=useState('');
 const [stageFilter,setStageFilter]=useState('');
 const [name,setName]=useState('');
 const [domain,setDomain]=useState('');
 const [industry,setIndustry]=useState('');
 const [segment,setSegment]=useState('smb');
 const [contactName,setContactName]=useState('');
 const [contactEmail,setContactEmail]=useState('');
 const [eventTitle,setEventTitle]=useState('');
 const [eventDescription,setEventDescription]=useState('');
 const [stageReason,setStageReason]=useState('');
 const [nextStage,setNextStage]=useState('');
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');

 const request=useCallback(async<T,>(path:string,init:RequestInit={})=>{
  const headers=new Headers(init.headers);headers.set('Authorization','Bearer '+accessToken);
  if(init.body)headers.set('Content-Type','application/json');
  let response=await fetch(API+path,{...init,headers,credentials:'include'});
  if(response.status===401){
   const refresh=await fetch(API+'/auth/refresh',{method:'POST',credentials:'include'});
   if(refresh.ok){const token=await refresh.json();onAccessTokenChange(token.data.accessToken);headers.set('Authorization','Bearer '+token.data.accessToken);response=await fetch(API+path,{...init,headers,credentials:'include'});}
  }
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload.error?.message??'Customer request failed.');
  return payload.data as T;
 },[accessToken,onAccessTokenChange]);

 const loadOrganizations=useCallback(async()=>{
  try{const data=await request<Organization[]>('/organizations');setOrganizations(data);setOrganizationId(current=>data.some(org=>org.id===current)?current:data[0]?.id??'');}
  catch(e){setError(e instanceof Error?e.message:'Unable to load organizations.');}
 },[request]);
 useEffect(()=>{void loadOrganizations();},[loadOrganizations]);

 const loadCustomers=useCallback(async()=>{
  if(!organizationId){setCustomers([]);setSelectedId('');setLoading(false);return;}
  setLoading(true);setError('');
  try{
   const params=new URLSearchParams({page:'1',limit:'50'});
   if(query.trim())params.set('q',query.trim());
   if(stageFilter)params.set('stage',stageFilter);
   const data=await request<{items:Customer[]}>('/organizations/'+organizationId+'/customers?'+params.toString());
   setCustomers(data.items);
   setSelectedId(current=>data.items.some(item=>item._id===current)?current:data.items[0]?._id??'');
  }catch(e){setError(e instanceof Error?e.message:'Unable to load customers.');}
  finally{setLoading(false);}
 },[organizationId,query,stageFilter,request]);
 useEffect(()=>{const id=window.setTimeout(()=>void loadCustomers(),220);return()=>window.clearTimeout(id);},[loadCustomers]);

 const selected=useMemo(()=>customers.find(item=>item._id===selectedId)??null,[customers,selectedId]);
 const canWrite=organizations.find(org=>org.id===organizationId)?.role && ['owner','admin','csm_manager','csm'].includes(organizations.find(org=>org.id===organizationId)!.role);
 const loadTimeline=useCallback(async()=>{
  if(!organizationId||!selectedId){setTimeline([]);return;}
  try{const data=await request<{items:TimelineEvent[]}>('/organizations/'+organizationId+'/customers/'+selectedId+'/timeline?page=1&limit=30');setTimeline(data.items);}
  catch(e){setError(e instanceof Error?e.message:'Unable to load customer timeline.');}
 },[organizationId,selectedId,request]);
 useEffect(()=>{void loadTimeline();},[loadTimeline]);

 const createCustomer=async(event:FormEvent)=>{
  event.preventDefault();if(!organizationId)return;setBusy(true);setError('');setNotice('');
  try{
   const contacts=contactName.trim()?[{name:contactName.trim(),...(contactEmail.trim()?{email:contactEmail.trim()}:{}),isPrimary:true}]:[];
   const data=await request<Customer>('/organizations/'+organizationId+'/customers',{method:'POST',body:JSON.stringify({name,domain:domain||undefined,industry:industry||undefined,segment,contacts})});
   setName('');setDomain('');setIndustry('');setContactName('');setContactEmail('');setNotice('Customer account created.');await loadCustomers();setSelectedId(data._id);
  }catch(e){setError(e instanceof Error?e.message:'Unable to create customer account.');}
  finally{setBusy(false);}
 };
 const addEvent=async(event:FormEvent)=>{
  event.preventDefault();if(!selected)return;setBusy(true);setError('');setNotice('');
  try{await request('/organizations/'+organizationId+'/customers/'+selected._id+'/timeline',{method:'POST',body:JSON.stringify({type:'note',title:eventTitle,description:eventDescription||undefined})});setEventTitle('');setEventDescription('');setNotice('Timeline note added.');await loadTimeline();}
  catch(e){setError(e instanceof Error?e.message:'Unable to add timeline note.');}
  finally{setBusy(false);}
 };
 const changeStage=async(event:FormEvent)=>{
  event.preventDefault();if(!selected||!nextStage)return;setBusy(true);setError('');setNotice('');
  try{await request('/organizations/'+organizationId+'/customers/'+selected._id+'/stage',{method:'POST',body:JSON.stringify({lifecycleStage:nextStage,reason:stageReason})});setStageReason('');setNextStage('');setNotice('Customer lifecycle updated.');await loadCustomers();}
  catch(e){setError(e instanceof Error?e.message:'Unable to update lifecycle.');}
  finally{setBusy(false);}
 };

 return <section className="customers-workspace" id="customers-workspace">
  <div className="customers-heading"><div><p className="eyebrow">MILESTONE 4 · CUSTOMER 360</p><h2>Customer accounts</h2><p>Organization-scoped account profiles, lifecycle visibility and an append-only relationship timeline.</p></div><span className="customer-security"><Users size={15}/> Tenant-isolated records</span></div>
  {error&&<p className="org-error" role="alert">{error}</p>}{notice&&<p className="org-notice" role="status">{notice}</p>}
  <div className="customer-toolbar"><label><Building2 size={15}/><select value={organizationId} onChange={e=>setOrganizationId(e.target.value)} aria-label="Organization">{organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}</select></label><label className="customer-search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search accounts or domains" aria-label="Search accounts"/></label><select value={stageFilter} onChange={e=>setStageFilter(e.target.value)} aria-label="Lifecycle filter"><option value="">All lifecycle stages</option>{stages.map(stage=><option key={stage} value={stage}>{stageLabels[stage]}</option>)}</select><button className="customer-refresh" onClick={()=>void loadCustomers()} disabled={loading}><RefreshCw size={13}/>Refresh</button></div>
  <div className="customer-layout">
   <div className="customer-list-panel">
    {canWrite&&<form className="customer-create-form" onSubmit={createCustomer}><b><CirclePlus size={15}/> Add customer account</b><input required minLength={2} maxLength={160} value={name} onChange={e=>setName(e.target.value)} placeholder="Company or account name"/><div className="customer-form-row"><input value={domain} onChange={e=>setDomain(e.target.value)} placeholder="company.com"/><select value={segment} onChange={e=>setSegment(e.target.value)}>{Object.entries(segmentLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div><input value={industry} onChange={e=>setIndustry(e.target.value)} placeholder="Industry (optional)"/><input value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Primary contact name (optional)"/>{contactName.trim()&&<input type="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder="Primary contact email (optional)"/>}<button disabled={busy||!organizationId}>{busy?'Saving…':'Create account'}</button></form>}
    <div className="customer-list-head"><b>Accounts</b><span>{customers.length} shown</span></div>
    {loading?<p className="customer-empty">Loading accounts…</p>:customers.length===0?<p className="customer-empty">No customer accounts match this view.</p>:customers.map(customer=><button key={customer._id} className={'customer-list-item '+(selectedId===customer._id?'active':'')} onClick={()=>setSelectedId(customer._id)}><span className="customer-avatar">{customer.name.slice(0,1).toUpperCase()}</span><span><b>{customer.name}</b><small>{customer.domain||customer.industry||'Account profile'}</small></span><em>{stageLabels[customer.lifecycleStage]}</em></button>)}
   </div>
   <div className="customer-detail-panel">
    {!selected?<div className="customer-empty large"><Users size={24}/><b>Select a customer account</b><span>Choose an account to inspect its 360 profile and timeline.</span></div>:<>
     <div className="customer-detail-head"><div><p className="eyebrow">ACCOUNT PROFILE</p><h3>{selected.name}</h3><p>{selected.domain||'No website domain recorded'} · {segmentLabels[selected.segment]||selected.segment}</p></div><span className={'customer-stage stage-'+selected.lifecycleStage}>{stageLabels[selected.lifecycleStage]}</span></div>
     <div className="customer-facts"><div><small>Industry</small><b>{selected.industry||'Not specified'}</b></div><div><small>Primary contact</small><b>{selected.contacts.find(c=>c.isPrimary)?.name||'Not recorded'}</b></div><div><small>Last updated</small><b>{new Date(selected.updatedAt).toLocaleDateString()}</b></div></div>
     {canWrite&&transitions[selected.lifecycleStage]?.length>0&&<form className="customer-stage-form" onSubmit={changeStage}><b>Advance lifecycle</b><select required value={nextStage} onChange={e=>setNextStage(e.target.value)}><option value="">Choose next stage</option>{transitions[selected.lifecycleStage].map(stage=><option key={stage} value={stage}>{stageLabels[stage]}</option>)}</select><input required minLength={3} maxLength={500} value={stageReason} onChange={e=>setStageReason(e.target.value)} placeholder="Reason for this lifecycle change"/><button disabled={busy||!nextStage}>Update stage</button></form>}
     <div className="customer-timeline-head"><div><h4>Relationship timeline</h4><p>Recorded account activity, notes and lifecycle changes.</p></div><CalendarClock size={17}/></div>
     {canWrite&&<form className="customer-note-form" onSubmit={addEvent}><input required minLength={2} maxLength={160} value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="Add a timeline note title"/><textarea maxLength={3000} value={eventDescription} onChange={e=>setEventDescription(e.target.value)} placeholder="Context, outcome or next step (optional)"/><button disabled={busy}>Add note</button></form>}
     <div className="customer-timeline">{timeline.length===0?<p className="customer-empty">No relationship events recorded yet.</p>:timeline.map(event=><article key={event._id}><span className="timeline-dot"/><div><b>{event.title}</b><small>{event.type.replace('_',' ')} · {new Date(event.occurredAt).toLocaleString()} · {event.actorUserId?.displayName||'Team member'}</small>{event.description&&<p>{event.description}</p>}</div></article>)}</div>
    </>}
   </div>
  </div>
 </section>;
}
