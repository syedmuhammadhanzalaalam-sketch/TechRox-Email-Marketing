"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Lead = { business: string; email: string; stage: string; verification: string; coldSentAt: string; hotSentAt: string };
type Act = { time: string; type: string; detail: string };
type Day = { d: string; n: number };

const C: Record<string, string> = { "New": "#64748B", "Cold Sent": "#2563EB", "Hot Sent": "#E5322D", "Interested": "#8B5CF6", "Meeting Booked": "#16A34A", "Closed": "#475569", "No Response": "#94A3B8", "Invalid": "#B91C1C" };
const V: Record<string, string> = { Valid: "#16A34A", Invalid: "#E5322D", Risky: "#D4A006" };
const EV: Record<string, string> = { cold: "#2563EB", hot: "#E5322D", reply: "#8B5CF6", question: "#D4A006" };
const TABS: [string, string][] = [
  ["Overview", "M3 12l9-9 9 9M5 10v10h14V10"],
  ["Leads", "M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0"],
  ["Pipeline", "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z"],
  ["Activity", "M3 12h4l3-8 4 16 3-8h4"],
];

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1200);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

function Bar({ pct, color }: { pct: number; color?: string }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(pct), 150); return () => clearTimeout(t); }, [pct]);
  return <div className="bar"><i style={{ width: `${w}%`, background: color, ["--w" as any]: `${pct}%` }} /></div>;
}

function Card({ children, i = 0 }: { children: React.ReactNode; i?: number }) {
  return (
    <div className="glass spot" style={{ ["--i" as any]: i }}
      onMouseMove={e => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", e.clientX - r.left + "px");
        e.currentTarget.style.setProperty("--my", e.clientY - r.top + "px");
      }}>{children}</div>
  );
}

function Donut({ data }: { data: [string, number][] }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 200); return () => clearTimeout(t); }, []);
  const total = data.reduce((a, [, n]) => a + n, 0);
  const R = 62, L = 2 * Math.PI * R; let off = 0;
  return (
    <div className="donut">
      <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
        <svg viewBox="0 0 160 160">
          <circle cx="80" cy="80" r={R} stroke="var(--line)" />
          {total > 0 && data.filter(([, n]) => n > 0).map(([s, n]) => {
            const len = (n / total) * L; const o = off; off += len;
            return <circle key={s} cx="80" cy="80" r={R} stroke={C[s]} strokeDashoffset={-o}
              strokeDasharray={`${on ? Math.max(len - 2, 0) : 0} ${L}`} />;
          })}
        </svg>
        <div className="ctr" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 700 }}><Count to={total} /></div>
          <div className="sub" style={{ margin: 0, fontSize: 13 }}>leads</div>
        </div>
      </div>
      <div className="legend">
        {data.filter(([, n]) => n > 0).map(([s, n]) => <span key={s}><i style={{ background: C[s] }} />{s} <b>{n}</b></span>)}
        {total === 0 && <span className="sub">Add leads to see the split.</span>}
      </div>
    </div>
  );
}

