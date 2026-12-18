export type Series = (number | null)[];
function periodSize(period: number) { return Math.max(1,Math.floor(period)); }
export function sma(values: readonly number[], period: number): Series {
  const n = periodSize(period), out: Series = []; let sum = 0;
  values.forEach((v,i) => {sum += v; if (i >= n) sum -= values[i-n]; out.push(i < n-1 ? null : sum/n);});
  return out;
}
export function ema(values: readonly number[], period: number): Series {
  const n = periodSize(period), out: Series = Array(values.length).fill(null), k = 2/(n+1);
  if (values.length < n) return out;
  let previous = values.slice(0,n).reduce((a,b)=>a+b,0)/n; out[n-1] = previous;
  for (let i=n;i<values.length;i++) { previous = values[i]*k+previous*(1-k); out[i] = previous; }
  return out;
}
export function rsi(values: readonly number[], period: number): Series {
  const n = periodSize(period), out: Series = Array(values.length).fill(null);
  if (values.length <= n) return out;
  let gain=0, loss=0;
  for (let i=1;i<=n;i++) {const d=values[i]-values[i-1]; gain+=Math.max(0,d); loss+=Math.max(0,-d);}
  gain/=n; loss/=n;
  const score = () => loss === 0 ? (gain === 0 ? 50 : 100) : 100-100/(1+gain/loss);
  out[n]=score();
  for (let i=n+1;i<values.length;i++) {const d=values[i]-values[i-1]; gain=(gain*(n-1)+Math.max(0,d))/n; loss=(loss*(n-1)+Math.max(0,-d))/n; out[i]=score();}
  return out;
}
export function bollinger(values: readonly number[], period: number, multiplier: number) {
  const middle = sma(values,period), n=periodSize(period);
  const upper: Series = [], lower: Series = [];
  let mean=0, m2=0, count=0;
  for (let i=0;i<values.length;i++) {
    if(count===n) {
      const old=values[i-n], next=(count*mean-old)/(count-1 || 1);
      m2=count===1?0:m2-(old-mean)*(old-next);mean=count===1?0:next;count--;
    }
    count++;const delta=values[i]-mean;mean+=delta/count;m2+=delta*(values[i]-mean);
    const m=middle[i]; if (m === null) {upper.push(null); lower.push(null); continue;}
    const d=Math.sqrt(Math.max(0,m2/n))*multiplier; upper.push(m+d); lower.push(m-d);
  }
  return {middle,upper,lower};
}
export function macd(values: readonly number[], fast: number, slow: number, signalPeriod: number) {
  const a=ema(values,fast), b=ema(values,slow);
  const line: Series = a.map((v,i) => v === null || b[i] === null ? null : v-b[i]!);
  const start=line.findIndex(v=>v!==null);
  const signal: Series = Array(values.length).fill(null);
  if (start >= 0) ema(line.slice(start) as number[],signalPeriod).forEach((v,i)=>{signal[start+i]=v;});
  const histogram: Series = line.map((v,i)=>v === null || signal[i] === null ? null : v-signal[i]!);
  return {line,signal,histogram};
}
