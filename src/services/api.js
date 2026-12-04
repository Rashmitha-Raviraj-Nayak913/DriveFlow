const BASE=import.meta.env.VITE_API_URL||'/api';
const SESSION_KEY='driveflow-session-v1';

export function getSession(){
  const raw=localStorage.getItem(SESSION_KEY);
  if(!raw)return null;
  try{return JSON.parse(raw)}catch{
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}
export const getToken=()=>getSession()?.token||null;
export function clearSession(){localStorage.removeItem(SESSION_KEY)}
const saveSession=data=>localStorage.setItem(SESSION_KEY,JSON.stringify(data));

async function request(path,{method='GET',body}={}){
  const token=getToken();
  let response;
  try{
    response=await fetch(`${BASE}${path}`,{
      method,
      headers:{
        ...(body===undefined?{}:{'Content-Type':'application/json'}),
        ...(token?{Authorization:`Bearer ${token}`}:{})
      },
      ...(body===undefined?{}:{body:JSON.stringify(body)})
    });
  }catch(error){
    throw new Error(error instanceof Error&&error.message?`Unable to reach the DriveFlow API: ${error.message}`:'Unable to reach the DriveFlow API.');
  }
  if(response.status===204)return null;
  let payload;
  try{
    payload=await response.json();
  }catch{
    const message=response.ok
      ?'The DriveFlow API returned a non-JSON response.'
      :`The DriveFlow API returned HTTP ${response.status} without JSON. Start the backend and verify its MongoDB connection.`;
    const error=new Error(message);
    error.status=response.status;
    throw error;
  }
  if(!response.ok){
    if(response.status===401)clearSession();
    const error=new Error(payload.message||`Request failed (${response.status}).`);
    error.status=response.status;
    error.details=payload.details;
    throw error;
  }
  return payload.data;
}

const drivePayload=d=>({
  companyName:d.company,
  companyLogo:d.logo||'',
  jobTitle:d.title,
  jobDescription:d.desc||'',
  package:d.pkg||'Not specified',
  minCgpa:+d.minCgpa,
  maxBacklogs:+d.maxBacklogs,
  eligibleDepartments:d.departments,
  applicationDeadline:d.deadline,
  status:d.status
});
const interviewPayload=i=>({
  studentId:i.studentId,
  driveId:i.driveId,
  date:i.date,
  startTime:i.startTime||i.time,
  endTime:i.endTime,
  panel:i.panel,
  ...(i.confirmedConflictIds?{confirmedConflictIds:i.confirmedConflictIds}:{})
});

export const api={
  async login(credentials){
    const result=await request('/auth/login',{method:'POST',body:credentials});
    saveSession({token:result.token,user:result.user});
    return result;
  },
  async register(account){
    const result=await request('/auth/register',{method:'POST',body:account});
    saveSession({token:result.token,user:result.user});
    return result;
  },
  async load(){
    if(!getToken())return null;
    const me=await request('/auth/me');
    const user=me.user;
    const [students,drives,applications,interviews,notifications]=await Promise.all([
      user.role==='student'?request('/students/profile').then(profile=>[profile]):request('/students'),
      request('/drives'),
      request(user.role==='student'?'/applications/my':'/applications'),
      request(user.role==='student'?'/interviews/my':'/interviews'),
      request('/notifications')
    ]);
    const panels=[...new Set(['Panel A','Panel B','Panel C',...interviews.map(item=>item.panel)])];
    saveSession({token:getToken(),user});
    return {user,db:{students,drives,applications,interviews,notifications,panels}};
  },
  apply:driveId=>request('/applications',{method:'POST',body:{driveId}}),
  setResult:(id,status)=>request(`/applications/${id}/status`,{method:'PUT',body:{status}}),
  saveProfile:profile=>request(`/students/${profile.id}`,{method:'PUT',body:profile}),
  saveDrive:d=>request(d._new?'/drives':`/drives/${d.id}`,{method:d._new?'POST':'PUT',body:drivePayload(d)}),
  previewDriveImpact:d=>request(`/drives/${d.id}/impact-preview`,{method:'POST',body:drivePayload(d)}),
  deleteDrive:id=>request(`/drives/${id}`,{method:'DELETE'}),
  previewInterview:i=>request('/interviews/preview',{method:'POST',body:{...interviewPayload(i),excludeId:i.id||undefined}}),
  saveInterview:i=>request(i._new?'/interviews':`/interviews/${i.id}`,{method:i._new?'POST':'PUT',body:interviewPayload(i)}),
  async markRead(ids){
    if(!ids.length)return;
    if(ids.length>1)return request('/notifications/read-all',{method:'PUT',body:{}});
    return request(`/notifications/${ids[0]}/read`,{method:'PUT',body:{}});
  },
  logout:clearSession,
  getSession,
  getToken
};
