import { NextResponse } from "next/server";

export async function POST(r: Request) {
  const f = await r.formData();
  const okUser = String(f.get("username") ?? "").trim().toLowerCase() === (process.env.ADMIN_USERNAME ?? "admin").toLowerCase();
  if (!okUser || f.get("password") !== process.env.ADMIN_PASSWORD)
    return NextResponse.redirect(new URL("/login?e=1", r.url), 303);
  const res = NextResponse.redirect(new URL("/", r.url), 303);
  res.cookies.set("auth", process.env.ADMIN_PASSWORD!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
  });
  return res;
}