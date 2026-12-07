"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY, WINTER_WEEKS, type Check, type Presentation, type Reason, type State, type Summary, type WeekLog } from "@/lib/types";

type Tab = "overview" | "comments" | "presentations" | "reasons";
const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "comments", label: "Unsure comments" },
  { key: "presentations", label: "Presentations" },
  { key: "reasons", label: "Follow reasons" },
];
const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = (iso: string) => {
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00" : ""));
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const pct = (n: number, of: number) => Math.min(100, Math.round((n / of) * 100)) + "%";

export default function Page() {
  const [tab, setTab] = useState<Tab>("overview");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [code, setCode] = useState("");
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/summary").then((r) => r.json()).then(setSummary).catch(() => {});
  }, []);

  const open = useCallback(async (c: string, silent = false) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c }) });
      const json = await res.json();
      if (!res.ok) {
        if (!silent) setError(json.error ?? "Something went wrong.");
        try { window.localStorage.removeItem("tracker-code"); } catch {}
        return;
      }
      setState({ ...EMPTY, ...json.state });
      setCode(c);
      try { window.localStorage.setItem("tracker-code", c); } catch {}
    } catch {
      if (!silent) setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    try {
      const c = window.localStorage.getItem("tracker-code");
      if (c) open(c, true);
    } catch {}
  }, [open]);

  function update(fn: (s: State) => State) {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      if (timer.current) clearTimeout(timer.current);
      setSaved("saving");
      timer.current = setTimeout(async () => {
        try {
          const res = await fetch("/api/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, state: next }) });
          const json = await res.json();
          if (!res.ok) throw new Error();
          setSummary(json.summary);
          setSaved("saved");
        } catch {
          setSaved("error");
        }
      }, 600);
      return next;
    });
  }

  function signOut() {
    setState(null);
    setCode("");
    try { window.localStorage.removeItem("tracker-code"); } catch {}
    setTab("overview");
  }

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <div className="brand"><span className="brand-dot" /> <span>Serim Tarcan</span> <small>Leadership plan</small></div>
          <nav className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={"tab" + (tab === t.key ? " active" : "")} onClick={() => setTab(t.key)}>{t.label}</button>
            ))}
          </nav>
          <div className="who">
            {state ? (<><span className="saved">{saved === "saving" ? "Saving" : saved === "saved" ? "Saved" : saved === "error" ? "Not saved" : ""}</span><button onClick={signOut}>Lock</button></>) : null}
          </div>
        </div>
      </header>

      {tab === "overview" && <Overview s={summary} />}
      {tab !== "overview" && !state && <Gate onSubmit={open} busy={busy} error={error} />}
      {tab === "comments" && state && <Comments state={state} update={update} />}
      {tab === "presentations" && state && <Presentations state={state} update={update} />}
      {tab === "reasons" && state && <Reasons state={state} update={update} />}

      <footer className="wrap footer">
        {summary?.updatedAt ? "Last updated " + fmt(summary.updatedAt.slice(0, 10)) + ". " : ""}Written after OB 209 Leadership Labs at Stanford GSB, Autumn 2026.
      </footer>
    </>
  );
}

function Gate({ onSubmit, busy, error }: { onSubmit: (c: string) => void; busy: boolean; error: string | null }) {
  const [v, setV] = useState("");
  return (
    <div className="gate wrap">
      <h2 className="serif">The log is private</h2>
      <p>The overview is open to everyone. The entries behind it name other people, so they need my passcode.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSubmit(v.trim()); }}>
        <input type="password" placeholder="Passcode" value={v} autoComplete="current-password" onChange={(e) => setV(e.target.value)} aria-label="Passcode" />
        <button className="btn" type="submit" disabled={busy || !v.trim()}>{busy ? "Checking" : "Open"}</button>
      </form>
      {error && <div className="err">{error}</div>}
    </div>
  );
}

