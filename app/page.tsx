import { rows } from "@/lib/google";
import { dailyLimit } from "@/lib/ramp";
import Dashboard from "@/components/Dashboard";
export const dynamic = "force-dynamic";

export default async function Page() {
  const leads = await rows("Leads");
  const act = await rows("Activity").catch(() => []);
  const month = new Date().toISOString().slice(0, 7);
  const today = new Date().toISOString().slice(0, 10);
  const cap = 75;
  const used = leads.filter(l => l.coldSentAt?.startsWith(month)).length;
  const sentToday = leads.filter(l => l.coldSentAt?.startsWith(today)).length;
  const limit = dailyLimit({ start: 5, step: 5, cap }, 1, used);
  const days = [6, 5, 4, 3, 2, 1, 0].map(i => {
    const dt = new Date(Date.now() - i * 864e5);
    const key = dt.toISOString().slice(0, 10);
    return { d: dt.toLocaleDateString("en", { weekday: "short" }), n: leads.filter(l => l.coldSentAt?.startsWith(key)).length };
  });
  const activity = act.slice(-40).reverse().map(a => ({ time: a.time ?? "", type: a.type ?? "", detail: a.detail ?? "" }));
  const slim = leads.map(l => ({ business: l.business, email: l.email, stage: l.stage, verification: l.verification, coldSentAt: l.coldSentAt ?? "", hotSentAt: l.hotSentAt ?? "" }));
  return <Dashboard leads={slim} used={used} cap={cap} sentToday={sentToday} limit={limit} days={days} activity={activity} />;
}