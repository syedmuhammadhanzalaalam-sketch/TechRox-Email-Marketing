import { retry } from "./google";

export async function hunterVerify(email:string){
  const r=await retry(async()=>{const x=await fetch(`https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(email)}&api_key=${process.env.HUNTER_API_KEY}`);
    if(x.status===429)throw{code:429};if(!x.ok)throw new Error("hunter "+x.status);return x.json();});
  const s=r.data.status as string;
  return s==="valid"?"Valid":s==="invalid"||s==="disposable"?"Invalid":"Risky";
}

export async function nvidia(system:string,user:string,model=process.env.NVIDIA_WRITE_MODEL||"nvidia/nemotron-3.5-lightning-30b-a3b"){
  const r=await retry(async()=>{const x=await fetch("https://integrate.api.nvidia.com/v1/chat/completions",{method:"POST",
    headers:{Authorization:`Bearer ${process.env.NVIDIA_API_KEY}`,"Content-Type":"application/json"},
    body:JSON.stringify({model,temperature:0.3,messages:[{role:"system",content:system},{role:"user",content:user}]})});
    if(!x.ok)throw new Error(`NVIDIA ${x.status} for model ${model}`);return x.json();});
  return r.choices[0].message.content as string;
}

export const classifyReply=async(t:string)=>{
  const o=(await nvidia("Classify the email reply as exactly one word: interested, not_interested, question, out_of_office.",t,process.env.NVIDIA_CLASSIFY_MODEL||undefined))
    .replace(/<think>[\s\S]*?<\/think>/g,"").toLowerCase();
  return(["not_interested","interested","out_of_office","question"].find(k=>o.includes(k))??"question");
};

export const fill=(t:string,v:Record<string,string>)=>t.replace(/{{(\w+)}}/g,(_,k)=>v[k]??"");