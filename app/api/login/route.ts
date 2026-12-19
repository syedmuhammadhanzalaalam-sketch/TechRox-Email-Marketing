import { NextResponse } from "next/server";
export async function POST(r:Request){const f=await r.formData();
  if(f.get("password")!==process.env.ADMIN_PASSWORD)return NextResponse.redirect(new URL("/login?e=1",r.url),303);
  const res=NextResponse.redirect(new URL("/",r.url),303);
  res.cookies.set("auth",process.env.ADMIN_PASSWORD!,{httpOnly:true,secure:true,sameSite:"lax",maxAge:604800});return res;}
