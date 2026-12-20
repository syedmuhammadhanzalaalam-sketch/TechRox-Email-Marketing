import { rows,setCell,sendMail,createMeet,log,gmail } from "@/lib/google";
import { dailyLimit } from "@/lib/ramp";
import { hunterVerify,classifyReply,fill } from "@/lib/services";
export const maxDuration=300;
const D=864e5, sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const COL:Record<string,string>={stage:"E",verification:"F",verifiedAt:"G",lastSentAt:"I",hotSentAt:"K"};

export async function GET(req:Request){
  if(req.headers.get("authorization")!==`Bearer ${process.env.CRON_SECRET}`)return new Response("no",{status:401});
  const st:Record<string,string>=Object.fromEntries((await rows("Settings")).map(r=>[r.key,r.value]));
  const S={start:+(st.start??5),step:+(st.step??5),cap:+(st.cap??75),waitHot:+(st.waitHot??3),
    gmailMax:+(st.gmailMax??40),sendRisky:String(st.sendRisky).toLowerCase()==="true",
    paused:String(st.paused).toLowerCase()==="true",rampStart:st.rampStart??new Date().toISOString()};
  if(S.paused)return Response.json({paused:true});

  const [leads,tpls]=[await rows("Leads"),await rows("Templates")];
  const T=(k:string)=>tpls.find(t=>t.type===k)!;
  const set=(l:any,c:string,v:string)=>setCell("Leads",`${COL[c]}${l._row}`,v);
  const vars=(l:any)=>({name:l.name,business:l.business,meeting_link:""});
  const reSubject=(l:any)=>"Re: "+fill(T("cold").subject,vars(l));
  const handled=new Set<number>();
  let gmailBudget=S.gmailMax;

  // 1) Replies
  for(const l of leads.filter(l=>["Cold Sent","Hot Sent"].includes(l.stage)&&l.threadId)){
    const th=await gmail().users.threads.get({userId:"me",id:l.threadId});
    const msgs=th.data.messages??[];const last=msgs[msgs.length-1];
    if(msgs.length<2||last.labelIds?.includes("SENT"))continue;
    const kind=await classifyReply(last.snippet??"");
    handled.add(l._row);
    if(kind==="interested"){
      const link=await createMeet(l.email);
      await sendMail(l.email,reSubject(l),fill(T("meeting").body,{...vars(l),meeting_link:link}),l.threadId);
      await set(l,"stage","Meeting Booked");
      await sendMail(process.env.OWNER_EMAIL||"techrox01@gmail.com","Meeting booked: "+l.business,
        `${l.name} (${l.email}) is interested.\n\nJoin the Google Meet: ${link}\n\nA calendar invite is also in your Google Calendar.`,undefined,undefined,false);
    }
    else if(kind==="not_interested")await set(l,"stage","Closed");
    else if(kind==="out_of_office")await set(l,"lastSentAt",new Date().toISOString());
    else await log("question",`Needs manual reply: ${l.email}`);
    await log("reply",`${l.email}: ${kind}`);
  }

  // 2) Hot follow-up (no Apollo credits)
  for(const l of leads.filter(x=>x.stage==="Cold Sent"&&!handled.has(x._row)&&x.lastSentAt&&Date.now()-+new Date(x.lastSentAt)>S.waitHot*D)){
    if(gmailBudget--<=0)break;
    await sendMail(l.email,reSubject(l),fill(T("hot").body,vars(l)),l.threadId);
    const now=new Date().toISOString();
    await set(l,"stage","Hot Sent");await set(l,"lastSentAt",now);await set(l,"hotSentAt",now);
    await log("hot",l.email);await sleep(20e3+Math.random()*40e3);
  }
  for(const l of leads.filter(x=>x.stage==="Hot Sent"&&!handled.has(x._row)&&x.lastSentAt&&Date.now()-+new Date(x.lastSentAt)>S.waitHot*D))
    await set(l,"stage","No Response");

  // 3) New cold emails: ramp + monthly cap
  const month=new Date().toISOString().slice(0,7);
  const usedMonth=leads.filter(l=>l.coldSentAt?.startsWith(month)).length;
  const rampDay=Math.floor((Date.now()-+new Date(S.rampStart))/D)+1;
  const usedToday=leads.filter(l=>l.coldSentAt?.startsWith(new Date().toISOString().slice(0,10))).length;
  let quota=Math.min(dailyLimit(S,rampDay,usedMonth)-usedToday,gmailBudget);
  for(const l of leads.filter(x=>x.stage==="New")){
    if(quota<=0)break;
    const fresh=l.verifiedAt&&Date.now()-+new Date(l.verifiedAt)<30*D;
    const v=fresh?l.verification:await hunterVerify(l.email);
    if(!fresh){await set(l,"verification",v);await set(l,"verifiedAt",new Date().toISOString());}
    if(v==="Invalid"){await set(l,"stage","Invalid");continue;}
    if(v==="Risky"&&!S.sendRisky)continue;
    const m=await sendMail(l.email,fill(T("cold").subject,vars(l)),fill(T("cold").body,vars(l)));
    const now=new Date().toISOString();
    await setCell("Leads",`H${l._row}`,m.threadId!);await set(l,"stage","Cold Sent");
    await set(l,"lastSentAt",now);await setCell("Leads",`J${l._row}`,now);
    quota--;await log("cold",l.email);await sleep(20e3+Math.random()*40e3);
  }
  return Response.json({ok:true,rampDay,usedMonth});
}