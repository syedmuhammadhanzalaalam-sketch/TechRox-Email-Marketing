import { NextResponse } from "next/server";

export async function POST(r: Request) {
  const res = NextResponse.redirect(new URL("/login", r.url), 303);
  res.cookies.set("auth", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 0, path: "/" });
  return res;
}