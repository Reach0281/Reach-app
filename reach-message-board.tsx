import { useState, useEffect } from "react";

const CATEGORIES = [
  { id: "general",     label: "General",        icon: "💬" },
  { id: "time_adjust", label: "Time Adjustment", icon: "🕐" },
  { id: "time_off",    label: "Time Off",        icon: "🏖️" },
  { id: "feedback",    label: "Feedback",        icon: "📋" },
  { id: "safety",      label: "Safety",          icon: "⚠️" },
  { id: "scheduling",  label: "Scheduling",      icon: "📅" },
  { id: "equipment",   label: "Equipment",       icon: "🔧" },
  { id: "recognition", label: "Recognition",     icon: "⭐" },
];

const TIME_OFF_TYPES = [
  { id: "vacation", label: "Vacation Day" },
  { id: "medical",  label: "Medical w/ Note" },
  { id: "unpaid",   label: "Time Off – Non Paid" },
];

const STORAGE_KEY = "reach-messages-v2";
const MGMT_PIN    = "1234";

const loadMessages = async () => {
  try { const r = await window.storage.get(STORAGE_KEY); return r ? JSON.parse(r.value) : []; }
  catch { return []; }
};
const saveMessages = async (msgs) => {
  try { await window.storage.set(STORAGE_KEY, JSON.stringify(msgs)); }
  catch (e) { console.error(e); }
};

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }) +
    " · " + d.toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" });
}

const emptyForm = { name:"", category:"general", timeOffType:"vacation", subject:"", body:"", priority:"normal", date:"" };

