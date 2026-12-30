const RULES={Food:/swiggy|zomato|restaurant|cafe|hotel|chai/i,Groceries:/bigbasket|blinkit|zepto|dmart|grocery|kirana/i,Travel:/\buber\b|\bola\b|rapido|irctc|metro|petrol|fuel/i,Shopping:/amazon|flipkart|myntra|meesho/i,Bills:/electricity|airtel|jio|recharge|broadband|rent/i,Fun:/netflix|spotify|bookmyshow|steam/i};
export const COLORS=["#d9822b","#1f6f9f","#5b8c5a","#b4486b","#7a62b3","#e3b23c","#888"];
export const rupees=n=>"₹"+Math.round(n).toLocaleString("en-IN");
export const sorted=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
const split=(l,sep)=>l.split(new RegExp(sep+'(?=(?:[^"]*"[^"]*")*[^"]*$)')).map(c=>c.replace(/"/g,"").trim());

function month(s){
  let m=s.match(/^(\d{4})-(\d\d)/);
  if(m)return m[1]+"-"+m[2];
  m=s.match(/^\d{1,2}[\/-](\d{1,2})[\/-](\d{4})/);
  if(m)return m[2]+"-"+m[1].padStart(2,"0");
  const x=new Date(s);
  return isNaN(x)?null:x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0");
}

export function analyse(text){
  const lines=text.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
  let start=-1,sep,d,a,t,dt;
  for(let i=0;i<lines.length&&start<0;i++)for(const s of [",","\t",";"]){
    const c=split(lines[i],s).map(x=>x.toLowerCase());
    d=c.findIndex(x=>x==="transaction details"||x==="description");
    a=c.indexOf("amount");
    t=c.findIndex(x=>x==="transaction type"||x==="type");
    dt=c.indexOf("date");
    if(d>=0&&a>=0&&t>=0){start=i;sep=s;break;}
  }
  if(start<0)throw new Error("Need Transaction Details, Transaction Type and Amount headings.");
  const r={credit:0,debit:0,cats:{},payees:{},months:{},tx:[]};
  for(const line of lines.slice(start+1)){
    const c=split(line,sep);
    const amt=Math.abs(Number((c[a]||"").replace(/[₹,\s]|INR/gi,"")));
    if(!amt)continue;
    if(/credit|debit/i.test(c[t]))r.tx.push({date:c[dt]||"",m:month(c[dt]||""),name:c[d]||"Unknown",type:/credit/i.test(c[t])?"CREDIT":"DEBIT",amt});
    if(/credit/i.test(c[t])){r.credit+=amt;continue;}
    if(!/debit/i.test(c[t]))continue;
    r.debit+=amt;
    const name=c[d]||"Unknown";
    const cat=Object.keys(RULES).find(k=>RULES[k].test(name))||"Other";
    r.cats[cat]=(r.cats[cat]||0)+amt;
    r.payees[name]=(r.payees[name]||0)+amt;
    const m=month(c[dt]||"");
    if(m)r.months[m]=(r.months[m]||0)+amt;
  }
  if(!r.credit&&!r.debit)throw new Error("No DEBIT or CREDIT rows found.");
  return r;
}

export {RULES};
