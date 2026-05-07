import { useState, useEffect, useMemo } from "react";

// ── Google Calendar (configure suas chaves) ───────────────────────────────────
const GOOGLE_CLIENT_ID = "SEU_CLIENT_ID_AQUI.apps.googleusercontent.com";
const GOOGLE_API_KEY   = "SUA_API_KEY_AQUI";
const SCOPES           = "https://www.googleapis.com/auth/calendar";

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt     = (v) => Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const fmtD    = (iso) => { if(!iso) return ""; const [,m,d]=iso.split("-"); return `${d}/${m}`; };
const fmtDF   = (iso) => { if(!iso) return ""; const [y,m,d]=iso.split("-"); return `${d}/${m}/${y}`; };
const todayISO= () => new Date().toISOString().slice(0,10);
const weekStart=(iso)=>{ const d=new Date(iso+"T12:00:00"),day=d.getDay(); d.setDate(d.getDate()+(day===0?-6:1-day)); return d.toISOString().slice(0,10); };
const weekEnd  =(iso)=>{ const d=new Date(weekStart(iso)+"T12:00:00"); d.setDate(d.getDate()+6); return d.toISOString().slice(0,10); };
const isoMonth =(iso)=> iso?.slice(0,7);

// ── Dados iniciais de serviços (nome + preço padrão) ─────────────────────────
const INIT_SERVICES = [
  {id:1, name:"Design de Sobrancelha", price:80},
  {id:2, name:"Micropigmentação",       price:350},
  {id:3, name:"Henna",                  price:60},
  {id:4, name:"Laminação",              price:120},
  {id:5, name:"Brow Lifting",           price:150},
  {id:6, name:"Remoção",                price:90},
  {id:7, name:"Retoque",                price:50},
];

const EXPENSE_CATS = ["Material/Insumos","Aluguel","Energia/Água","Marketing","Equipamentos","Curso/Treinamento","Outros"];
const PAYMENTS     = ["Pix","Dinheiro","Cartão Débito","Cartão Crédito"];
const STATUS_C     = {confirmado:"#10b981",pendente:"#f59e0b",cancelado:"#ef4444",concluído:"#6366f1"};

const T = todayISO();
const INIT_E = [
  {id:1,date:T,client:"Ana Paula",   service:"Design de Sobrancelha",value:80, payment:"Pix",          notes:""},
  {id:2,date:T,client:"Fernanda Lima",service:"Laminação",           value:120,payment:"Cartão Débito",notes:""},
  {id:3,date:T,client:"Camila Torres",service:"Brow Lifting",        value:150,payment:"Dinheiro",      notes:""},
];
const INIT_X = [
  {id:1,date:T,description:"Henna importada",category:"Material/Insumos",value:85, payment:"Pix",notes:""},
  {id:2,date:T,description:"Aluguel sala",    category:"Aluguel",         value:600,payment:"Pix",notes:""},
];
const INIT_A = [
  {id:1,date:T,time:"09:00",client:"Juliana Costa",service:"Micropigmentação",status:"confirmado",gcalId:null},
  {id:2,date:T,time:"11:30",client:"Marcia Souza", service:"Brow Lifting",    status:"pendente",  gcalId:null},
];

// ── Icons ─────────────────────────────────────────────────────────────────────
const Ic={
  dash:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>,
  entry:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><path d="M12 19V5M5 12l7-7 7 7"/></svg>,
  exit:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>,
  report:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><path d="M3 3v18h18"/><path d="M7 16l4-4 4 4 4-8"/></svg>,
  cal:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
  settings:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="17"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  plus:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>,
  edit:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  close:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>,
  google:  <svg viewBox="0 0 24 24" width="14" height="14"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>,
};

