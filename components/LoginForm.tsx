"use client";
import { useEffect, useRef, useState } from "react";

type Mood = "idle" | "typing" | "hide" | "peek" | "error" | "busy";
const SAY: Record<Mood, string> = {
  idle: "Hi. I'm TechRox. I guard this dashboard.",
  typing: "Take your time. I'm just standing here.",
  hide: "Not looking. Promise.",
  peek: "Okay, I saw that. Sorry!",
  error: "Nope. That password is wrong.",
  busy: "Checking your password...",
};

export default function LoginForm({ error }: { error: boolean }) {
  const [pw, setPw] = useState("");
  const [user, setUser] = useState("");
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  const [busy, setBusy] = useState(false);
  const eyes = useRef<HTMLDivElement>(null);
  const robot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) { try { sessionStorage.removeItem("welcome"); } catch {} }
  }, [error]);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      const r = robot.current?.getBoundingClientRect();
      if (!r || !eyes.current) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const k = Math.min(1, Math.hypot(dx, dy) / 400);
      const a = Math.atan2(dy, dx);
      eyes.current.style.setProperty("--ex", Math.cos(a) * k * 6 + "px");
      eyes.current.style.setProperty("--ey", Math.sin(a) * k * 4 + "px");
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  const mood: Mood = busy ? "busy" : focus ? (show ? "peek" : "hide") : error ? "error" : pw || user ? "typing" : "idle";
  const level = Math.min(4, Math.ceil(pw.length / 3));

  return (
    <main className="rb-scene">
      <img className="rb-logo" src="/techrox-logo.png" alt="TechRox" />
      <div className="rb-stage">
        <div className="rb-robot" ref={robot} data-mood={mood} data-turn={mood === "hide" ? "1" : "0"}>
          <div className="rb-bubble" role="status" aria-live="polite">
            <span key={mood}>{SAY[mood]}</span>
          </div>
          <span className="rb-rod" aria-hidden="true" />
          <div className="rb-3d" aria-hidden="true">
            <div className="rb-head">
              <span className="rb-ear rb-ear--l" />
              <span className="rb-ear rb-ear--r" />
              <div className="rb-face rb-face--front">
                <div className="rb-visor">
                  <div className="rb-eyes" ref={eyes}>
                    <span className="rb-eye" /><span className="rb-eye" />
                  </div>
                  <span className="rb-cheek rb-cheek--l" /><span className="rb-cheek rb-cheek--r" />
                  <span className="rb-mouth" />
                </div>
              </div>
              <div className="rb-face rb-face--back">
                <div className="rb-panel">
                  <span className="rb-lights"><i /><i /><i /></span>
                  <div className="rb-meter">
                    {[1, 2, 3, 4].map(n => <i key={n} className={level >= n ? "on" : ""} />)}
                  </div>
                  <p className="rb-label">NOT LOOKING</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form
          className="rb-card"
          method="post"
          action="/api/login"
          onSubmit={() => setBusy(true)}
        >
          <span className="rb-hand rb-hand--l" aria-hidden="true" />
          <span className="rb-hand rb-hand--r" aria-hidden="true" />
          <h1 className="rb-title">Beep boop. Who goes there?</h1>

          <label className="rb-field">
            <svg className="rb-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.9 0-8 2-8 5v1.5h16V19c0-3-4.1-5-8-5Z" />
            </svg>
            <input
              name="username" type="text" placeholder="Username" value={user}
              onChange={e => setUser(e.target.value)}
              required autoFocus autoComplete="username" aria-label="Username"
            />
          </label>

          <label className={`rb-field ${error && !focus && !pw ? "bad" : ""}`}>
            <svg className="rb-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3a2 2 0 0 1 1-3.7Z" />
            </svg>
            <input
              name="password" type={show ? "text" : "password"} placeholder="Super secret password"
              value={pw} onChange={e => setPw(e.target.value)}
              onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
              required autoComplete="current-password" aria-label="Password"
            />
            <button type="button" className="rb-peek" onMouseDown={e => e.preventDefault()}
              onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5c-5 0-9.3 3.1-11 7.5C2.7 16.9 7 20 12 20s9.3-3.1 11-7.5C21.3 8.1 17 5 12 5Zm0 12.5a5 5 0 1 1 5-5 5 5 0 0 1-5 5Zm0-8a3 3 0 1 0 3 3 3 3 0 0 0-3-3Z" />
              </svg>
            </button>
          </label>

          {error && !busy && <div className="rb-err">Wrong username or password. Please try again.</div>}

          <button className="rb-btn" type="submit" style={{ pointerEvents: busy ? "none" : "auto" }}>
            <span className="rb-bolt" aria-hidden="true">⚡</span>
            <span>{busy ? "CHECKING..." : "LOG ME IN"}</span>
          </button>

          <span className="rb-foot rb-foot--l" aria-hidden="true" />
          <span className="rb-foot rb-foot--r" aria-hidden="true" />
        </form>
      </div>
    </main>
  );
}