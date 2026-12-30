import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { ResponsiveContainer, ComposedChart, Bar, Line, Area, AreaChart, PieChart, Pie, Cell, BarChart, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { analyse, rupees, sorted, COLORS, RULES } from "./analyse.js";
import "./app.css";

const CATS = [...Object.keys(RULES), "Transfers", "Investments", "Other"];
const PAGES = ["Overview", "Transactions", "Budget", "AI Analyst"];
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const sum = list => list.reduce((n, t) => n + t.amt, 0);
const color = c => COLORS[CATS.indexOf(c) % COLORS.length];

function stats(tx) {
  const out = tx.filter(t => t.type === "DEBIT");
  const income = sum(tx.filter(t => t.type === "CREDIT")), spend = sum(out);
  const cats = {}, months = {};
  out.forEach(t => (cats[t.cat] = (cats[t.cat] || 0) + t.amt));
  tx.forEach(t => {
    if (!t.m) return;
    const m = (months[t.m] ||= { month: t.m, in: 0, out: 0, net: 0 });
    m[t.type === "CREDIT" ? "in" : "out"] += t.amt;
    m.net = m.in - m.out;
  });
  const list = Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
  return { income, spend, net: income - spend, cats, list, out,
    avg: spend / (list.length || 1), rate: income ? (income - spend) / income * 100 : 0 };
}

const Card = ({ title, children }) => <div className="card"><h3>{title}</h3>{children}</div>;
const Chart = ({ title, children }) => <Card title={title}><ResponsiveContainer width="100%" height={260}>{children}</ResponsiveContainer></Card>;

function App() {
  const [raw, setRaw] = useState([]);
  const [error, setError] = useState("");
  const [page, setPage] = useState("Overview");
  const [range, setRange] = useState(0);
  const [rules, setRules] = useState(() => load("rules"));
  const [limits, setLimits] = useState(() => load("limits"));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [chat, setChat] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const all = raw.map(t => ({ ...t, cat: rules[t.name] || Object.keys(RULES).find(k => RULES[k].test(t.name)) || "Other" }));
  const keys = [...new Set(all.map(t => t.m).filter(Boolean))].sort();
  const now = range ? keys.slice(-range) : keys;
  const before = range ? keys.slice(-range * 2, -range) : [];
  const tx = range ? all.filter(t => now.includes(t.m)) : all;
  const s = stats(tx), prev = stats(all.filter(t => before.includes(t.m)));

  async function open(e) {
    const file = e.target.files[0];
    if (!file) return;
    try { setRaw(analyse(await file.text()).tx); setError(""); setChat([]); }
    catch (err) { setError(err.message); }
  }

  function assign(names, cat) {
    const next = { ...rules };
    names.forEach(n => (next[n] = cat));
    setRules(next); store("rules", next);
  }

  function download() {
    const cell = v => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const rows = [["Date", "Description", "Type", "Category", "Amount"], ...tx.map(t => [t.date, t.name, t.type, t.cat, t.amt])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "transactions.csv";
    a.click();
  }

  async function send(text = input) {
    if (!text.trim() || busy) return;
    const history = [...chat.filter(m => !m.error), { role: "user", text }];
    setChat([...chat, { role: "user", text }]); setInput(""); setBusy(true);
    const facts = { moneyIn: s.income, moneyOut: s.spend, categories: s.cats, months: s.list, largestPayments: s.out.map(t => t.amt).sort((a, b) => b - a).slice(0, 5) };
    const system = "You are a careful personal finance analyst for India, not a chartered accountant. Use only this data for claims about the user: " + JSON.stringify(facts) + ". Money in may include transfers and is not automatically taxable income; ask about its source when it matters. Say when tax rules may have changed. Write plain text with short headings and bullets, no markdown symbols like ** or #. Format money in INR.";
    try {
      const res = await fetch("/gemini", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: history.slice(-7).map(m => ({ role: m.role, parts: [{ text: m.text }] })) }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message);
      const reply = json.candidates[0].content.parts.map(p => p.text || "").join("");
      setChat(c => [...c, { role: "model", text: reply }]);
    } catch (err) {
      setChat(c => [...c.slice(0, -1), { role: "user", text, error: true }, { role: "model", text: "Could not get an answer. " + (err.message || "Is llm.py running?"), error: true }]);
    } finally { setBusy(false); }
  }

  const change = (a, b) => before.length && b ? `${a >= b ? "▲" : "▼"} ${Math.abs((a - b) / Math.abs(b) * 100).toFixed(0)}% vs previous` : "Selected period";
  const kpis = [["Money in", s.income, prev.income, "good"], ["Money out", s.spend, prev.spend, "bad"], ["Net cash flow", s.net, prev.net, s.net < 0 ? "bad" : "good"], ["Avg monthly spend", s.avg, prev.avg, ""]];
  const cats = sorted(s.cats).map(([name, value]) => ({ name, value }));
  const shown = tx.filter(t => (filter === "All" || t.cat === filter) && (t.name + " " + t.amt).toLowerCase().includes(search.toLowerCase()));
  const last = stats(all.filter(t => t.m === keys.at(-1)));

  return (
    <div className="app">
      <aside>
        <h2>₹ Paisa Trail</h2>
        {PAGES.map(p => <button key={p} className={p === page ? "on" : ""} onClick={() => setPage(p)}>{p}</button>)}
      </aside>
      <main>
        <header>
          <h1>{page}</h1>
          <select value={range} onChange={e => setRange(+e.target.value)}>
            {[[0, "All time"], [1, "Latest month"], [3, "3 months"], [6, "6 months"], [12, "1 year"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="btn">Upload CSV<input type="file" accept=".csv" hidden onChange={open} /></label>
        </header>
        {error && <p className="bad">{error}</p>}

        {!raw.length ? <div className="hero"><h2>SMART (₹) MONEY</h2><p>Upload your statement to begin.</p></div> : <>
          {page === "Overview" && <>
            <div className="grid four">
              {kpis.map(([k, v, p, tone]) => <div className="card" key={k}><small>{k}</small><b className={tone}>{rupees(v)}</b><small>{change(v, p)}</small></div>)}
            </div>
            <p>Savings rate: <strong>{s.rate.toFixed(1)}%</strong> (money in minus money out; transfers included). Other is {s.spend ? ((s.cats.Other || 0) / s.spend * 100).toFixed(0) : 0}% of spending.</p>
            <div className="grid">
              <Chart title="Cash flow by month">
                <ComposedChart data={s.list}><XAxis dataKey="month" /><YAxis /><Tooltip formatter={rupees} /><Legend />
                  <Bar dataKey="in" name="Money in" fill="#0f9d6e" /><Bar dataKey="out" name="Money out" fill="#d9534f" /><Line dataKey="net" name="Net" stroke="#14213d" strokeWidth={3} />
                </ComposedChart>
              </Chart>
              <Chart title="Expense breakdown">
                <PieChart><Pie data={cats} dataKey="value" innerRadius={55} outerRadius={95}>{cats.map(c => <Cell key={c.name} fill={color(c.name)} cursor="pointer" onClick={() => { setFilter(c.name); setPage("Transactions"); }} />)}</Pie><Tooltip formatter={rupees} /><Legend /></PieChart>
              </Chart>
              <Chart title="Category comparison">
                <BarChart data={cats} layout="vertical"><XAxis type="number" /><YAxis type="category" dataKey="name" width={90} /><Tooltip formatter={rupees} /><Bar dataKey="value" fill="#3b6ea5" /></BarChart>
              </Chart>
              <Chart title="Spending trend">
                <AreaChart data={s.list}><XAxis dataKey="month" /><YAxis /><Tooltip formatter={rupees} /><Area dataKey="out" name="Spent" stroke="#d9534f" fill="#d9534f33" /></AreaChart>
              </Chart>
            </div>
          </>}

          {page === "Transactions" && <Card title={shown.length + " transactions, " + rupees(sum(shown))}>
            <div className="tools">
              <input placeholder="Search name or amount" value={search} onChange={e => setSearch(e.target.value)} />
              <select value={filter} onChange={e => setFilter(e.target.value)}>{["All", ...CATS].map(c => <option key={c}>{c}</option>)}</select>
              <select value="" onChange={e => { if (confirm("Move all " + shown.length + " shown to " + e.target.value + "?")) assign(shown.map(t => t.name), e.target.value); }}>
                <option value="" disabled>Set all shown to...</option>{CATS.map(c => <option key={c}>{c}</option>)}
              </select>
              <button className="btn" onClick={download}>Export CSV</button>
            </div>
            <div className="scroll"><table><tbody>
              {shown.slice(0, 200).map((t, i) => <tr key={i}>
                <td>{t.date}</td><td>{t.name}</td>
                <td className={t.type === "CREDIT" ? "good" : "bad"}>{rupees(t.amt)}</td>
                <td><select value={t.cat} onChange={e => assign([t.name], e.target.value)}>{CATS.map(c => <option key={c}>{c}</option>)}</select></td>
              </tr>)}
            </tbody></table></div>
            <small>Shows up to 200 rows. A category change applies to every payment with that name.</small>
          </Card>}

          {page === "Budget" && <Card title={"Monthly budget, actuals for " + (keys.at(-1) || "latest month")}>
            {CATS.filter(c => stats(all).cats[c]).map(c => {
              const limit = limits[c] ?? Math.round(stats(all).cats[c] / (keys.length || 1));
              const used = last.cats[c] || 0;
              return <div key={c} className="budget">
                <span>{c}: {rupees(used)} of</span>
                <input type="number" min="0" value={limit} onChange={e => { const n = { ...limits, [c]: +e.target.value }; setLimits(n); store("limits", n); }} />
                <progress className={used > limit ? "over" : used > limit * 0.8 ? "near" : ""} max={limit || 1} value={used} />
                <small>{used > limit ? "Over by " + rupees(used - limit) : rupees(limit - used) + " left"}</small>
              </div>;
            })}
          </Card>}

          {page === "AI Analyst" && <Card title="Ask about your money">
            <div className="tools">{["Where am I spending the most?", "How can I save more each month?", "Flag unusual expenses", "What should I ask a CA about tax?"].map(q => <button key={q} className="chip" onClick={() => send(q)}>{q}</button>)}</div>
            {chat.map((m, i) => <div key={i} className={"msg " + m.role}>{m.text}{m.role === "model" && !m.error && <button className="chip" onClick={() => navigator.clipboard.writeText(m.text)}>Copy</button>}</div>)}
            {busy && <p>Analysing...</p>}
            <textarea rows="4" placeholder="Type or paste your question" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <div className="tools"><button className="btn" onClick={() => send()}>Send ➤</button><button className="chip" onClick={() => setChat([])}>Clear</button></div>
            <small>Your question, totals and largest amounts go to Google. Payee names are not added.</small>
          </Card>}
        </>}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