export default function Dashboard(p: { leads: Lead[]; used: number; cap: number; sentToday: number; limit: number; days: Day[]; activity: Act[] }) {
  const [tab, setTab] = useState(0);
  const router = useRouter();
  const [pending, startRefresh] = useTransition();
  const [q, setQ] = useState(""); const [st, setSt] = useState(""); const [vf, setVf] = useState("");
  const [theme, setTheme] = useState("light"); const [on, setOn] = useState(false);
  useEffect(() => { setTheme(document.documentElement.dataset.theme || "light"); setTimeout(() => setOn(true), 200); }, []);
  const flip = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t); document.documentElement.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch {}
  };

  const stages = Object.keys(C);
  const count = (s: string) => p.leads.filter(l => l.stage === s).length;
  const replies = p.leads.filter(l => ["Interested", "Meeting Booked"].includes(l.stage)).length;
  const reached = (s: string) =>
    s === "Cold Sent" ? p.leads.filter(l => l.coldSentAt).length
    : s === "Hot Sent" ? p.leads.filter(l => l.hotSentAt).length
    : p.leads.filter(l => l.stage === s).length;
  const top = Math.max(1, reached("Cold Sent"));
  const maxDay = Math.max(1, ...p.days.map(d => d.n));
  const rows = useMemo(() => p.leads.filter(l =>
    (!st || l.stage === st) && (!vf || l.verification === vf) &&
    `${l.business} ${l.email}`.toLowerCase().includes(q.toLowerCase())), [p.leads, q, st, vf]);
  const titles = [["Overview", "How your outreach is doing today."], ["Leads", "Search and filter every lead."], ["Pipeline", "Each lead in its current stage."], ["Activity", "The latest emails, replies and changes."]];

  return (
    <div className="app">
    <aside className="side">
      <div className="brand">
  <img className="logo" src="/techrox-logo.png" alt="TechRox logo" />
  <span>TechRox<small>Email Marketing</small></span>
</div>
        <nav className="nav" style={{ ["--i" as any]: tab }}>
          <div className="ind" />
          {TABS.map(([name, d], i) => (
            <button key={name} className={`tab ${tab === i ? "on" : ""}`} onClick={() => setTab(i)}>
              <svg viewBox="0 0 24 24"><path d={d} /></svg>{name}
            </button>
          ))}
        </nav>
        <div className="foot">
          <div className="live"><i />Sending engine running</div>
          <button className="btn" onClick={flip}>{theme === "dark" ? "Light mode" : "Dark mode"}</button>
<form method="post" action="/api/logout">
  <button className="btn out" type="submit">Log out</button>
</form>
        </div>
      </aside>

      <main className="main">
      <header className="pagehead">
          <div><h1>{titles[tab][0]}</h1><p className="sub">{titles[tab][1]}</p></div>
          <button className={`btn refresh ${pending ? "spinning" : ""}`} disabled={pending} onClick={() => startRefresh(() => router.refresh())}>
            <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" /></svg>
            {pending ? "Refreshing" : "Refresh"}
          </button>
        </header>

        <div className="pane" key={tab}>
          {tab === 0 && (<>
            <section className="kpis">
              <Card i={0}><div className="lbl">Sent today</div><div className="big"><Count to={p.sentToday} /> <small>of {p.limit}</small></div><Bar pct={Math.min(100, 100 * p.sentToday / Math.max(p.limit, 1))} /></Card>
              <Card i={1}><div className="lbl">Apollo credits left</div><div className="big"><Count to={p.cap - p.used} /> <small>of {p.cap}</small></div><Bar pct={100 * p.used / p.cap} /></Card>
              <Card i={2}><div className="lbl">Replies</div><div className="big"><Count to={replies} /></div><Bar pct={100 * replies / Math.max(1, p.leads.length)} color="#8B5CF6" /></Card>
              <Card i={3}><div className="lbl">Meetings booked</div><div className="big"><Count to={count("Meeting Booked")} /></div><Bar pct={100 * count("Meeting Booked") / Math.max(1, p.leads.length)} color="#16A34A" /></Card>
            </section>
            <section className="two">
              <Card i={4}><h3 style={{ marginBottom: 16 }}>Leads by stage</h3><Donut data={stages.map(s => [s, count(s)] as [string, number])} /></Card>
              <Card i={5}><h3>Cold emails, last 7 days</h3>
                <div className="bars">{p.days.map((d, k) => (
                  <div className="col" key={d.d}>{d.n}<b style={{ height: `${Math.max(4, 100 * d.n / maxDay - 14)}%`, transform: `scaleY(${on ? 1 : 0})`, ["--k" as any]: k }} />{d.d}</div>
                ))}</div>
              </Card>
            </section>
            <Card i={6}><h3 style={{ marginBottom: 16 }}>Funnel</h3>
              <div className="funnel">{["Cold Sent", "Hot Sent", "Meeting Booked"].map(s => (
                <div className="fr" key={s}><span>{s.replace(" Sent", "")}</span><Bar pct={100 * reached(s) / top} color={C[s]} /><b>{reached(s)}</b></div>
              ))}</div>
            </Card>
          </>)}

          {tab === 1 && (
            <Card>
              <div className="tools">
                <input placeholder="Search business or email" value={q} onChange={e => setQ(e.target.value)} />
                <select value={st} onChange={e => setSt(e.target.value)}><option value="">All stages</option>{stages.map(s => <option key={s}>{s}</option>)}</select>
                <select value={vf} onChange={e => setVf(e.target.value)}><option value="">All verification</option>{Object.keys(V).map(s => <option key={s}>{s}</option>)}</select>
              </div>
              <div className="scroll"><table>
                <thead><tr><th>Business</th><th>Email</th><th>Stage</th><th>Verification</th></tr></thead>
                <tbody key={`${q}${st}${vf}`}>{rows.slice(0, 200).map((l, i) => (
                  <tr key={l.email + i} style={{ ["--i" as any]: Math.min(i, 20) }}>
                    <td>{l.business || "-"}</td><td>{l.email || "-"}</td>
                    <td><span className="badge" style={{ background: C[l.stage] ?? "#64748B" }}>{l.stage || "New"}</span></td>
                    <td><span className="badge" style={{ background: V[l.verification] ?? "#64748B" }}>{l.verification || "Unverified"}</span></td>
                  </tr>))}
                </tbody></table>
                {!rows.length && <div className="empty">No leads match. Clear a filter or add leads to the Leads sheet.</div>}
              </div>
            </Card>
          )}

          {tab === 2 && (
            <div className="board">{stages.map((s, i) => {
              const items = p.leads.filter(l => (l.stage || "New") === s);
              return (
                <div className="kcol" key={s} style={{ ["--c" as any]: C[s], ["--i" as any]: i }}>
                  <h3>{s}<span className="badge" style={{ background: C[s] }}>{items.length}</span></h3>
                  {items.slice(0, 30).map((l, k) => (
                    <div className="kc" key={l.email + k} style={{ ["--k" as any]: Math.min(k, 12) }}>
                      <b>{l.business || "Unnamed"}</b><small>{l.email}</small>
                    </div>))}
                  {!items.length && <small className="sub">No leads here</small>}
                </div>);
            })}</div>
          )}

          {tab === 3 && (
            <Card>
              <div className="tl">{p.activity.map((a, k) => (
                <div className="ev" key={k} style={{ ["--c" as any]: EV[a.type] ?? "#64748B", ["--k" as any]: Math.min(k, 14) }}>
                  <i /><div><b style={{ textTransform: "capitalize" }}>{a.type}</b> {a.detail}<br /><small>{a.time ? new Date(a.time).toLocaleString() : ""}</small></div>
                </div>))}
              </div>
              {!p.activity.length && <div className="empty">No activity yet. Events appear here after the first cron run.</div>}
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}