// ── Style tokens ──────────────────────────────────────────────────────────────
const IS   = {width:"100%",background:"#080412",border:"1px solid #281840",borderRadius:"10px",padding:"9px 13px",color:"#f0e6ff",fontSize:".875rem",outline:"none",boxSizing:"border-box",fontFamily:"'DM Sans',sans-serif"};
const LS   = {display:"block",fontSize:".68rem",color:"#6a4a90",marginBottom:"4px",letterSpacing:".06em",textTransform:"uppercase"};
const CARD = {background:"#0c0818",border:"1px solid #160d2a",borderRadius:"14px",padding:"1.25rem"};
const TH   = {fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",letterSpacing:".07em"};

const BT=(v="p")=>({display:"inline-flex",alignItems:"center",gap:"6px",padding:"8px 15px",borderRadius:"10px",border:"none",cursor:"pointer",fontSize:".82rem",fontWeight:600,fontFamily:"'DM Sans',sans-serif",
  ...(v==="p"?{background:"linear-gradient(135deg,#7c3aed,#a855f7)",color:"#fff"}:
      v==="g"?{background:"#110820",color:"#b898d8",border:"1px solid #281840"}:
      v==="r"?{background:"#1a0810",color:"#f87171",border:"1px solid #3b1428"}:
              {background:"#1a0f28",color:"#c4a8e8",border:"1px solid #2a1a3a"})});

function Field({label,children}){return <div style={{marginBottom:"1rem"}}><label style={LS}>{label}</label>{children}</div>}

function Modal({title,onClose,children,wide}){
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(4,1,10,.88)",backdropFilter:"blur(8px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}}>
      <div style={{background:"#0e0620",border:"1px solid #3a2550",borderRadius:"18px",width:"100%",maxWidth:wide?"620px":"500px",padding:"1.75rem",boxShadow:"0 40px 100px rgba(0,0,0,.8)",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem"}}>
          <h3 style={{margin:0,fontSize:"1rem",fontFamily:"'Playfair Display',serif",color:"#f0e6ff"}}>{title}</h3>
          <button onClick={onClose} style={{background:"#1e1030",border:"none",borderRadius:"8px",padding:"5px",cursor:"pointer",color:"#8a6ab0",display:"flex"}}>{Ic.close}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Inline editable price field ───────────────────────────────────────────────
function InlineEdit({value, onSave}){
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const save=()=>{ if(parseFloat(val)>0) onSave(parseFloat(val)); setEditing(false); };
  if(!editing) return(
    <div style={{display:"flex",alignItems:"center",gap:"6px"}}>
      <span style={{color:"#a855f7",fontWeight:700,fontSize:".95rem"}}>{fmt(value)}</span>
      <button onClick={()=>{setVal(value);setEditing(true);}} style={{background:"#1a0f28",border:"1px solid #2a1a3a",borderRadius:"6px",padding:"3px 7px",cursor:"pointer",color:"#8a6ab0",display:"flex"}}>{Ic.edit}</button>
    </div>
  );
  return(
    <div style={{display:"flex",alignItems:"center",gap:"6px"}}>
      <input type="number" value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")save();if(e.key==="Escape")setEditing(false);}}
        style={{...IS,width:"110px",padding:"5px 10px"}} autoFocus/>
      <button onClick={save} style={{background:"#10b98120",border:"1px solid #10b98150",borderRadius:"6px",padding:"4px 8px",cursor:"pointer",color:"#10b981",display:"flex"}}>{Ic.check}</button>
      <button onClick={()=>setEditing(false)} style={{background:"#1a0810",border:"1px solid #3b1428",borderRadius:"6px",padding:"4px 8px",cursor:"pointer",color:"#f87171",display:"flex"}}>{Ic.close}</button>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
export default function StudioManager(){
  const [tab,setTab]           = useState("dashboard");
  const [services,setServices] = useState(INIT_SERVICES);
  const [entries,setEntries]   = useState(INIT_E);
  const [expenses,setExpenses] = useState(INIT_X);
  const [appts,setAppts]       = useState(INIT_A);

  // modals
  const [mE,setME]  = useState(false);
  const [mX,setMX]  = useState(false);
  const [mA,setMA]  = useState(false);
  const [mSvc,setMSvc] = useState(false); // add service modal
  const [deleteConfirm, setDeleteConfirm] = useState(null); // service id to confirm delete

  // forms
  const EF0={date:todayISO(),client:"",service:"",value:"",payment:PAYMENTS[0],notes:""};
  const XF0={date:todayISO(),description:"",category:EXPENSE_CATS[0],value:"",payment:PAYMENTS[0],notes:""};
  const AF0={date:todayISO(),time:"09:00",client:"",service:"",status:"confirmado"};
  const SF0={name:"",price:""};
  const [ef,setEf]=useState(EF0);
  const [xf,setXf]=useState(XF0);
  const [af,setAf]=useState(AF0);
  const [sf,setSf]=useState(SF0);

  // Google
  const [gapiReady,setGapiReady]=useState(false);
  const [gIn,setGIn]=useState(false);
  const [gcMsg,setGcMsg]=useState("");

  // report
  const [rPeriod,setRPeriod]=useState("month");
  const [rRef,setRRef]=useState(todayISO());
  const [agDate,setAgDate]=useState(todayISO());

  // auto-fill price when service selected
  useEffect(()=>{
    if(ef.service){
      const svc=services.find(s=>s.name===ef.service);
      if(svc&&!ef._priceManual) setEf(p=>({...p,value:svc.price}));
    }
  },[ef.service]);

  useEffect(()=>{
    const s=document.createElement("script");s.src="https://apis.google.com/js/api.js";
    s.onload=()=>window.gapi.load("client:auth2",async()=>{
      try{
        await window.gapi.client.init({apiKey:GOOGLE_API_KEY,clientId:GOOGLE_CLIENT_ID,
          discoveryDocs:["https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest"],scope:SCOPES});
        setGapiReady(true);setGIn(window.gapi.auth2.getAuthInstance().isSignedIn.get());
        window.gapi.auth2.getAuthInstance().isSignedIn.listen(setGIn);
      }catch{setGapiReady(false);}
    });
    document.body.appendChild(s);
  },[]);

  const signIn =()=>gapiReady&&window.gapi.auth2.getAuthInstance().signIn();
  const signOut=()=>gapiReady&&window.gapi.auth2.getAuthInstance().signOut();

  const addToGCal=async(a)=>{
    if(!gIn){setGcMsg("Conecte o Google Calendar.");return null;}
    const start=new Date(`${a.date}T${a.time}:00`);
    const end=new Date(start.getTime()+3600000);
    try{
      const r=await window.gapi.client.calendar.events.insert({calendarId:"primary",resource:{
        summary:`${a.client} – ${a.service}`,
        description:`Studio Binha Brito\nServiço: ${a.service}`,
        start:{dateTime:start.toISOString(),timeZone:"America/Sao_Paulo"},
        end:{dateTime:end.toISOString(),timeZone:"America/Sao_Paulo"},
      }});setGcMsg("✓ Adicionado ao Google Calendar");return r.result.id;
    }catch{setGcMsg("Erro ao adicionar.");return null;}
  };

  // CRUD entries/expenses/appts
  const saveEntry  =()=>{if(!ef.client||!ef.value||!ef.service)return;setEntries(p=>[...p,{...ef,id:Date.now(),value:parseFloat(ef.value)}]);setEf(EF0);setME(false);};
  const saveExpense =()=>{if(!xf.description||!xf.value)return;setExpenses(p=>[...p,{...xf,id:Date.now(),value:parseFloat(xf.value)}]);setXf(XF0);setMX(false);};
  const saveAppt   =async()=>{if(!af.client||!af.service)return;const na={...af,id:Date.now(),gcalId:null};const gcalId=await addToGCal(na);setAppts(p=>[...p,{...na,gcalId}]);setAf(AF0);setMA(false);};

  // CRUD services
  const addService=()=>{
    if(!sf.name.trim()||!sf.price)return;
    setServices(p=>[...p,{id:Date.now(),name:sf.name.trim(),price:parseFloat(sf.price)}]);
    setSf(SF0);setMSvc(false);
  };
  const updateServicePrice=(id,price)=>setServices(p=>p.map(s=>s.id===id?{...s,price}:s));
  const updateServiceName =(id,name)=>setServices(p=>p.map(s=>s.id===id?{...s,name}:s));
  const deleteService=(id)=>{
    setServices(p=>p.filter(s=>s.id!==id));
    setDeleteConfirm(null);
  };

  // KPIs
  const inPeriod=(date,p,ref)=>{
    if(p==="day")   return date===ref;
    if(p==="week")  return weekStart(date)===weekStart(ref);
    if(p==="month") return isoMonth(date)===isoMonth(ref);
  };
  const todayE=entries.filter(e=>e.date===T);
  const monE  =entries.filter(e=>isoMonth(e.date)===isoMonth(T));
  const monX  =expenses.filter(e=>isoMonth(e.date)===isoMonth(T));
  const kDay  =todayE.reduce((s,e)=>s+e.value,0);
  const kMon  =monE.reduce((s,e)=>s+e.value,0);
  const kMonX =monX.reduce((s,e)=>s+e.value,0);

  const rE=entries.filter(e=>inPeriod(e.date,rPeriod,rRef));
  const rX=expenses.filter(e=>inPeriod(e.date,rPeriod,rRef));
  const rIn=rE.reduce((s,e)=>s+e.value,0);
  const rOut=rX.reduce((s,e)=>s+e.value,0);
  const rRes=rIn-rOut;

  const last7=useMemo(()=>Array.from({length:7},(_,i)=>{
    const d=new Date(T+"T12:00:00");d.setDate(d.getDate()-(6-i));
    const iso=d.toISOString().slice(0,10);
    return{iso,l:d.toLocaleDateString("pt-BR",{weekday:"short"}).slice(0,3),
      inc:entries.filter(e=>e.date===iso).reduce((s,e)=>s+e.value,0),
      exp:expenses.filter(e=>e.date===iso).reduce((s,e)=>s+e.value,0)};
  }),[entries,expenses]);

  const svcBreak=useMemo(()=>{const m={};monE.forEach(e=>{m[e.service]=(m[e.service]||0)+e.value;});return Object.entries(m).sort((a,b)=>b[1]-a[1]);},[monE]);
  const catBreak=useMemo(()=>{const m={};monX.forEach(e=>{m[e.category]=(m[e.category]||0)+e.value;});return Object.entries(m).sort((a,b)=>b[1]-a[1]);},[monX]);

  const periodLabel=useMemo(()=>{
    if(rPeriod==="day")   return fmtDF(rRef);
    if(rPeriod==="week")  return `${fmtDF(weekStart(rRef))} – ${fmtDF(weekEnd(rRef))}`;
    return new Date(rRef+"T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  },[rPeriod,rRef]);

  const filteredA=appts.filter(a=>a.date===agDate).sort((a,b)=>a.time.localeCompare(b.time));
  const svcNames=services.map(s=>s.name);

  const TABS=[
    {id:"dashboard",l:"Dashboard",i:Ic.dash},
    {id:"entries",  l:"Entradas",  i:Ic.entry},
    {id:"expenses", l:"Saídas",    i:Ic.exit},
    {id:"report",   l:"Relatório", i:Ic.report},
    {id:"agenda",   l:"Agenda",    i:Ic.cal},
    {id:"settings", l:"Configurações",i:Ic.settings},
  ];

  // ── Inline name edit for services ─────────────────────────────────────────
  const [editingName, setEditingName] = useState(null);
  const [nameVal, setNameVal] = useState("");

  return(
    <div style={{minHeight:"100vh",background:"#05020e",fontFamily:"'DM Sans',sans-serif",color:"#e8d8ff",display:"flex"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input,select,textarea{font-family:'DM Sans',sans-serif;color:#f0e6ff}
        button{transition:opacity .15s}button:hover{opacity:.82}
        input:focus,select:focus,textarea:focus{border-color:#7c3aed!important;outline:none}
        option{background:#0e0620;color:#f0e6ff}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#06020e}::-webkit-scrollbar-thumb{background:#2d1f42;border-radius:4px}
      `}</style>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside style={{width:"200px",minHeight:"100vh",background:"#070316",borderRight:"1px solid #130926",display:"flex",flexDirection:"column",padding:"1.5rem .875rem",flexShrink:0}}>
        <div style={{fontFamily:"'Playfair Display',serif",fontSize:"1.15rem",color:"#f0c8e8",lineHeight:1.25,marginBottom:".2rem"}}>Studio<br/>Binha Brito</div>
        <div style={{fontSize:".62rem",color:"#4a2d6a",letterSpacing:".12em",textTransform:"uppercase",marginBottom:"1.75rem"}}>Gestão</div>
        {TABS.map(t=>{
          const a=tab===t.id;
          return <button key={t.id} onClick={()=>setTab(t.id)} style={{display:"flex",alignItems:"center",gap:"8px",padding:"8px 12px",borderRadius:"10px",border:"none",cursor:"pointer",width:"100%",fontSize:".82rem",fontFamily:"'DM Sans',sans-serif",marginBottom:"2px",background:a?"linear-gradient(135deg,#6d28d9,#9d4ec4)":"transparent",color:a?"#fff":"#6a4a90",fontWeight:a?600:400,textAlign:"left"}}>{t.i}{t.l}</button>;
        })}
        <div style={{marginTop:"auto",borderTop:"1px solid #130926",paddingTop:".875rem"}}>
          {gIn
            ?<><div style={{fontSize:".68rem",color:"#10b981",marginBottom:"5px"}}>● Google Calendar</div><button style={{...BT("g"),fontSize:".72rem",padding:"5px 10px"}} onClick={signOut}>Desconectar</button></>
            :<button style={{...BT("g"),width:"100%",justifyContent:"center",fontSize:".75rem"}} onClick={signIn} disabled={!gapiReady}>{Ic.google} Conectar Google</button>
          }
          {gcMsg&&<div style={{fontSize:".68rem",color:"#a855f7",marginTop:"5px"}}>{gcMsg}</div>}
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <main style={{flex:1,padding:"1.75rem 2rem",overflowY:"auto"}}>

        {/* ══ DASHBOARD ═══════════════════════════════════════════════════ */}
        {tab==="dashboard"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.75rem"}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff"}}>Dashboard</h1>
            <span style={{fontSize:".8rem",color:"#4a3465"}}>{new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})}</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"1rem",marginBottom:"1.5rem"}}>
            {[
              {l:"Hoje – Entradas",v:fmt(kDay),c:"#a855f7"},
              {l:"Mês – Entradas", v:fmt(kMon), c:"#818cf8"},
              {l:"Mês – Saídas",   v:fmt(kMonX),c:"#f87171"},
              {l:"Resultado Mês",  v:fmt(kMon-kMonX),c:kMon-kMonX>=0?"#10b981":"#f87171"},
            ].map(k=>(
              <div key={k.l} style={CARD}>
                <div style={{fontSize:"1.35rem",fontFamily:"'Playfair Display',serif",fontWeight:700,color:k.c}}>{k.v}</div>
                <div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",letterSpacing:".05em",marginTop:"4px"}}>{k.l}</div>
              </div>
            ))}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:"1.25rem",marginBottom:"1.25rem"}}>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Últimos 7 dias – Entradas × Saídas</div>
              {(()=>{const maxV=Math.max(...last7.map(d=>Math.max(d.inc,d.exp)),1);return(<div>
                <div style={{display:"flex",gap:"8px",alignItems:"flex-end",height:"90px"}}>
                  {last7.map((d,i)=>(
                    <div key={i} style={{flex:1,display:"flex",gap:"2px",alignItems:"flex-end"}}>
                      <div style={{flex:1,borderRadius:"3px 3px 0 0",height:`${(d.inc/maxV)*82}px`,minHeight:d.inc>0?3:0,background:"linear-gradient(to top,#7c3aed,#c084fc)"}}/>
                      <div style={{flex:1,borderRadius:"3px 3px 0 0",height:`${(d.exp/maxV)*82}px`,minHeight:d.exp>0?3:0,background:"linear-gradient(to top,#be123c,#fb7185)"}}/>
                    </div>
                  ))}
                </div>
                <div style={{display:"flex",gap:"8px",marginTop:"5px"}}>{last7.map((d,i)=><div key={i} style={{flex:1,fontSize:".6rem",color:"#3d2550",textAlign:"center"}}>{d.l}</div>)}</div>
                <div style={{display:"flex",gap:"14px",marginTop:"8px",fontSize:".7rem"}}><span style={{color:"#c084fc"}}>■ Entradas</span><span style={{color:"#fb7185"}}>■ Saídas</span></div>
              </div>);})()}
            </div>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Serviços do Mês</div>
              {svcBreak.length===0&&<div style={{color:"#2d1f42",fontSize:".82rem"}}>Sem dados</div>}
              {svcBreak.map(([s,v])=>{const p=kMon>0?Math.round(v/kMon*100):0;return(
                <div key={s} style={{marginBottom:"10px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:".78rem",marginBottom:"3px"}}>
                    <span style={{color:"#c4a8e8"}}>{s}</span><span style={{color:"#a855f7",fontWeight:600}}>{p}%</span>
                  </div>
                  <div style={{height:"4px",borderRadius:"2px",background:"#160d2a"}}>
                    <div style={{height:"100%",borderRadius:"2px",width:`${p}%`,background:"linear-gradient(90deg,#7c3aed,#c084fc)"}}/>
                  </div>
                </div>
              );})}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.25rem"}}>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Últimas Entradas</div>
              {entries.slice(-6).reverse().map(e=>(
                <div key={e.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #100820",fontSize:".8rem"}}>
                  <span>{e.client} <span style={{color:"#3d2550"}}>·</span> <span style={{color:"#4a3465"}}>{e.service}</span></span>
                  <span style={{color:"#a855f7",fontWeight:700}}>{fmt(e.value)}</span>
                </div>
              ))}
            </div>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Últimas Saídas</div>
              {expenses.length===0&&<div style={{color:"#2d1f42",fontSize:".82rem"}}>Sem saídas</div>}
              {expenses.slice(-6).reverse().map(e=>(
                <div key={e.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #100820",fontSize:".8rem"}}>
                  <span>{e.description} <span style={{color:"#3d2550"}}>·</span> <span style={{color:"#4a3465"}}>{e.category}</span></span>
                  <span style={{color:"#f87171",fontWeight:700}}>{fmt(e.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </>}

        {/* ══ ENTRADAS ════════════════════════════════════════════════════ */}
        {tab==="entries"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem"}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff"}}>Entradas</h1>
            <button style={BT()} onClick={()=>{setEf({...EF0,service:svcNames[0]||""});setME(true);}}>{Ic.plus} Nova Entrada</button>
          </div>
          <div style={{display:"flex",gap:"1rem",marginBottom:"1.5rem"}}>
            {[{l:"Hoje",v:fmt(kDay),c:"#a855f7"},{l:"Mês",v:fmt(kMon),c:"#818cf8"},{l:"Qtd. Mês",v:monE.length,c:"#ec4899"}].map(k=>(
              <div key={k.l} style={{...CARD,flex:1,padding:"1rem"}}><div style={{fontSize:"1.1rem",fontWeight:700,color:k.c}}>{k.v}</div><div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",marginTop:"3px"}}>{k.l}</div></div>
            ))}
          </div>
          <div style={CARD}>
            <div style={{display:"grid",gridTemplateColumns:"95px 1fr 1.1fr 90px 110px 32px",gap:"12px",padding:"5px 12px",marginBottom:"4px"}}>
              {["Data","Cliente","Serviço","Valor","Pgto",""].map((h,i)=><span key={i} style={TH}>{h}</span>)}
            </div>
            {entries.slice().reverse().map(e=>(
              <div key={e.id} style={{display:"grid",gridTemplateColumns:"95px 1fr 1.1fr 90px 110px 32px",gap:"12px",padding:"9px 12px",borderBottom:"1px solid #0e0620",fontSize:".82rem",alignItems:"center"}}>
                <span style={{color:"#4a3465"}}>{fmtDF(e.date)}</span>
                <span style={{fontWeight:600}}>{e.client}</span>
                <span style={{color:"#9b7ec4"}}>{e.service}</span>
                <span style={{color:"#a855f7",fontWeight:700}}>{fmt(e.value)}</span>
                <span style={{fontSize:".72rem",color:"#10b981",background:"#10b98115",padding:"2px 8px",borderRadius:"20px",textAlign:"center"}}>{e.payment}</span>
                <button style={{background:"none",border:"none",cursor:"pointer",color:"#2d1f42",display:"flex"}} onClick={()=>setEntries(p=>p.filter(x=>x.id!==e.id))}>{Ic.trash}</button>
              </div>
            ))}
            {entries.length===0&&<div style={{color:"#2d1f42",padding:"1rem",fontSize:".82rem"}}>Nenhuma entrada.</div>}
          </div>
        </>}

        {/* ══ SAÍDAS ══════════════════════════════════════════════════════ */}
        {tab==="expenses"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem"}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff"}}>Saídas</h1>
            <button style={BT()} onClick={()=>{setXf(XF0);setMX(true);}}>{Ic.plus} Nova Saída</button>
          </div>
          <div style={{display:"flex",gap:"1rem",marginBottom:"1.5rem"}}>
            {[
              {l:"Hoje",v:fmt(expenses.filter(e=>e.date===T).reduce((s,e)=>s+e.value,0)),c:"#f87171"},
              {l:"Mês",v:fmt(kMonX),c:"#ef4444"},
              {l:"Qtd. Mês",v:monX.length,c:"#f59e0b"},
            ].map(k=>(
              <div key={k.l} style={{...CARD,flex:1,padding:"1rem"}}><div style={{fontSize:"1.1rem",fontWeight:700,color:k.c}}>{k.v}</div><div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",marginTop:"3px"}}>{k.l}</div></div>
            ))}
          </div>
          {catBreak.length>0&&<div style={{...CARD,marginBottom:"1.25rem"}}>
            <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Por Categoria – Mês</div>
            <div style={{display:"flex",gap:".75rem",flexWrap:"wrap"}}>
              {catBreak.map(([c,v])=>(
                <div key={c} style={{background:"#080412",border:"1px solid #160d2a",borderRadius:"10px",padding:"8px 14px"}}>
                  <div style={{color:"#f87171",fontWeight:700,fontSize:".9rem"}}>{fmt(v)}</div>
                  <div style={{color:"#4a3465",fontSize:".72rem",marginTop:"2px"}}>{c}</div>
                </div>
              ))}
            </div>
          </div>}
          <div style={CARD}>
            <div style={{display:"grid",gridTemplateColumns:"95px 1.2fr 1fr 90px 110px 32px",gap:"12px",padding:"5px 12px",marginBottom:"4px"}}>
              {["Data","Descrição","Categoria","Valor","Pgto",""].map((h,i)=><span key={i} style={TH}>{h}</span>)}
            </div>
            {expenses.slice().reverse().map(e=>(
              <div key={e.id} style={{display:"grid",gridTemplateColumns:"95px 1.2fr 1fr 90px 110px 32px",gap:"12px",padding:"9px 12px",borderBottom:"1px solid #0e0620",fontSize:".82rem",alignItems:"center"}}>
                <span style={{color:"#4a3465"}}>{fmtDF(e.date)}</span>
                <span style={{fontWeight:600}}>{e.description}</span>
                <span style={{color:"#9b7ec4"}}>{e.category}</span>
                <span style={{color:"#f87171",fontWeight:700}}>{fmt(e.value)}</span>
                <span style={{fontSize:".72rem",color:"#f59e0b",background:"#f59e0b15",padding:"2px 8px",borderRadius:"20px",textAlign:"center"}}>{e.payment}</span>
                <button style={{background:"none",border:"none",cursor:"pointer",color:"#2d1f42",display:"flex"}} onClick={()=>setExpenses(p=>p.filter(x=>x.id!==e.id))}>{Ic.trash}</button>
              </div>
            ))}
            {expenses.length===0&&<div style={{color:"#2d1f42",padding:"1rem",fontSize:".82rem"}}>Nenhuma saída.</div>}
          </div>
        </>}

        {/* ══ RELATÓRIO ═══════════════════════════════════════════════════ */}
        {tab==="report"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem",flexWrap:"wrap",gap:"1rem"}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff"}}>Relatório</h1>
            <div style={{display:"flex",gap:"6px",alignItems:"center",flexWrap:"wrap"}}>
              {[["day","Dia"],["week","Semana"],["month","Mês"]].map(([p,l])=>(
                <button key={p} onClick={()=>setRPeriod(p)} style={{...BT(rPeriod===p?"p":"g"),padding:"6px 13px",fontSize:".78rem"}}>{l}</button>
              ))}
              <input type="date" value={rRef} onChange={e=>setRRef(e.target.value)} style={{...IS,width:"145px",padding:"6px 11px",marginLeft:"4px"}}/>
            </div>
          </div>
          <div style={{fontSize:".82rem",color:"#4a3465",marginBottom:"1.5rem"}}>Período: <span style={{color:"#c4a8e8",fontWeight:600}}>{periodLabel}</span></div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"1rem",marginBottom:"1.5rem"}}>
            <div style={{...CARD,borderColor:"#2d1f42"}}>
              <div style={{fontSize:".68rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"6px"}}>Entradas</div>
              <div style={{fontSize:"1.5rem",fontFamily:"'Playfair Display',serif",color:"#a855f7",fontWeight:700}}>{fmt(rIn)}</div>
              <div style={{fontSize:".72rem",color:"#4a3465",marginTop:"4px"}}>{rE.length} lançamento(s)</div>
            </div>
            <div style={{...CARD,borderColor:"#3b1428"}}>
              <div style={{fontSize:".68rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"6px"}}>Saídas</div>
              <div style={{fontSize:"1.5rem",fontFamily:"'Playfair Display',serif",color:"#f87171",fontWeight:700}}>{fmt(rOut)}</div>
              <div style={{fontSize:".72rem",color:"#4a3465",marginTop:"4px"}}>{rX.length} lançamento(s)</div>
            </div>
            <div style={{...CARD,borderColor:rRes>=0?"#10b98140":"#f8717140"}}>
              <div style={{fontSize:".68rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"6px"}}>Resultado Líquido</div>
              <div style={{fontSize:"1.5rem",fontFamily:"'Playfair Display',serif",color:rRes>=0?"#10b981":"#f87171",fontWeight:700}}>{fmt(rRes)}</div>
              <div style={{fontSize:".72rem",color:rRes>=0?"#10b981":"#f87171",marginTop:"4px"}}>{rRes>=0?"✓ Positivo":"✗ Negativo"}</div>
            </div>
          </div>
          {(rIn>0||rOut>0)&&(()=>{const total=rIn+rOut||1;const pIn=Math.round(rIn/total*100);return(
            <div style={{...CARD,marginBottom:"1.5rem"}}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Proporção Entradas × Saídas</div>
              <div style={{height:"12px",borderRadius:"6px",overflow:"hidden",display:"flex"}}>
                <div style={{width:`${pIn}%`,background:"linear-gradient(90deg,#7c3aed,#c084fc)",transition:"width .5s"}}/>
                <div style={{flex:1,background:"linear-gradient(90deg,#be123c,#fb7185)"}}/>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:"8px",fontSize:".75rem"}}>
                <span style={{color:"#c084fc"}}>Entradas {pIn}%</span><span style={{color:"#fb7185"}}>Saídas {100-pIn}%</span>
              </div>
            </div>
          );})()}
          {rPeriod==="month"&&(()=>{
            const wm={};
            [...rE.map(e=>({...e,type:"in"})),...rX.map(e=>({...e,type:"out"}))].forEach(e=>{
              const ws=weekStart(e.date);if(!wm[ws])wm[ws]={ws,we:weekEnd(e.date),in:0,out:0};
              if(e.type==="in")wm[ws].in+=e.value;else wm[ws].out+=e.value;
            });
            const weeks=Object.values(wm).sort((a,b)=>a.ws.localeCompare(b.ws));
            if(!weeks.length)return null;
            return(
              <div style={{...CARD,marginBottom:"1.5rem"}}>
                <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Resumo por Semana</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 100px 100px 100px",gap:"10px",padding:"4px 10px",marginBottom:"4px"}}>
                  {["Semana","Entradas","Saídas","Resultado"].map((h,i)=><span key={i} style={TH}>{h}</span>)}
                </div>
                {weeks.map(w=>(
                  <div key={w.ws} style={{display:"grid",gridTemplateColumns:"1fr 100px 100px 100px",gap:"10px",padding:"8px 10px",borderBottom:"1px solid #0e0620",fontSize:".8rem",alignItems:"center"}}>
                    <span style={{color:"#6a4a90"}}>{fmtDF(w.ws)} – {fmtDF(w.we)}</span>
                    <span style={{color:"#a855f7",fontWeight:600}}>{fmt(w.in)}</span>
                    <span style={{color:"#f87171",fontWeight:600}}>{fmt(w.out)}</span>
                    <span style={{color:w.in-w.out>=0?"#10b981":"#f87171",fontWeight:700}}>{fmt(w.in-w.out)}</span>
                  </div>
                ))}
              </div>
            );
          })()}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.25rem"}}>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Entradas do Período</div>
              {rE.length===0&&<div style={{color:"#2d1f42",fontSize:".82rem"}}>Sem entradas</div>}
              {rE.map(e=>(
                <div key={e.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #0e0620",fontSize:".78rem"}}>
                  <div><div style={{color:"#c4a8e8"}}>{e.client}</div><div style={{color:"#3d2550",fontSize:".7rem"}}>{fmtDF(e.date)} · {e.service}</div></div>
                  <span style={{color:"#a855f7",fontWeight:700}}>{fmt(e.value)}</span>
                </div>
              ))}
            </div>
            <div style={CARD}>
              <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1rem"}}>Saídas do Período</div>
              {rX.length===0&&<div style={{color:"#2d1f42",fontSize:".82rem"}}>Sem saídas</div>}
              {rX.map(e=>(
                <div key={e.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #0e0620",fontSize:".78rem"}}>
                  <div><div style={{color:"#c4a8e8"}}>{e.description}</div><div style={{color:"#3d2550",fontSize:".7rem"}}>{fmtDF(e.date)} · {e.category}</div></div>
                  <span style={{color:"#f87171",fontWeight:700}}>{fmt(e.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </>}

        {/* ══ AGENDA ══════════════════════════════════════════════════════ */}
        {tab==="agenda"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem"}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff"}}>Agenda</h1>
            <button style={BT()} onClick={()=>{setAf({...AF0,service:svcNames[0]||""});setMA(true);}}>{Ic.plus} Novo Agendamento</button>
          </div>
          {!gIn&&<div style={{display:"flex",alignItems:"center",gap:"10px",background:"#0c0818",border:"1px solid #160d2a",borderRadius:"12px",padding:"10px 16px",marginBottom:"1.25rem",fontSize:".82rem"}}>
            {Ic.google}<span style={{color:"#6a4a90"}}>Conecte o Google Calendar para sincronizar agendamentos.</span>
            <button style={{...BT("g"),marginLeft:"auto",padding:"5px 12px",fontSize:".75rem"}} onClick={signIn} disabled={!gapiReady}>Conectar</button>
          </div>}
          <div style={{display:"flex",alignItems:"center",gap:"12px",marginBottom:"1.5rem"}}>
            <input type="date" value={agDate} onChange={e=>setAgDate(e.target.value)} style={{...IS,width:"155px"}}/>
            <span style={{fontSize:".82rem",color:"#4a3465"}}>{filteredA.length} agendamento(s)</span>
          </div>
          <div style={CARD}>
            <div style={{display:"grid",gridTemplateColumns:"70px 1fr 1.4fr 120px 36px",gap:"12px",padding:"5px 12px",marginBottom:"4px"}}>
              {["Hora","Cliente","Serviço","Status",""].map((h,i)=><span key={i} style={TH}>{h}</span>)}
            </div>
            {filteredA.map(a=>(
              <div key={a.id} style={{display:"grid",gridTemplateColumns:"70px 1fr 1.4fr 120px 36px",gap:"12px",padding:"9px 12px",borderBottom:"1px solid #0e0620",fontSize:".82rem",alignItems:"center"}}>
                <span style={{fontFamily:"monospace",fontWeight:700,color:"#c4a8e8"}}>{a.time}</span>
                <span style={{fontWeight:600}}>{a.client}</span>
                <span style={{color:"#9b7ec4"}}>{a.service}</span>
                <select value={a.status} onChange={e=>setAppts(p=>p.map(x=>x.id===a.id?{...x,status:e.target.value}:x))}
                  style={{background:"#080412",border:"1px solid #160d2a",borderRadius:"8px",padding:"3px 8px",color:STATUS_C[a.status],fontSize:".75rem",cursor:"pointer"}}>
                  {Object.keys(STATUS_C).map(s=><option key={s}>{s}</option>)}
                </select>
                <button style={{background:"none",border:"none",cursor:"pointer",color:"#2d1f42",display:"flex"}} onClick={()=>setAppts(p=>p.filter(x=>x.id!==a.id))}>{Ic.trash}</button>
              </div>
            ))}
            {filteredA.length===0&&<div style={{color:"#2d1f42",padding:"1rem",fontSize:".82rem"}}>Sem agendamentos para esta data.</div>}
          </div>
        </>}

        {/* ══ CONFIGURAÇÕES ═══════════════════════════════════════════════ */}
        {tab==="settings"&&<>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.75rem"}}>
            <div>
              <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"1.5rem",color:"#f0e6ff",marginBottom:".25rem"}}>Configurações</h1>
              <p style={{fontSize:".82rem",color:"#4a3465"}}>Gerencie seus serviços, preços e categorias</p>
            </div>
            <button style={BT()} onClick={()=>{setSf(SF0);setMSvc(true);}}>{Ic.plus} Novo Serviço</button>
          </div>

          {/* Stats row */}
          <div style={{display:"flex",gap:"1rem",marginBottom:"1.75rem"}}>
            <div style={{...CARD,flex:1,padding:"1rem"}}>
              <div style={{fontSize:"1.3rem",fontWeight:700,color:"#a855f7"}}>{services.length}</div>
              <div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",marginTop:"3px"}}>Serviços cadastrados</div>
            </div>
            <div style={{...CARD,flex:1,padding:"1rem"}}>
              <div style={{fontSize:"1.3rem",fontWeight:700,color:"#818cf8"}}>{fmt(services.reduce((s,x)=>s+x.price,0)/services.length||0)}</div>
              <div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",marginTop:"3px"}}>Ticket médio dos serviços</div>
            </div>
            <div style={{...CARD,flex:1,padding:"1rem"}}>
              <div style={{fontSize:"1.3rem",fontWeight:700,color:"#10b981"}}>{fmt(Math.max(...services.map(s=>s.price)))}</div>
              <div style={{fontSize:".68rem",color:"#4a3465",textTransform:"uppercase",marginTop:"3px"}}>Serviço mais caro</div>
            </div>
          </div>

          {/* Services table */}
          <div style={CARD}>
            <div style={{fontSize:".72rem",color:"#6a4a90",textTransform:"uppercase",letterSpacing:".06em",marginBottom:"1.25rem"}}>Serviços & Preços</div>

            <div style={{display:"grid",gridTemplateColumns:"1fr 220px 160px",gap:"16px",padding:"6px 14px",marginBottom:"6px"}}>
              {["Nome do Serviço","Preço Padrão","Ações"].map((h,i)=><span key={i} style={TH}>{h}</span>)}
            </div>

            {services.map((svc,idx)=>(
              <div key={svc.id} style={{display:"grid",gridTemplateColumns:"1fr 220px 160px",gap:"16px",padding:"12px 14px",borderRadius:"10px",borderBottom:"1px solid #0e0620",alignItems:"center",background:idx%2===0?"transparent":"#08041200"}}>

                {/* Name – inline editable */}
                <div>
                  {editingName===svc.id
                    ?<div style={{display:"flex",alignItems:"center",gap:"6px"}}>
                        <input value={nameVal} onChange={e=>setNameVal(e.target.value)}
                          onKeyDown={e=>{if(e.key==="Enter"){updateServiceName(svc.id,nameVal.trim());setEditingName(null);}if(e.key==="Escape")setEditingName(null);}}
                          style={{...IS,padding:"5px 10px"}} autoFocus/>
                        <button onClick={()=>{updateServiceName(svc.id,nameVal.trim());setEditingName(null);}}
                          style={{background:"#10b98120",border:"1px solid #10b98150",borderRadius:"6px",padding:"4px 8px",cursor:"pointer",color:"#10b981",display:"flex"}}>{Ic.check}</button>
                        <button onClick={()=>setEditingName(null)}
                          style={{background:"#1a0810",border:"1px solid #3b1428",borderRadius:"6px",padding:"4px 8px",cursor:"pointer",color:"#f87171",display:"flex"}}>{Ic.close}</button>
                      </div>
                    :<div style={{display:"flex",alignItems:"center",gap:"8px"}}>
                        <span style={{fontWeight:600,color:"#e8d8ff"}}>{svc.name}</span>
                        <button onClick={()=>{setEditingName(svc.id);setNameVal(svc.name);}}
                          style={{background:"none",border:"none",cursor:"pointer",color:"#3d2550",display:"flex",padding:"2px"}}>{Ic.edit}</button>
                      </div>
                  }
                </div>

                {/* Price – inline editable */}
                <InlineEdit value={svc.price} onSave={(v)=>updateServicePrice(svc.id,v)}/>

                {/* Delete */}
                <div>
                  {deleteConfirm===svc.id
                    ?<div style={{display:"flex",alignItems:"center",gap:"6px"}}>
                        <span style={{fontSize:".75rem",color:"#f87171"}}>Confirmar?</span>
                        <button onClick={()=>deleteService(svc.id)}
                          style={{background:"#3b1428",border:"1px solid #5a1a2a",borderRadius:"7px",padding:"4px 10px",cursor:"pointer",color:"#f87171",fontSize:".75rem",fontWeight:600}}>Sim</button>
                        <button onClick={()=>setDeleteConfirm(null)}
                          style={{background:"#1a0f28",border:"1px solid #2a1a3a",borderRadius:"7px",padding:"4px 10px",cursor:"pointer",color:"#8a6ab0",fontSize:".75rem"}}>Não</button>
                      </div>
                    :<button onClick={()=>setDeleteConfirm(svc.id)} style={{...BT("r"),padding:"5px 13px",fontSize:".78rem"}}>{Ic.trash} Remover</button>
                  }
                </div>
              </div>
            ))}

            {services.length===0&&(
              <div style={{textAlign:"center",padding:"2rem",color:"#2d1f42"}}>
                <div style={{fontSize:"2rem",marginBottom:".5rem"}}>✦</div>
                <div style={{fontSize:".85rem"}}>Nenhum serviço cadastrado.</div>
                <button style={{...BT(),marginTop:"1rem"}} onClick={()=>{setSf(SF0);setMSvc(true);}}>{Ic.plus} Adicionar primeiro serviço</button>
              </div>
            )}
          </div>

          {/* Tip box */}
          <div style={{background:"#0a0418",border:"1px solid #2a1a3a",borderRadius:"12px",padding:"1rem 1.25rem",marginTop:"1.25rem",fontSize:".8rem",color:"#6a4a90",lineHeight:1.6}}>
            <span style={{color:"#a855f7",fontWeight:600}}>💡 Dicas: </span>
            Clique no <span style={{color:"#c4a8e8"}}>ícone de lápis</span> para editar o nome. Clique no <span style={{color:"#a855f7"}}>valor</span> para editar o preço diretamente. 
            Ao lançar uma entrada, o preço padrão do serviço é preenchido automaticamente — você pode ajustar se precisar.
          </div>
        </>}
      </main>

      {/* ══ MODAL ENTRADA ═══════════════════════════════════════════════════ */}
      {mE&&<Modal title="Nova Entrada" onClose={()=>setME(false)}>
        <Field label="Data"><input type="date" style={IS} value={ef.date} onChange={e=>setEf(p=>({...p,date:e.target.value}))}/></Field>
        <Field label="Cliente"><input style={IS} placeholder="Nome da cliente" value={ef.client} onChange={e=>setEf(p=>({...p,client:e.target.value}))}/></Field>
        <Field label="Serviço">
          <select style={IS} value={ef.service} onChange={e=>{
            const svc=services.find(s=>s.name===e.target.value);
            setEf(p=>({...p,service:e.target.value,value:svc?svc.price:p.value,_priceManual:false}));
          }}>
            {services.map(s=><option key={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem"}}>
          <Field label="Valor (R$)">
            <input type="number" style={IS} placeholder="0,00" value={ef.value}
              onChange={e=>setEf(p=>({...p,value:e.target.value,_priceManual:true}))}/>
          </Field>
          <Field label="Pagamento"><select style={IS} value={ef.payment} onChange={e=>setEf(p=>({...p,payment:e.target.value}))}>{PAYMENTS.map(p=><option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Observações"><textarea style={{...IS,resize:"vertical",minHeight:"60px"}} placeholder="Opcional..." value={ef.notes} onChange={e=>setEf(p=>({...p,notes:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
          <button style={BT("g")} onClick={()=>setME(false)}>Cancelar</button>
          <button style={BT()} onClick={saveEntry}>Salvar Entrada</button>
        </div>
      </Modal>}

      {/* ══ MODAL SAÍDA ═════════════════════════════════════════════════════ */}
      {mX&&<Modal title="Nova Saída" onClose={()=>setMX(false)}>
        <Field label="Data"><input type="date" style={IS} value={xf.date} onChange={e=>setXf(p=>({...p,date:e.target.value}))}/></Field>
        <Field label="Descrição"><input style={IS} placeholder="Ex: Aluguel, henna, curso..." value={xf.description} onChange={e=>setXf(p=>({...p,description:e.target.value}))}/></Field>
        <Field label="Categoria"><select style={IS} value={xf.category} onChange={e=>setXf(p=>({...p,category:e.target.value}))}>{EXPENSE_CATS.map(c=><option key={c}>{c}</option>)}</select></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem"}}>
          <Field label="Valor (R$)"><input type="number" style={IS} placeholder="0,00" value={xf.value} onChange={e=>setXf(p=>({...p,value:e.target.value}))}/></Field>
          <Field label="Pagamento"><select style={IS} value={xf.payment} onChange={e=>setXf(p=>({...p,payment:e.target.value}))}>{PAYMENTS.map(p=><option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Observações"><textarea style={{...IS,resize:"vertical",minHeight:"60px"}} placeholder="Opcional..." value={xf.notes} onChange={e=>setXf(p=>({...p,notes:e.target.value}))}/></Field>
        <div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
          <button style={BT("g")} onClick={()=>setMX(false)}>Cancelar</button>
          <button style={BT()} onClick={saveExpense}>Salvar Saída</button>
        </div>
      </Modal>}

      {/* ══ MODAL AGENDAMENTO ═══════════════════════════════════════════════ */}
      {mA&&<Modal title="Novo Agendamento" onClose={()=>setMA(false)}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem"}}>
          <Field label="Data"><input type="date" style={IS} value={af.date} onChange={e=>setAf(p=>({...p,date:e.target.value}))}/></Field>
          <Field label="Horário"><input type="time" style={IS} value={af.time} onChange={e=>setAf(p=>({...p,time:e.target.value}))}/></Field>
        </div>
        <Field label="Cliente"><input style={IS} placeholder="Nome da cliente" value={af.client} onChange={e=>setAf(p=>({...p,client:e.target.value}))}/></Field>
        <Field label="Serviço"><select style={IS} value={af.service} onChange={e=>setAf(p=>({...p,service:e.target.value}))}>{services.map(s=><option key={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Status"><select style={IS} value={af.status} onChange={e=>setAf(p=>({...p,status:e.target.value}))}>{Object.keys(STATUS_C).map(s=><option key={s}>{s}</option>)}</select></Field>
        {gIn&&<div style={{fontSize:".72rem",color:"#10b981",marginBottom:"1rem"}}>✓ Será sincronizado com o Google Calendar</div>}
        <div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
          <button style={BT("g")} onClick={()=>setMA(false)}>Cancelar</button>
          <button style={BT()} onClick={saveAppt}>Agendar</button>
        </div>
      </Modal>}

      {/* ══ MODAL NOVO SERVIÇO ══════════════════════════════════════════════ */}
      {mSvc&&<Modal title="Novo Serviço" onClose={()=>setMSvc(false)}>
        <div style={{background:"#080412",border:"1px solid #1a0f28",borderRadius:"10px",padding:"1rem",marginBottom:"1.25rem",fontSize:".8rem",color:"#6a4a90",lineHeight:1.6}}>
          O preço cadastrado aqui é o <strong style={{color:"#a855f7"}}>preço padrão</strong> — ao selecionar o serviço em uma entrada, ele será preenchido automaticamente. Você pode ajustar o valor na hora do lançamento.
        </div>
        <Field label="Nome do Serviço">
          <input style={IS} placeholder="Ex: Design Premium, Sobrancelha Masculina..." value={sf.name} onChange={e=>setSf(p=>({...p,name:e.target.value}))}/>
        </Field>
        <Field label="Preço Padrão (R$)">
          <input type="number" style={IS} placeholder="0,00" value={sf.price} onChange={e=>setSf(p=>({...p,price:e.target.value}))}/>
        </Field>
        <div style={{display:"flex",gap:"8px",justifyContent:"flex-end",marginTop:".5rem"}}>
          <button style={BT("g")} onClick={()=>setMSvc(false)}>Cancelar</button>
          <button style={BT()} onClick={addService}>{Ic.plus} Adicionar Serviço</button>
        </div>
      </Modal>}
    </div>
  );
}