export default function App() {
  const [messages, setMessages]     = useState([]);
  const [view, setView]             = useState("compose");
  const [filterCat, setFilterCat]   = useState("all");
  const [mgmt, setMgmt]             = useState(false);
  const [pinInput, setPinInput]     = useState("");
  const [pinError, setPinError]     = useState(false);
  const [showPin, setShowPin]       = useState(false);
  const [loading, setLoading]       = useState(true);
  const [form, setForm]             = useState(emptyForm);

  useEffect(() => { loadMessages().then(m => { setMessages(m); setLoading(false); }); }, []);

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) return;
    const msg = {
      id: Date.now(),
      name: form.name.trim(),
      category: form.category,
      timeOffType: form.category === "time_off" ? form.timeOffType : null,
      subject: form.subject.trim(),
      body: form.body.trim(),
      priority: form.priority,
      requestedDate: form.date || null,
      date: new Date().toISOString(),
      read: false, reply: null,
    };
    const updated = [msg, ...messages];
    setMessages(updated); await saveMessages(updated); setView("confirm");
  };

  const markRead = async (id) => {
    const u = messages.map(m => m.id===id ? {...m,read:true} : m);
    setMessages(u); await saveMessages(u);
  };
  const addReply = async (id, text) => {
    const u = messages.map(m => m.id===id ? {...m,read:true,reply:{text,date:new Date().toISOString()}} : m);
    setMessages(u); await saveMessages(u);
  };
  const tryPin = () => {
    if (pinInput === MGMT_PIN) { setMgmt(true); setShowPin(false); setPinInput(""); setPinError(false); }
    else setPinError(true);
  };

  const unread   = messages.filter(m => !m.read).length;
  const filtered = filterCat === "all" ? messages : messages.filter(m => m.category === filterCat);
  const canSend  = form.name.trim() && form.subject.trim() && form.body.trim();

  return (
    <div style={{ minHeight:"100vh", background:"#f5f3ef", fontFamily:"'Georgia',serif", color:"#1a1a1a" }}>

      {/* ── Header ── */}
      <header style={{ background:"#0d2240", padding:"0 24px", display:"flex", alignItems:"center",
        justifyContent:"space-between", boxShadow:"0 2px 12px rgba(0,0,0,.2)", position:"sticky", top:0, zIndex:100, height:64 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:36, height:36, background:"#c0392b", borderRadius:6,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontWeight:"bold", color:"#fff", fontSize:18, fontFamily:"sans-serif" }}>R</div>
          <div>
            <div style={{ color:"#fff", fontWeight:"bold", fontSize:15, fontFamily:"sans-serif", letterSpacing:1, lineHeight:1 }}>REACH HVAC</div>
            <div style={{ color:"#7fa8c9", fontSize:11, fontFamily:"sans-serif", letterSpacing:2, textTransform:"uppercase" }}>Employee Messaging</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          {mgmt ? (
            <>
              {unread>0 && <div style={{ background:"#c0392b", color:"#fff", borderRadius:20, padding:"2px 10px", fontSize:12, fontFamily:"sans-serif", fontWeight:"bold" }}>{unread} new</div>}
              <button onClick={() => setMgmt(false)} style={hBtn("#c0392b",true)}>✕ Exit Mgmt</button>
            </>
          ) : (
            <button onClick={() => setShowPin(true)} style={hBtn()}>🔒 Management</button>
          )}
        </div>
      </header>

      {/* ── PIN modal ── */}
      {showPin && !mgmt && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ background:"#fff", borderRadius:12, padding:32, width:300, boxShadow:"0 8px 40px rgba(0,0,0,.2)" }}>
            <div style={{ fontFamily:"sans-serif", fontWeight:"700", fontSize:16, color:"#0d2240", marginBottom:6 }}>Management Access</div>
            <div style={{ fontFamily:"sans-serif", fontSize:13, color:"#666", marginBottom:18 }}>Enter your PIN to view employee messages.</div>
            <input type="password" value={pinInput}
              onChange={e => { setPinInput(e.target.value); setPinError(false); }}
              onKeyDown={e => e.key==="Enter" && tryPin()}
              placeholder="PIN" style={{ ...iS, marginBottom:10, letterSpacing:6, textAlign:"center", fontSize:18 }} />
            {pinError && <div style={{ color:"#c0392b", fontFamily:"sans-serif", fontSize:12, marginBottom:10 }}>Incorrect PIN.</div>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={tryPin} style={{ flex:1, padding:"10px 0", borderRadius:7, border:"none", background:"#0d2240", color:"#fff", fontFamily:"sans-serif", fontWeight:"700", fontSize:14, cursor:"pointer" }}>Enter</button>
              <button onClick={() => { setShowPin(false); setPinInput(""); setPinError(false); }} style={{ flex:1, padding:"10px 0", borderRadius:7, border:"1px solid #ddd", background:"transparent", color:"#555", fontFamily:"sans-serif", fontSize:14, cursor:"pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ maxWidth:780, margin:"0 auto", padding:"28px 16px" }}>

        {/* ── Employee: Compose ── */}
        {!mgmt && view==="compose" && (
          <div style={{ background:"#fff", borderRadius:12, padding:28, boxShadow:"0 2px 16px rgba(0,0,0,.08)", border:"1px solid #e0dbd0" }}>
            <h2 style={{ margin:"0 0 6px", fontSize:20, fontWeight:"normal", color:"#0d2240", borderBottom:"2px solid #0d2240", paddingBottom:12 }}>
              Private Message to Management
            </h2>
            <p style={{ margin:"10px 0 20px", fontFamily:"sans-serif", fontSize:13, color:"#666", lineHeight:1.6 }}>
              Your message is private and delivered directly to management — only they can read it.
            </p>

            <div style={{ marginBottom:16 }}>
              <label style={lS}>Your Name *</label>
              <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="First & last name" style={iS} />
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:16 }}>
              <div>
                <label style={lS}>Category</label>
                <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={iS}>
                  {CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
              </div>
              <div>
                <label style={lS}>Priority</label>
                <select value={form.priority} onChange={e=>setForm(f=>({...f,priority:e.target.value}))} style={iS}>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            {/* Time Off sub-panel */}
            {form.category==="time_off" && (
              <div style={{ marginBottom:16, background:"#f0f7ff", borderRadius:8, padding:"16px 18px", border:"1px solid #c8dff5" }}>
                <label style={{ ...lS, color:"#0d2240" }}>Time Off Type</label>
                <div style={{ display:"flex", flexDirection:"column", gap:10, marginTop:4 }}>
                  {TIME_OFF_TYPES.map(t=>(
                    <label key={t.id} style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontFamily:"sans-serif", fontSize:14, color:"#1a1a1a" }}>
                      <input type="radio" name="tot" value={t.id} checked={form.timeOffType===t.id}
                        onChange={()=>setForm(f=>({...f,timeOffType:t.id}))}
                        style={{ accentColor:"#0d2240", width:16, height:16 }} />
                      {t.label}
                    </label>
                  ))}
                </div>
                <div style={{ marginTop:14 }}>
                  <label style={lS}>Requested Date(s)</label>
                  <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} style={iS} />
                </div>
              </div>
            )}

            {/* Time Adjustment date */}
            {form.category==="time_adjust" && (
              <div style={{ marginBottom:16, background:"#fff8f0", borderRadius:8, padding:"14px 18px", border:"1px solid #f5d9b8" }}>
                <label style={lS}>Date of Adjustment</label>
                <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} style={iS} />
              </div>
            )}

            <div style={{ marginBottom:16 }}>
              <label style={lS}>Subject *</label>
              <input value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))} placeholder="Brief subject line" style={iS} />
            </div>
            <div style={{ marginBottom:22 }}>
              <label style={lS}>Message *</label>
              <textarea value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value}))} placeholder="Describe your request or message in detail…" rows={5} style={{ ...iS, resize:"vertical", minHeight:110 }} />
            </div>

            <button onClick={handleSubmit} disabled={!canSend} style={{
              width:"100%", padding:"14px 0", borderRadius:8, border:"none",
              background: canSend ? "#c0392b" : "#ccc",
              color:"#fff", fontFamily:"sans-serif", fontWeight:"700", fontSize:15,
              cursor: canSend ? "pointer" : "not-allowed", letterSpacing:1, transition:"background .2s",
            }}>SEND PRIVATE MESSAGE</button>
          </div>
        )}

        {/* ── Employee: Confirm ── */}
        {!mgmt && view==="confirm" && (
          <div style={{ background:"#fff", borderRadius:12, padding:40, textAlign:"center", boxShadow:"0 2px 16px rgba(0,0,0,.08)", border:"1px solid #e0dbd0" }}>
            <div style={{ fontSize:52, marginBottom:16 }}>✅</div>
            <h2 style={{ fontFamily:"sans-serif", fontWeight:"700", fontSize:20, color:"#0d2240", margin:"0 0 10px" }}>Message Sent</h2>
            <p style={{ fontFamily:"sans-serif", fontSize:14, color:"#555", lineHeight:1.7, margin:"0 0 28px" }}>
              Your private message has been delivered to management.<br/>Only management can view it.
            </p>
            <button onClick={()=>{ setForm(emptyForm); setView("compose"); }} style={{ padding:"12px 32px", borderRadius:8, border:"none", background:"#0d2240", color:"#fff", fontFamily:"sans-serif", fontWeight:"700", fontSize:14, cursor:"pointer" }}>
              Send Another Message
            </button>
          </div>
        )}

        {/* ── Management view ── */}
        {mgmt && (
          <div>
            <div style={{ fontFamily:"sans-serif", fontWeight:"700", fontSize:18, color:"#0d2240", marginBottom:18, borderBottom:"2px solid #0d2240", paddingBottom:10 }}>
              📋 Employee Messages
              {unread>0 && <span style={{ fontSize:13, background:"#c0392b", color:"#fff", borderRadius:12, padding:"2px 10px", marginLeft:8 }}>{unread} unread</span>}
            </div>

            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
              <FilterChip label="All" active={filterCat==="all"} onClick={()=>setFilterCat("all")} />
              {CATEGORIES.map(c=><FilterChip key={c.id} label={c.icon+" "+c.label} active={filterCat===c.id} onClick={()=>setFilterCat(c.id)} />)}
            </div>

            {loading ? (
              <div style={{ textAlign:"center", padding:40, color:"#999", fontFamily:"sans-serif" }}>Loading…</div>
            ) : filtered.length===0 ? (
              <div style={{ background:"#fff", borderRadius:12, padding:"48px 24px", textAlign:"center", color:"#999", fontFamily:"sans-serif", border:"1px dashed #ddd" }}>
                <div style={{ fontSize:36, marginBottom:12 }}>📭</div><div>No messages yet.</div>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                {filtered.map(msg=><MessageCard key={msg.id} msg={msg} onRead={()=>markRead(msg.id)} onReply={t=>addReply(msg.id,t)} />)}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}

function FilterChip({ label, active, onClick }) {
  return <button onClick={onClick} style={{ padding:"6px 14px", borderRadius:20, border:"none", cursor:"pointer", background:active?"#0d2240":"#e4e0d8", color:active?"#fff":"#555", fontFamily:"sans-serif", fontSize:12, fontWeight:"600", transition:"all .15s" }}>{label}</button>;
}

const PRIORITY_COLORS = { normal:"#6b7280", high:"#d97706", urgent:"#c0392b" };
const PRIORITY_BG     = { normal:"#f3f4f6", high:"#fef3c7", urgent:"#fee2e2" };

function MessageCard({ msg, onRead, onReply }) {
  const [expanded, setExpanded]   = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying]   = useState(false);
  const cat = CATEGORIES.find(c=>c.id===msg.category);
  const tot = TIME_OFF_TYPES.find(t=>t.id===msg.timeOffType);

  return (
    <div style={{ background:"#fff", borderRadius:10, border:"1px solid #e4e0d8", boxShadow:"0 1px 6px rgba(0,0,0,.05)", overflow:"hidden", borderLeft:`4px solid ${PRIORITY_COLORS[msg.priority]}`, opacity:msg.read?.82:1, transition:"all .2s" }}>
      <div onClick={()=>{ setExpanded(e=>!e); if(!msg.read) onRead(); }} style={{ padding:"16px 18px", cursor:"pointer", display:"flex", alignItems:"flex-start", gap:14 }}>
        <div style={{ width:38, height:38, borderRadius:19, flexShrink:0, background:"#0d2240", display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontFamily:"sans-serif", fontWeight:"bold", fontSize:15 }}>
          {msg.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
            <span style={{ fontFamily:"sans-serif", fontWeight:"700", fontSize:14 }}>{msg.name}</span>
            <span style={{ fontFamily:"sans-serif", fontSize:11, color:"#888" }}>{formatDate(msg.date)}</span>
            <span style={{ fontSize:11, padding:"2px 8px", borderRadius:10, background:PRIORITY_BG[msg.priority], color:PRIORITY_COLORS[msg.priority], fontFamily:"sans-serif", fontWeight:"600" }}>{msg.priority.toUpperCase()}</span>
            {cat && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:10, background:"#eef2ff", color:"#4338ca", fontFamily:"sans-serif" }}>{cat.icon} {cat.label}</span>}
            {tot && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:10, background:"#f0fdf4", color:"#166534", fontFamily:"sans-serif" }}>— {tot.label}</span>}
            {!msg.read && <span style={{ width:8, height:8, borderRadius:4, background:"#c0392b", display:"inline-block" }} />}
            {msg.reply && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:10, background:"#dcfce7", color:"#166534", fontFamily:"sans-serif" }}>✓ Replied</span>}
          </div>
          <div style={{ fontWeight:"600", fontSize:15, marginTop:4, color:"#0d2240" }}>{msg.subject}</div>
          {msg.requestedDate && <div style={{ fontFamily:"sans-serif", fontSize:12, color:"#888", marginTop:2 }}>📆 {new Date(msg.requestedDate+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})}</div>}
        </div>
        <div style={{ color:"#aaa", fontSize:18, flexShrink:0, marginTop:2 }}>{expanded?"▲":"▼"}</div>
      </div>

      {expanded && (
        <div style={{ padding:"0 18px 18px", borderTop:"1px solid #f0ece4" }}>
          <p style={{ margin:"14px 0", fontFamily:"sans-serif", fontSize:14, lineHeight:1.7, color:"#333", whiteSpace:"pre-wrap" }}>{msg.body}</p>
          {msg.reply && (
            <div style={{ background:"#f0f7ff", borderRadius:8, padding:"12px 16px", marginTop:12, borderLeft:"3px solid #0d2240" }}>
              <div style={{ fontFamily:"sans-serif", fontSize:11, color:"#0d2240", fontWeight:"700", marginBottom:6, letterSpacing:1 }}>MANAGEMENT REPLY · {formatDate(msg.reply.date)}</div>
              <p style={{ margin:0, fontFamily:"sans-serif", fontSize:14, color:"#1a1a1a", lineHeight:1.6 }}>{msg.reply.text}</p>
            </div>
          )}
          {!msg.reply && (
            <div style={{ marginTop:14 }}>
              {replying ? (
                <div>
                  <textarea value={replyText} onChange={e=>setReplyText(e.target.value)} placeholder="Write a reply…" rows={3} style={{ ...iS, width:"100%", resize:"vertical", fontSize:13 }} />
                  <div style={{ display:"flex", gap:8, marginTop:8 }}>
                    <button onClick={()=>{ if(replyText.trim()){onReply(replyText.trim());setReplying(false);setReplyText("");}}} style={{ padding:"8px 18px", borderRadius:6, border:"none", background:"#0d2240", color:"#fff", fontFamily:"sans-serif", fontSize:13, cursor:"pointer" }}>Send Reply</button>
                    <button onClick={()=>{setReplying(false);setReplyText("");}} style={{ padding:"8px 14px", borderRadius:6, border:"1px solid #ddd", background:"transparent", color:"#666", fontFamily:"sans-serif", fontSize:13, cursor:"pointer" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <button onClick={()=>setReplying(true)} style={{ padding:"8px 16px", borderRadius:6, border:"1px solid #0d2240", background:"transparent", color:"#0d2240", fontFamily:"sans-serif", fontSize:13, cursor:"pointer" }}>↩ Reply to Employee</button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function hBtn(bg, active) {
  return { background:active?bg:"transparent", border:"1px solid "+(active?bg:"#4a6fa5"), color:active?"#fff":"#7fa8c9", borderRadius:6, padding:"6px 14px", fontSize:12, cursor:"pointer", fontFamily:"sans-serif", letterSpacing:1, textTransform:"uppercase", transition:"all .2s" };
}
const iS = { width:"100%", padding:"10px 12px", borderRadius:7, border:"1px solid #ddd", fontFamily:"sans-serif", fontSize:14, color:"#1a1a1a", background:"#fafaf8", outline:"none" };
const lS = { display:"block", fontFamily:"sans-serif", fontSize:12, fontWeight:"700", color:"#555", marginBottom:5, letterSpacing:.5, textTransform:"uppercase" };
