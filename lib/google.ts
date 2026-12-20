import { google } from "googleapis";
const auth=()=>{const o=new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET);
  o.setCredentials({refresh_token:process.env.GOOGLE_REFRESH_TOKEN});return o;};
export const sheets=()=>google.sheets({version:"v4",auth:auth()});
export const gmail=()=>google.gmail({version:"v1",auth:auth()});
export const calendar=()=>google.calendar({version:"v3",auth:auth()});
export async function retry<T>(fn:()=>Promise<T>,n=3):Promise<T>{
  for(let i=0;;i++){try{return await fn();}catch(e:any){
    if(i>=n-1)throw e;await new Promise(r=>setTimeout(r,1000*2**i*(e?.code===429?3:1)));}}}
    export async function rows(tab:string){
      if(!process.env.SHEET_ID) throw new Error("SHEET_ID is missing in .env.local");
      const r=await retry(()=>sheets().spreadsheets.values.get({spreadsheetId:process.env.SHEET_ID!,range:tab}));
      const [h,...d]=(r.data.values??[]) as string[][];
      return d.map((v,i)=>({_row:i+2,...Object.fromEntries((h??[]).map((k,j)=>[k,v[j]??""]))})) as Record<string,any>[];
    }
export const append=(tab:string,v:string[])=>retry(()=>sheets().spreadsheets.values.append({
  spreadsheetId:process.env.SHEET_ID!,range:tab,valueInputOption:"RAW",requestBody:{values:[v]}}));
export const setCell=(tab:string,a1:string,v:string)=>retry(()=>sheets().spreadsheets.values.update({
  spreadsheetId:process.env.SHEET_ID!,range:`${tab}!${a1}`,valueInputOption:"RAW",requestBody:{values:[[v]]}}));
export async function log(type:string,detail:string){await append("Activity",[new Date().toISOString(),type,detail]).catch(()=>{});}
export async function sendMail(to:string,subject:string,body:string,threadId?:string,msgId?:string,footer=true){
  const raw=[`To: ${to}`,`Subject: ${subject}`,"Content-Type: text/plain; charset=utf-8",
    ...(msgId?[`In-Reply-To: ${msgId}`,`References: ${msgId}`]:[]),"",
    body+(footer?"\n\nNot relevant? Reply \"unsubscribe\" and I won't email again.":"")].join("\r\n");
  const r=await retry(()=>gmail().users.messages.send({userId:"me",requestBody:{raw:Buffer.from(raw).toString("base64url"),threadId}}));
  return r.data;
}
export async function createMeet(email:string){
  const start=new Date(Date.now()+2*864e5);const end=new Date(+start+18e5);
  const r=await calendar().events.insert({calendarId:"primary",conferenceDataVersion:1,sendUpdates:"all",requestBody:{
    summary:"Intro call",start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()},attendees:[{email}],
    conferenceData:{createRequest:{requestId:crypto.randomUUID(),conferenceSolutionKey:{type:"hangoutsMeet"}}}}});
  return r.data.hangoutLink!;
}
