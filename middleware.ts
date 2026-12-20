import { NextResponse,type NextRequest } from "next/server";
export function middleware(r:NextRequest){
  const p=r.nextUrl.pathname;
  if(p.startsWith("/login")||p.startsWith("/api/login")||p.startsWith("/api/webhooks")||p.startsWith("/api/cron"))return;
  if(r.cookies.get("auth")?.value!==process.env.ADMIN_PASSWORD)return NextResponse.redirect(new URL("/login",r.url));
}
export const config={matcher:["/((?!_next|.*\\..*).*)"]};
