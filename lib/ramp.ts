// Day N sends start + step*(N-1), never more than credits left this month.
export function dailyLimit(s:{start:number;step:number;cap:number},rampDay:number,usedThisMonth:number){
  return Math.max(0,Math.min(s.start+s.step*(rampDay-1),s.cap-usedThisMonth));
}
