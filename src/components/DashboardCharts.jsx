import {Link} from 'react-router-dom';
import {useState} from 'react';
import {useApp} from '../context/AppContext';
import {Badge,Empty} from './ui';

const colors={Applied:'bg-sky-500',Selected:'bg-emerald-500','Not Selected':'bg-rose-400'};
export default function DashboardCharts(){
const {db}=useApp(),[mode,setMode]=useState('drives');
const rows=mode==='drives'?db.drives.map(d=>({label:d.company,value:db.applications.filter(a=>a.driveId===d.id).length,detail:`${d.title} · ${d.status}`,to:`/officer/applicants?drive=${d.id}`})):['Applied','Selected','Not Selected'].map(status=>({label:status,value:db.applications.filter(a=>a.status===status).length,detail:`${db.applications.filter(a=>a.status===status).length} applications`,to:`/officer/applicants?status=${encodeURIComponent(status)}`,status}));
const max=Math.max(1,...rows.map(r=>r.value));
const selected=db.applications.filter(a=>a.status==='Selected').length;
const applicationCount=db.applications.length;
const pct=applicationCount?Math.round(selected/applicationCount*100):0;
return <section className="mb-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
<div className="card"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy-900">Placement activity</h2><p className="text-sm text-slate-500">Applications and drive engagement</p></div><div className="flex rounded-xl bg-slate-100 p-1">{[['drives','By drive'],['status','By result']].map(([key,label])=><button key={key} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${mode===key?'bg-white text-navy-900 shadow-sm':'text-slate-500'}`} onClick={()=>setMode(key)}>{label}</button>)}</div></div>
{rows.length&&rows.some(r=>r.value>0)?<div className="space-y-4">{rows.map((r,index)=><Link key={r.label} to={r.to} className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400" aria-label={`${r.label}: ${r.value} applications`}><div className="mb-1 flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium text-slate-700 group-hover:text-navy-900">{r.label}{r.detail&&mode==='drives'&&<span className="ml-2 hidden text-xs font-normal text-slate-400 sm:inline">{r.detail}</span>}</span><span className="font-bold tabular-nums text-navy-900">{r.value}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all ${r.status?colors[r.status]:['bg-sky-500','bg-indigo-400','bg-emerald-500','bg-amber-400','bg-violet-400'][index%5]}`} style={{width:`${Math.max(r.value?6:0,r.value/max*100)}%`}}/></div></Link>)}</div>:<Empty title="No activity to chart" hint="Drive and application activity will appear here."/>}
</div>
<div className="card flex flex-col"><div><h2 className="font-bold text-navy-900">Selection outcomes</h2><p className="text-sm text-slate-500">Results across all applications</p></div><div className="my-5 flex flex-1 items-center justify-center"><div className="relative grid h-36 w-36 place-items-center rounded-full" style={{background:`conic-gradient(#10b981 ${pct}%, #e2e8f0 0)`}}><div className="grid h-28 w-28 place-content-center rounded-full bg-white text-center"><strong className="text-2xl text-navy-900">{pct}%</strong><span className="text-xs text-slate-500">selected</span></div></div></div><div className="grid grid-cols-3 gap-2 text-center">{[['Selected',selected,'green','Selected'],['In review',db.applications.filter(a=>a.status==='Applied').length,'sky','Applied'],['Not selected',db.applications.filter(a=>a.status==='Not Selected').length,'red','Not Selected']].map(([label,count,tone,status])=><Link key={label} to={`/officer/applicants?status=${encodeURIComponent(status)}`} className="rounded-xl bg-slate-50 p-2 hover:bg-sky-50"><p className="text-lg font-bold text-navy-900">{count}</p><Badge tone={tone}>{label}</Badge></Link>)}</div></div>
</section>
}
