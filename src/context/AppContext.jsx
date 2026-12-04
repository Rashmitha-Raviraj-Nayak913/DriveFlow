import {createContext,useContext,useEffect,useState} from 'react';
import {api} from '../services/api';

const Ctx=createContext();
export const useApp=()=>useContext(Ctx);
export const eligibility=(student,drive)=>{
  if(drive.eligibility)return drive.eligibility.reasons;
  const reasons=[];
  if(student.cgpa<drive.minCgpa)reasons.push(`CGPA ${student.cgpa} is below the minimum ${drive.minCgpa}`);
  if(student.backlogs>drive.maxBacklogs)reasons.push(`${student.backlogs} backlog(s) exceed the limit of ${drive.maxBacklogs}`);
  if(!drive.departments.includes(student.dept))reasons.push(`${student.dept} is not an eligible department`);
  return reasons;
};
export const fmt=date=>new Date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});

export function AppProvider({children}){
  const [user,setCurrentUser]=useState(()=>api.getSession()?.user||null);
  const [db,setDb]=useState(null);
  const [loading,setLoading]=useState(true);
  const [toasts,setToasts]=useState([]);
  const [error,setError]=useState('');

  const toast=(msg,type='ok')=>{
    const id=Math.random();
    setToasts(items=>[...items,{id,msg,type}]);
    setTimeout(()=>setToasts(items=>items.filter(item=>item.id!==id)),3500);
  };
  const acceptSnapshot=snapshot=>{
    if(snapshot){setCurrentUser(snapshot.user);setDb(snapshot.db)}
    else{setCurrentUser(null);setDb(null)}
  };
  const load=async()=>{
    setError('');
    setLoading(true);
    try{acceptSnapshot(await api.load())}
    catch(loadError){
      if(!api.getToken()){setCurrentUser(null);setDb(null)}
      setError(loadError instanceof Error?loadError.message:'Unable to load placement data.');
    }finally{setLoading(false)}
  };
  useEffect(()=>{load()},[]);

  const setUser=value=>{
    if(value===null){api.logout();setCurrentUser(null);setDb(null);setError('');return}
    setCurrentUser(value);
  };
  const run=async(action,successMessage)=>{
    try{
      const result=await action();
      acceptSnapshot(await api.load());
      if(successMessage)toast(successMessage);
      return result;
    }catch(actionError){
      if(!api.getToken()){setCurrentUser(null);setDb(null)}
      toast(actionError instanceof Error?actionError.message:'The request could not be completed.','error');
      throw actionError;
    }
  };
  const runPreview=async action=>{
    try{return await action()}
    catch(previewError){
      toast(previewError instanceof Error?previewError.message:'The preview could not be loaded.','error');
      throw previewError;
    }
  };
  const drive=id=>db?.drives.find(item=>item.id===id);
  const student=id=>db?.students.find(item=>item.id===id);
  const act={
    async login(credentials){
      const result=await run(()=>api.login(credentials));
      toast('Signed in successfully.');
      return result.user;
    },
    async register(account){
      const result=await run(()=>api.register(account));
      toast('Account created successfully.');
      return result.user;
    },
    async apply(driveId){
      const selectedDrive=drive(driveId);
      if(db?.applications.some(application=>application.studentId===user?.studentId&&application.driveId===driveId)){
        throw new Error('You have already applied to this placement drive.');
      }
      if(!selectedDrive)throw new Error('This placement drive is no longer available.');
      return run(()=>api.apply(driveId),`Application submitted to ${selectedDrive.company}.`);
    },
    async saveProfile(profile){return run(()=>api.saveProfile(profile),'Profile updated.');},
    async setResult(application,status){return run(()=>api.setResult(application.id,status),`Marked ${status}.`);},
    async saveDrive(driveData){return run(()=>api.saveDrive(driveData),driveData._new?'Drive created.':'Drive saved.');},
    async previewDriveImpact(driveData){return runPreview(()=>api.previewDriveImpact(driveData));},
    async deleteDrive(id){return run(()=>api.deleteDrive(id),'Drive and its associated applications and interviews deleted.');},
    async previewInterview(interview){return runPreview(()=>api.previewInterview(interview));},
    async saveInterview(interview){return run(()=>api.saveInterview(interview),interview._new?'Interview scheduled.':'Interview rescheduled.');},
    async markRead(ids){return run(()=>api.markRead(ids));}
  };
  return <Ctx.Provider value={{user,setUser,db,loading,error,load,toasts,toast,act,drive,student}}>{children}</Ctx.Provider>;
}