function Overview({ s }: { s: Summary | null }) {
  const weeks = s?.weeksConcise ?? 0;
  const inRange = s?.inRange ?? 0;
  const themes = s?.themesAtThree ?? 0;
  return (
    <main>
      <section className="wrap hero">
        <div className="eyebrow">Leadership development plan</div>
        <h1 className="serif">Why would anyone <em>follow</em> me?</h1>
        <p>Leadership Labs asked me this question in my first quarter at Stanford GSB, and I could not answer it. This page holds the plan I wrote in response and shows how far I have come. By graduation I want three answers, each one named independently by three or more people.</p>
        <div className="chips">
          <span className="chip green">Stanford GSB, Class of 2028</span>
          <span className="chip yellow">Section 2, Squad 16</span>
          <span className="chip">Started December 2026</span>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2 className="serif">Three goals</h2><span className="meta">Each one has a behavior I can count and a way to check the result</span></div>
        <div className="grid grid-3">
          <div className="card">
            <div className="label">Goal 1</div>
            <h3>Be as concise when I am unsure as when I am sure</h3>
            <ul>
              <li>Offer one comment a week on a point I am unsure about</li>
              <li>Hold it to two sentences</li>
              <li>Open with the phrase my Fellow gave me</li>
            </ul>
            <p className="measure">Weeks held to two sentences in Winter 2027</p>
            <div className="stat">{weeks}<small>of 10</small></div>
            <div className="meter"><div style={{ width: pct(weeks, 10) }} /></div>
            <p className="measure">At the end of the quarter, two classmates tell me whether my unsure comments ran longer than my sure ones. {s && s.checksDone > 0 ? s.checksNoDifference + " of " + s.checksDone + " heard no difference so far." : ""}</p>
          </div>
          <div className="card">
            <div className="label">Goal 2</div>
            <h3>Take my share of airtime beside a dominant partner</h3>
            <ul>
              <li>Agree on sections that give me at least 50 percent of the speaking time</li>
              <li>Decline the note taker role when I also present</li>
              <li>Respond in the same exchange with &ldquo;Let me add to that&rdquo;</li>
            </ul>
            <p className="measure">Joint presentations where an audience member put my share between 50 and 60 percent</p>
            <div className="stat">{inRange}<small>of 3 by Spring 2027</small></div>
            <div className="meter"><div style={{ width: pct(inRange, 3) }} /></div>
            {s && s.shares.length > 0 && (
              <div className="share-bars" aria-label="My share of airtime in each joint presentation">
                <div className="band" />
                {s.shares.map((x, i) => (
                  <div key={i} className={"b" + (x.estimate >= 50 && x.estimate <= 60 ? "" : " out")} style={{ height: Math.max(4, Math.min(100, x.estimate)) + "%" }} title={fmt(x.date)}><span>{x.estimate}%</span></div>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <div className="label">Goal 3</div>
            <h3>Lead groups with a facilitator, a goal, and a clock</h3>
            <ul>
              <li>Run for co-president of the Healthcare Club</li>
              <li>Give every meeting a named facilitator, a stated goal, and a time limit for each topic</li>
              <li>Rotate the facilitator role so that others practice it too</li>
              <li>Apply to become an Arbuckle Leadership Fellow and coach a first-year squad</li>
            </ul>
            <p className="measure">My squad learned to work this way in week 5 of Labs, and our decisions improved in every case that followed.</p>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid grid-2">
          <div className="card ink">
            <div className="label">The larger question</div>
            <h3>Reasons to follow me that three or more people have named</h3>
            <div className="stat">{themes}<small>of 3 by graduation</small></div>
            <div className="progress"><div style={{ width: pct(themes, 3) }} /></div>
            <p style={{ marginTop: 14 }}>At the end of each quarter I ask three people who worked with me for one reason they would follow me and one reason they would hesitate. {s ? "I have collected " + s.peopleAsked + (s.peopleAsked === 1 ? " answer" : " answers") + " so far." : ""}</p>
          </div>
          <div className="card yellow">
            <div className="label">Where this came from</div>
            <h3>Two moments from the quarter</h3>
            <p>A squad mate told me that I speak clearly and concisely when I am sure, and longer than I need to when I am unsure.</p>
            <p style={{ marginTop: 10 }}>At the Executive Challenge I let a more assertive partner speak for about 70 percent of our time, and I kept back a point the board needed to hear.</p>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2 className="serif">Where I practice</h2><span className="meta">The next year and a half</span></div>
        <div className="agenda">
          <div className="agenda-row"><div className="min">1<small>Winter 27</small></div><div><h3>Spontaneous Management</h3><ul><li>Speak without preparation every week</li><li>Log one unsure comment a week for ten weeks</li><li>Split my first joint presentations at 50 percent</li></ul></div></div>
          <div className="agenda-row"><div className="min">2<small>Spring 27</small></div><div><h3>Joint presentations and Arbuckle</h3><ul><li>Reach three presentations in the 50 to 60 percent range</li><li>Take Interpersonal Dynamics if I am selected as an Arbuckle Fellow</li></ul></div></div>
          <div className="agenda-row"><div className="min">3<small>Year two</small></div><div><h3>Acting with Power, coaching, and the Healthcare Club</h3><ul><li>Practice authoritative roles in front of an audience</li><li>Coach a first-year squad through Leadership Labs</li><li>Run club meetings with a facilitator, a goal, and time limits</li></ul></div></div>
        </div>
      </section>
    </main>
  );
}

type P = { state: State; update: (fn: (s: State) => State) => void };

function Comments({ state, update }: P) {
  const blank: WeekLog = { className: "", concise: false, phrase: false, notes: "" };
  const setWeek = (w: string, patch: Partial<WeekLog>) => update((s) => ({ ...s, weeks: { ...s.weeks, [w]: { ...blank, ...s.weeks[w], ...patch } } }));
  const [c, setC] = useState<Check>({ id: "", person: "", ranLonger: false, notes: "" });
  return (
    <main className="wrap section">
      <div className="section-head stacked"><h2 className="serif">Unsure comments</h2><p className="subtitle">One comment a week on a point I am unsure about, in two sentences, starting with my Fellow&rsquo;s phrase.</p></div>
      <div className="card">
        {WINTER_WEEKS.map((w, i) => {
          const v = { ...blank, ...state.weeks[w] };
          return (
            <div key={w} className="log-row week">
              <div><div className="label">Week {i + 1}</div><div className="wk">{fmt(w).replace(", 2027", "")}</div></div>
              <div style={{ display: "grid", gap: 6 }}>
                <input className="field" placeholder="Class" value={v.className} onChange={(e) => setWeek(w, { className: e.target.value })} />
                <input className="field" placeholder="What I said and how it landed" value={v.notes} onChange={(e) => setWeek(w, { notes: e.target.value })} />
              </div>
              <label><input type="checkbox" checked={v.concise} onChange={(e) => setWeek(w, { concise: e.target.checked })} /> Two sentences</label>
              <label><input type="checkbox" checked={v.phrase} onChange={(e) => setWeek(w, { phrase: e.target.checked })} /> Used the phrase</label>
            </div>
          );
        })}
      </div>
      <div className="section-head stacked" style={{ marginTop: 28 }}><h2 className="serif">Classmate checks</h2><p className="subtitle">At the end of the quarter I ask two classmates whether my unsure comments ran longer than my sure ones.</p></div>
      <div className="card">
        <div className="form-grid">
          <input className="field" placeholder="Classmate" value={c.person} onChange={(e) => setC({ ...c, person: e.target.value })} />
          <select className="field" value={c.ranLonger ? "y" : "n"} onChange={(e) => setC({ ...c, ranLonger: e.target.value === "y" })}><option value="n">Heard no difference</option><option value="y">Unsure comments ran longer</option></select>
          <button className="btn" disabled={!c.person.trim()} onClick={() => { update((s) => ({ ...s, checks: [...s.checks, { ...c, id: uid() }] })); setC({ id: "", person: "", ranLonger: false, notes: "" }); }}>Add</button>
          <input className="field span-3" placeholder="What they said" value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />
        </div>
        {state.checks.map((x) => (
          <div key={x.id} className="entry"><div><h4>{x.person}</h4><p>{x.ranLonger ? "Unsure comments ran longer." : "Heard no difference."} {x.notes}</p></div><button className="x" onClick={() => update((s) => ({ ...s, checks: s.checks.filter((y) => y.id !== x.id) }))}>Remove</button></div>
        ))}
      </div>
    </main>
  );
}

function Presentations({ state, update }: P) {
  const blank: Presentation = { id: "", date: "", className: "", partner: "", planned: 50, estimate: null, estimator: "", notes: "" };
  const [f, setF] = useState<Presentation>(blank);
  const num = (v: string) => (v === "" ? null : Math.max(0, Math.min(100, Number(v))));
  const list = [...state.presentations].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <main className="wrap section">
      <div className="section-head stacked"><h2 className="serif">Joint presentations</h2><p className="subtitle">After each one, an audience member estimates how much of the time I spoke. The target is 50 to 60 percent.</p></div>
      <div className="card">
        <div className="form-grid">
          <input className="field" type="date" aria-label="Date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <input className="field" placeholder="Class" value={f.className} onChange={(e) => setF({ ...f, className: e.target.value })} />
          <input className="field" placeholder="Partner" value={f.partner} onChange={(e) => setF({ ...f, partner: e.target.value })} />
          <input className="field" type="number" min={0} max={100} placeholder="My planned share (%)" value={f.planned ?? ""} onChange={(e) => setF({ ...f, planned: num(e.target.value) })} />
          <input className="field" type="number" min={0} max={100} placeholder="Audience estimate (%)" value={f.estimate ?? ""} onChange={(e) => setF({ ...f, estimate: num(e.target.value) })} />
          <input className="field" placeholder="Who estimated" value={f.estimator} onChange={(e) => setF({ ...f, estimator: e.target.value })} />
          <input className="field span-2" placeholder="Notes, such as whether I said Let me add to that" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          <button className="btn" disabled={!f.date} onClick={() => { update((s) => ({ ...s, presentations: [...s.presentations, { ...f, id: uid() }] })); setF(blank); }}>Add presentation</button>
        </div>
        {list.map((x) => (
          <div key={x.id} className="entry">
            <div>
              <h4>{fmt(x.date)}{x.className ? ", " + x.className : ""} {typeof x.estimate === "number" && <span className={"pill " + (x.estimate >= 50 && x.estimate <= 60 ? "vc" : "cof")}>{x.estimate}%</span>}</h4>
              <p>{[x.partner && "With " + x.partner, x.planned != null && "planned " + x.planned + "%", x.estimator && "estimated by " + x.estimator].filter(Boolean).join(", ")}{x.notes ? ". " + x.notes : ""}</p>
            </div>
            <button className="x" onClick={() => update((s) => ({ ...s, presentations: s.presentations.filter((y) => y.id !== x.id) }))}>Remove</button>
          </div>
        ))}
      </div>
    </main>
  );
}

function Reasons({ state, update }: P) {
  const blank: Reason = { id: "", quarter: "Autumn 2026", person: "", follow: "", hesitate: "", theme: "" };
  const [f, setF] = useState<Reason>(blank);
  const quarters = ["Autumn 2026", "Winter 2027", "Spring 2027", "Autumn 2027", "Winter 2028", "Spring 2028"];
  const themes = new Map<string, Set<string>>();
  state.reasons.forEach((r) => { const t = r.theme.trim().toLowerCase(); if (!t) return; if (!themes.has(t)) themes.set(t, new Set()); themes.get(t)!.add(r.person.trim().toLowerCase()); });
  const ranked = [...themes.entries()].sort((a, b) => b[1].size - a[1].size);
  return (
    <main className="wrap section">
      <div className="section-head stacked"><h2 className="serif">Follow reasons</h2><p className="subtitle">Each quarter I ask three people for one reason they would follow me and one reason they would hesitate. A theme counts once three people have named it.</p></div>
      {ranked.length > 0 && (
        <div className="tally" style={{ marginBottom: 14 }}>
          {ranked.map(([t, people]) => (
            <div key={t} className="tally-item"><div className="name">{t}</div><div className="row"><span className="count">{people.size}</span><span className={"pill " + (people.size >= 3 ? "vc" : "note")}>{people.size >= 3 ? "Counts" : "Needs " + (3 - people.size) + " more"}</span></div></div>
          ))}
        </div>
      )}
      <div className="card">
        <div className="form-grid">
          <select className="field" value={f.quarter} onChange={(e) => setF({ ...f, quarter: e.target.value })}>{quarters.map((q) => <option key={q}>{q}</option>)}</select>
          <input className="field" placeholder="Person" value={f.person} onChange={(e) => setF({ ...f, person: e.target.value })} />
          <input className="field" placeholder="Theme, such as listens closely" list="themes" value={f.theme} onChange={(e) => setF({ ...f, theme: e.target.value })} />
          <datalist id="themes">{ranked.map(([t]) => <option key={t} value={t} />)}</datalist>
          <textarea className="field span-3" placeholder="Reason to follow me, in their words" value={f.follow} onChange={(e) => setF({ ...f, follow: e.target.value })} />
          <textarea className="field span-3" placeholder="Reason to hesitate, in their words" value={f.hesitate} onChange={(e) => setF({ ...f, hesitate: e.target.value })} />
          <button className="btn" disabled={!f.person.trim()} onClick={() => { update((s) => ({ ...s, reasons: [...s.reasons, { ...f, id: uid() }] })); setF({ ...blank, quarter: f.quarter }); }}>Add answer</button>
        </div>
        {[...state.reasons].reverse().map((x) => (
          <div key={x.id} className="entry">
            <div>
              <h4>{x.person} <span className="pill note">{x.quarter}</span> {x.theme && <span className="pill cof">{x.theme}</span>}</h4>
              {x.follow && <p><b>Follow.</b> {x.follow}</p>}
              {x.hesitate && <p><b>Hesitate.</b> {x.hesitate}</p>}
            </div>
            <button className="x" onClick={() => update((s) => ({ ...s, reasons: s.reasons.filter((y) => y.id !== x.id) }))}>Remove</button>
          </div>
        ))}
      </div>
    </main>
  );
}
