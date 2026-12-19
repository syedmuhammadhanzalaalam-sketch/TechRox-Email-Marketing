import { append,retry } from "@/lib/google";
export async function POST(req:Request){
  if(req.headers.get("x-webhook-secret")!==process.env.GLP_WEBHOOK_SECRET)return new Response("no",{status:401});
  const p=await req.json();const id=p.id??crypto.randomUUID();
  try{
    await retry(async()=>{const a=await fetch(process.env.KPI_PORTAL_URL!,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(p)});if(!a.ok)throw new Error("KPI "+a.status);},4);
    await retry(async()=>{const b=await fetch("https://services.leadconnectorhq.com/contacts/upsert",{method:"POST",
      headers:{Authorization:`Bearer ${process.env.GHL_API_KEY}`,Version:"2021-07-28","Content-Type":"application/json"},
      body:JSON.stringify({locationId:process.env.GHL_LOCATION_ID,name:p.name,email:p.email,phone:p.phone,tags:["glp",p.type??"clinic"]})});if(!b.ok)throw new Error("GHL "+b.status);},4);
    await append("SyncLog",[new Date().toISOString(),id,"ok",""]);return Response.json({ok:true});
  }catch(e:any){
    await append("SyncLog",[new Date().toISOString(),id,"failed",String(e.message)]).catch(()=>{});
    if(process.env.ALERT_WEBHOOK_URL)await fetch(process.env.ALERT_WEBHOOK_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:`GLP sync failed (${id}): ${e.message}`})}).catch(()=>{});
    return Response.json({ok:false},{status:502}); // source system retries on 5xx
  }
}
