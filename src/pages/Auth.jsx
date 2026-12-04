import {useState} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {Eye,EyeOff,Workflow} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {Field} from '../components/ui';

export default function Auth({mode}){
  const {act,loading}=useApp(),navigate=useNavigate(),registering=mode==='register';
  const [role,setRole]=useState('student'),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[errors,setErrors]=useState({});
  const [form,setForm]=useState({name:'',email:'',password:'',usn:'',dept:'CSE',cgpa:'',backlogs:'0',officerCode:''});
  const change=key=>event=>setForm(current=>({...current,[key]:event.target.value}));
  const submit=async event=>{
    event.preventDefault();
    const validation={};
    if(registering&&form.name.trim().length<2)validation.name='Enter your full name.';
    if(!/^\S+@\S+\.\S+$/.test(form.email))validation.email='Enter a valid email address.';
    if(form.password.length<8)validation.password='Use at least 8 characters.';
    if(registering&&role==='student'){
      if(!/^4MT\d{2}[A-Z]{2}\d{3}$/.test(form.usn))validation.usn='USN format: 4MT24CS012.';
      if(form.cgpa===''||+form.cgpa<0||+form.cgpa>10)validation.cgpa='CGPA must be between 0 and 10.';
      if(form.backlogs===''||!Number.isInteger(+form.backlogs)||+form.backlogs<0)validation.backlogs='Enter a whole number of backlogs.';
    }
    if(registering&&role==='officer'&&!form.officerCode.trim())validation.officerCode='Enter the officer registration code.';
    setErrors(validation);
    if(Object.keys(validation).length)return;
    setBusy(true);
    try{
      const account=registering
        ?await act.register({...form,role,department:form.dept,graduationYear:new Date().getFullYear()+1})
        :await act.login({email:form.email,password:form.password});
      navigate(account.role==='student'?'/student':'/officer');
    }catch(error){
      setErrors(current=>({...current,form:error instanceof Error?error.message:'Unable to authenticate. Please retry.'}));
    }finally{setBusy(false)}
  };
  return <div className="grid min-h-screen lg:grid-cols-2"><div className="hidden flex-col justify-between bg-navy-900 p-12 text-white lg:flex"><div className="flex items-center gap-2 text-2xl font-extrabold"><Workflow className="text-sky-300"/>DriveFlow</div><div><h1 className="text-4xl font-extrabold leading-tight">Simplifying Campus Placements, One Drive at a Time.</h1><p className="mt-3 text-sky-100/70">Drives, eligibility, applications and interviews in one place.</p></div><p className="text-sm text-sky-100/40">Your account is securely verified by DriveFlow.</p></div>
  <div className="flex items-center justify-center p-6"><form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4"><h2 className="text-2xl font-bold text-navy-900">{registering?'Create your account':'Welcome back'}</h2>
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{[['student','Student'],['officer','Placement officer']].map(([value,label])=><button type="button" key={value} onClick={()=>setRole(value)} className={`rounded-lg py-2 text-sm font-semibold ${role===value?'bg-white text-navy-900 shadow-sm':'text-slate-500'}`}>{label}</button>)}</div>
    {registering&&<Field label="Full name" error={errors.name}><input className="inp" autoComplete="name" value={form.name} onChange={change('name')}/></Field>}
    <Field label="Email" error={errors.email}><input className="inp" type="email" autoComplete="email" value={form.email} onChange={change('email')}/></Field>
    <Field label="Password" error={errors.password}><div className="relative"><input className="inp pr-10" type={show?'text':'password'} autoComplete={registering?'new-password':'current-password'} value={form.password} onChange={change('password')}/><button type="button" aria-label="Toggle password" className="absolute right-3 top-2.5 text-slate-400" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></Field>
    {registering&&role==='officer'&&<Field label="Officer registration code" error={errors.officerCode}><input className="inp" type="password" autoComplete="off" value={form.officerCode} onChange={change('officerCode')}/></Field>}
    {registering&&role==='student'&&<><Field label="USN" error={errors.usn}><input className="inp" value={form.usn} onChange={change('usn')}/></Field><div className="grid grid-cols-3 gap-3"><Field label="Dept"><select className="inp" value={form.dept} onChange={change('dept')}>{['CSE','ISE','ECE','ME'].map(department=><option key={department}>{department}</option>)}</select></Field><Field label="CGPA" error={errors.cgpa}><input className="inp" type="number" step="0.01" min="0" max="10" value={form.cgpa} onChange={change('cgpa')}/></Field><Field label="Backlogs" error={errors.backlogs}><input className="inp" type="number" min="0" step="1" value={form.backlogs} onChange={change('backlogs')}/></Field></div></>}
    {errors.form&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errors.form}</p>}
    <button className="btn-p w-full" disabled={loading||busy}>{busy?'Please wait…':registering?'Create account':'Log in'}</button>
    <p className="text-center text-sm text-slate-500">{registering?'Have an account?':'New here?'} <Link className="font-semibold text-navy-700" to={registering?'/login':'/register'}>{registering?'Log in':'Register'}</Link></p>
  </form></div></div>;
}
