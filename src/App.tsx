
import { useState, useEffect, useRef, useCallback } from "react";

// ═══ TOKENS ═══════════════════════════════════════════════════
const G="#2d7d46",GL="#e8f5ee",BG="#f2f4f3",CARD="#fff",
      BORDER="#e0e8e3",SUB="#6b7a72",ORANGE="#e07b2a",
      BLUE="#1565C0",PURPLE="#6c3eb5",TEXT="#1a1a1a",
      WA="#25D366",SOIL="#5d4037",RED="#c0392b",GOLD="#f5a623",
      TEAL="#00838f";

// ═══ STORAGE (Claude artifact shared / localStorage fallback) ══
const KEYS={tratoristas:"tnh-tratoristas-v1",produtores:"tnh-produtores-v1",pedidos:"tnh-pedidos-v1"};

async function dbGet(key){
  try{
    if(window.storage){const r=await window.storage.get(key,true);return r?JSON.parse(r.value):[];}
  }catch(e){}
  try{const v=localStorage.getItem(key);return v?JSON.parse(v):[];}catch(e){}
  return [];
}
async function dbSet(key,data){
  try{if(window.storage){await window.storage.set(key,JSON.stringify(data),true);return;}}catch(e){}
  try{localStorage.setItem(key,JSON.stringify(data));}catch(e){}
}
async function dbClear(){
  for(const k of Object.values(KEYS)){
    try{if(window.storage)await window.storage.delete(k,true);}catch(e){}
    try{localStorage.removeItem(k);}catch(e){}
  }
}

// ═══ DADOS FIXOS (catálogos — sem dados fictícios) ════════════
const UFS=["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];
const CATALOGO=[
  {id:"rocagem",    nome:"Roçagem",          icon:"✂️",cor:"#558b2f",bg:"#f1f8e9",desc:"Limpeza de pasto e área",      base:60},
  {id:"aracao_roma",nome:"Aração Grade Roma", icon:"🔄",cor:"#795548",bg:"#efebe9",desc:"Aração pesada com grade Roma",  base:100},
  {id:"aracao",     nome:"Aração",            icon:"🌱",cor:"#2e7d32",bg:"#e8f5e9",desc:"Preparo primário do solo",      base:80},
  {id:"gradagem",   nome:"Gradagem",          icon:"〰️",cor:"#1565c0",bg:"#e3f2fd",desc:"Destorroamento e nivelamento",  base:60},
  {id:"sulco",      nome:"Sulco de Plantio",  icon:"〽️",cor:"#6a1b9a",bg:"#f3e5f5",desc:"Abertura de sulcos",            base:70},
  {id:"terraplan",  nome:"Terraplanagem",     icon:"🏔️",cor:"#e65100",bg:"#fff3e0",desc:"Nivelamento de terreno",        base:100},
  {id:"plantio",    nome:"Plantio",           icon:"🌾",cor:"#388e3c",bg:"#e8f5e9",desc:"Plantio mecanizado de grãos",   base:70},
  {id:"pulveriz",   nome:"Pulverização",      icon:"💧",cor:"#0277bd",bg:"#e1f5fe",desc:"Aplicação de defensivos",       base:80},
  {id:"subsolag",   nome:"Subsolagem",        icon:"⛏️",cor:"#4e342e",bg:"#efebe9",desc:"Descompactação profunda",       base:90},
  {id:"calagem",    nome:"Calagem",           icon:"⬜",cor:"#546e7a",bg:"#eceff1",desc:"Aplicação de calcário",         base:70},
  {id:"adubacao",   nome:"Adubação",          icon:"🧪",cor:"#00838f",bg:"#e0f7fa",desc:"Aplicação de fertilizantes",   base:75},
  {id:"colheita",   nome:"Colheita",          icon:"🌽",cor:"#f57f17",bg:"#fffde7",desc:"Colheita mecanizada",           base:120},
];
const MARCAS=[
  {id:"jd",nome:"John Deere",cor:"#367C2B",bg:"#e8f5e9",logo:"🟢"},
  {id:"mf",nome:"Massey Ferguson",cor:"#c62828",bg:"#ffebee",logo:"🔴"},
  {id:"nh",nome:"New Holland",cor:"#1565c0",bg:"#e3f2fd",logo:"🔵"},
  {id:"val",nome:"Valtra",cor:"#c62828",bg:"#ffebee",logo:"🔴"},
  {id:"cas",nome:"Case IH",cor:"#b71c1c",bg:"#ffebee",logo:"🔴"},
  {id:"agr",nome:"Agrale",cor:"#e65100",bg:"#fff3e0",logo:"🟠"},
  {id:"dtf",nome:"Deutz-Fahr",cor:"#558b2f",bg:"#f1f8e9",logo:"🟢"},
  {id:"kub",nome:"Kubota",cor:"#c62828",bg:"#ffebee",logo:"🔴"},
  {id:"fen",nome:"Fendt",cor:"#558b2f",bg:"#f1f8e9",logo:"🟢"},
  {id:"out",nome:"Outro",cor:SUB,bg:BG,logo:"⚙️"},
];
const IMPLEMENTOS=[
  {id:"ga",nome:"Grade Aradora",icon:"⚙️"},{id:"gn",nome:"Grade Niveladora",icon:"〰️"},
  {id:"gr",nome:"Grade Roma",icon:"🔄"},{id:"pl",nome:"Plantadeira",icon:"🌱"},
  {id:"sa",nome:"Semeadora",icon:"🌾"},{id:"pul",nome:"Pulverizador",icon:"💧"},
  {id:"sub",nome:"Subsolador",icon:"⛏️"},{id:"ad",nome:"Arado de Disco",icon:"🔄"},
  {id:"ro",nome:"Roçadeira",icon:"✂️"},{id:"ter",nome:"Terraplanador",icon:"🏔️"},
  {id:"sul",nome:"Sulcador",icon:"〽️"},{id:"cal",nome:"Calcareadeira",icon:"⬜"},
];
const CULTURAS=["Soja","Milho","Algodão","Feijão","Sorgo","Trigo","Pastagem","Cana","Mandioca","Outra"];
const DIAS=["Seg, 4 Ago","Ter, 5 Ago","Qua, 6 Ago","Qui, 7 Ago","Sex, 8 Ago"];
const HORAS=["7:00","8:00","9:00","10:00","11:00","13:00","14:00","15:00"];
const STATUS_FLOW=[
  {id:"aguardando",label:"Aguardando confirmação",icon:"⏳",cor:ORANGE,desc:"O tratorista ainda não respondeu"},
  {id:"confirmado", label:"Confirmado!",           icon:"✅",cor:G,     desc:"O tratorista aceitou o serviço"},
  {id:"andamento",  label:"Em andamento",          icon:"🚜",cor:BLUE,  desc:"Serviço sendo executado"},
  {id:"concluido",  label:"Serviço concluído",     icon:"🎉",cor:PURPLE,desc:"Tudo pronto! Avalie o serviço"},
];
// Posições no mapa — até 8 tratoristas
const MAPA_POSICOES=[[190,120],[110,180],[285,90],[300,210],[80,130],[240,170],[155,60],[320,150]];

// ═══ UTILS ════════════════════════════════════════════════════
const masks={
  cpf:  v=>v.replace(/\D/g,"").slice(0,11).replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d{1,2})$/,"$1-$2"),
  fone: v=>v.replace(/\D/g,"").slice(0,11).replace(/(\d{2})(\d)/,"($1) $2").replace(/(\d{5})(\d)/,"$1-$2"),
  ano:  v=>v.replace(/\D/g,"").slice(0,4),
};
const uid=()=>Math.random().toString(36).slice(2,10);
const initials=nome=>nome.trim().split(" ").slice(0,2).map(p=>p[0]).join("").toUpperCase()||"?";
const CORES_AVATAR=["#2d7d46","#1565c0","#6a1b9a","#e65100","#795548","#00838f","#c62828","#558b2f"];
const corAvatar=idx=>CORES_AVATAR[idx%CORES_AVATAR.length];

// ═══ SHARED UI ════════════════════════════════════════════════
const TractorSVG=({size=36,color=G})=>(
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <circle cx="20" cy="46" r="10" stroke={color} strokeWidth="4" fill="none"/>
    <circle cx="20" cy="46" r="3" fill={color}/>
    <circle cx="48" cy="50" r="7" stroke={color} strokeWidth="3.5" fill="none"/>
    <circle cx="48" cy="50" r="2.5" fill={color}/>
    <path d="M12 36L12 26L26 20L42 20L42 44L28 44" stroke={color} strokeWidth="3.5" strokeLinejoin="round" fill="none"/>
    <path d="M26 20L26 36L42 36" stroke={color} strokeWidth="3" fill="none"/>
    <rect x="28" y="22" width="12" height="10" rx="2" fill={color} opacity="0.2"/>
    <path d="M12 36L42 36" stroke={color} strokeWidth="3"/>
    <path d="M42 28L50 28L56 34L56 44L55 44" stroke={color} strokeWidth="3.5" strokeLinejoin="round" fill="none"/>
  </svg>
);
const StarSVG=({filled,size=14,onClick})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled?GOLD:"none"} stroke={filled?GOLD:"#ccc"} strokeWidth="1.5" style={{cursor:onClick?"pointer":"default"}} onClick={onClick}>
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);
const Stars=({val=5,size=12})=><span style={{display:"inline-flex",gap:1}}>{[1,2,3,4,5].map(i=><StarSVG key={i} size={size} filled={i<=Math.round(val)}/>)}</span>;
const Inp=({label,value,onChange,type="text",placeholder,msk,err})=>(
  <div style={{marginBottom:13}}>
    <div style={{fontSize:12,color:err?RED:SUB,marginBottom:5,fontWeight:600}}>{label}{err?` — ${err}`:""}</div>
    <input type={type} value={value} placeholder={placeholder} onChange={e=>onChange(msk?msk(e.target.value):e.target.value)}
      style={{width:"100%",boxSizing:"border-box",padding:"12px 13px",borderRadius:12,border:`1.5px solid ${err?RED:BORDER}`,fontSize:14,outline:"none",fontFamily:"inherit",color:TEXT,background:BG}}/>
  </div>
);
const Sel=({label,value,onChange,options})=>(
  <div style={{marginBottom:13}}>
    <div style={{fontSize:12,color:SUB,marginBottom:5,fontWeight:600}}>{label}</div>
    <select value={value} onChange={e=>onChange(e.target.value)} style={{width:"100%",padding:"12px 13px",borderRadius:12,border:`1.5px solid ${BORDER}`,fontSize:14,outline:"none",fontFamily:"inherit",color:value?TEXT:SUB,background:BG,appearance:"none"}}>
      <option value="">Selecione...</option>
      {options.map(o=><option key={o} value={o}>{o}</option>)}
    </select>
  </div>
);
const Btn=({label,onClick,outline,disabled,color,icon,small})=>(
  <button onClick={onClick} disabled={disabled} style={{width:"100%",padding:small?"10px":"13px",borderRadius:13,border:outline?`2px solid ${color||G}`:"none",background:disabled?"#ddd":outline?"transparent":(color||G),color:disabled?"#aaa":outline?(color||G):"white",fontSize:small?12:14,fontWeight:700,cursor:disabled?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:7,fontFamily:"inherit"}}>
    {icon}{label}
  </button>
);
const Hdr=({title,onBack,right,bg})=>(
  <div style={{background:bg||G,padding:"15px 18px 13px",display:"flex",alignItems:"center",gap:11,flexShrink:0}}>
    {onBack&&<button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,lineHeight:1}}>‹</button>}
    <span style={{color:"white",fontWeight:700,fontSize:17,flex:1}}>{title}</span>
    {right}
  </div>
);
const ProgSteps=({steps,current,cor})=>(
  <div style={{padding:"10px 18px 6px",background:CARD,flexShrink:0}}>
    <div style={{display:"flex",alignItems:"center",gap:4}}>
      {steps.map((s,i)=>(
        <div key={i} style={{display:"flex",alignItems:"center",flex:i<steps.length-1?1:0,gap:4}}>
          <div style={{width:26,height:26,borderRadius:13,flexShrink:0,background:i<current?(cor||G):i===current?(cor||G):BORDER,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:11,fontWeight:800,transition:"all .3s"}}>
            {i<current?"✓":i+1}
          </div>
          {i<steps.length-1&&<div style={{flex:1,height:3,borderRadius:2,background:i<current?(cor||G):BORDER,transition:"background .3s"}}/>}
        </div>
      ))}
    </div>
    <div style={{fontSize:11,color:cor||G,fontWeight:700,marginTop:5}}>{steps[current]} — {current+1}/{steps.length}</div>
  </div>
);
const HintBox=({text})=>(
  <div style={{background:"#fff8e1",borderRadius:11,padding:"9px 12px",marginBottom:15,border:"1px solid #ffe082",fontSize:12,color:SOIL,display:"flex",gap:7}}>
    <span style={{flexShrink:0}}>🌾</span><span>{text}</span>
  </div>
);
// Loading spinner
const Loading=({msg="Carregando..."})=>(
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",gap:16,color:SUB}}>
    <div style={{width:48,height:48,borderRadius:24,border:`4px solid ${GL}`,borderTop:`4px solid ${G}`,animation:"spin 1s linear infinite"}}/>
    <div style={{fontSize:13}}>{msg}</div>
  </div>
);

// ═══ SPLASH ═══════════════════════════════════════════════════
const SplashScreen=({onNext})=>(
  <div style={{display:"flex",flexDirection:"column",height:"100%",background:`linear-gradient(170deg,#1a4d2e 0%,${G} 55%,#5a9e6f 100%)`,alignItems:"center",justifyContent:"space-between",padding:"56px 28px 44px",position:"relative",overflow:"hidden"}}>
    <div style={{position:"absolute",top:-40,right:-40,width:200,height:200,borderRadius:"50%",background:"rgba(255,255,255,.05)"}}/>
    <div style={{textAlign:"center"}}>
      <div style={{width:96,height:96,borderRadius:28,background:"rgba(255,255,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 18px",boxShadow:"0 8px 32px rgba(0,0,0,.2)"}}>
        <TractorSVG size={58} color="white"/>
      </div>
      <div style={{color:"white",fontSize:30,fontWeight:900,letterSpacing:-1,lineHeight:1.1}}>Trator<br/><span style={{color:"#a8e6bb"}}>na Hora</span></div>
      <div style={{color:"rgba(255,255,255,.7)",fontSize:13,marginTop:9,lineHeight:1.6}}>Conectando produtores rurais<br/>com tratoristas da região</div>
      <div style={{display:"flex",gap:8,justifyContent:"center",marginTop:14,flexWrap:"wrap"}}>
        {["📋 12 serviços","📍 Mapa","💬 WhatsApp","⭐ Avaliações"].map(t=>(
          <span key={t} style={{background:"rgba(255,255,255,.15)",borderRadius:20,padding:"4px 12px",fontSize:11,color:"white",fontWeight:600}}>{t}</span>
        ))}
      </div>
    </div>
    <svg viewBox="0 0 300 100" width="100%" style={{maxWidth:300,margin:"16px 0"}}>
      <rect x="0" y="75" width="300" height="25" fill="rgba(0,0,0,.15)" rx="4"/>
      {[0,1,2,3,4,5,6].map(i=><ellipse key={i} cx={20+i*40} cy={75} rx={14} ry={3} fill="rgba(0,0,0,.1)"/>)}
      <g transform="translate(30,45)"><rect x="0" y="10" width="48" height="22" rx="4" fill="rgba(255,255,255,.2)"/><rect x="9" y="4" width="23" height="16" rx="3" fill="rgba(255,255,255,.15)"/><circle cx="9" cy="32" r="9" fill="rgba(255,255,255,.2)" stroke="rgba(255,255,255,.4)" strokeWidth="2"/><circle cx="38" cy="34" r="7" fill="rgba(255,255,255,.2)" stroke="rgba(255,255,255,.4)" strokeWidth="2"/></g>
      {[90,130,170,210,250].map(x=><g key={x}><line x1={x} y1={75} x2={x} y2={58} stroke="rgba(168,230,187,.7)" strokeWidth="2"/><ellipse cx={x-5} cy={64} rx={7} ry={3} fill="rgba(168,230,187,.5)" transform={`rotate(-30,${x-5},64)`}/><ellipse cx={x+5} cy={64} rx={7} ry={3} fill="rgba(168,230,187,.5)" transform={`rotate(30,${x+5},64)`}/></g>)}
    </svg>
    <div style={{width:"100%"}}>
      <Btn label="Primeiro acesso" icon="🌱" onClick={()=>onNext("tipo")}/>
      <div style={{textAlign:"center",marginTop:13}}>
        <span style={{color:"rgba(255,255,255,.7)",fontSize:13}}>Já tem conta? </span>
        <span onClick={()=>onNext("login")} style={{color:"#a8e6bb",fontWeight:700,fontSize:13,cursor:"pointer"}}>Entrar</span>
      </div>
    </div>
  </div>
);

// ═══ TIPO ═════════════════════════════════════════════════════
const TipoScreen=({onBack,onSelect})=>(
  <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
    <div style={{background:G,padding:"18px 18px 36px"}}>
      <button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,marginBottom:7}}>‹</button>
      <div style={{color:"rgba(255,255,255,.75)",fontSize:12}}>Primeiro acesso</div>
      <div style={{color:"white",fontSize:21,fontWeight:800,marginTop:3}}>Qual é o seu perfil?</div>
    </div>
    <div style={{flex:1,padding:"0 15px 24px",marginTop:-20,overflowY:"auto"}}>
      {[
        {tipo:"produtor",  emoji:"🧑‍🌾",titulo:"Sou Produtor Rural",   sub:"Preciso contratar serviços de trator",   tags:["📋 Escolhe serviços","📍 Mapa","📅 Agenda","💬 WhatsApp"]},
        {tipo:"tratorista",emoji:null,  titulo:"Sou Tratorista",       sub:"Ofereço serviços e quero mais clientes", tags:["📡 Recebe pedidos","💰 Define preços","📍 Região","🏆 Reputação"]},
      ].map(({tipo,emoji,titulo,sub,tags})=>(
        <div key={tipo} onClick={()=>onSelect(tipo)} style={{background:CARD,borderRadius:20,padding:"20px 18px",marginBottom:13,cursor:"pointer",border:`2px solid ${BORDER}`,boxShadow:"0 4px 14px rgba(0,0,0,.06)"}}>
          <div style={{display:"flex",gap:14,alignItems:"flex-start"}}>
            <div style={{width:58,height:58,borderRadius:17,background:GL,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:emoji?28:0}}>
              {emoji||<TractorSVG size={34} color={G}/>}
            </div>
            <div style={{flex:1}}><div style={{fontWeight:800,fontSize:17}}>{titulo}</div><div style={{color:SUB,fontSize:12,marginTop:3,lineHeight:1.5}}>{sub}</div></div>
            <span style={{fontSize:21,color:SUB}}>›</span>
          </div>
          <div style={{display:"flex",gap:7,marginTop:13,flexWrap:"wrap"}}>
            {tags.map(t=><span key={t} style={{background:GL,color:G,fontSize:10,fontWeight:700,padding:"4px 9px",borderRadius:20}}>{t}</span>)}
          </div>
        </div>
      ))}
      <div style={{textAlign:"center",marginTop:14,color:SUB,fontSize:12}}>
        Já tem conta? <span onClick={()=>onSelect("login")} style={{color:G,fontWeight:700,cursor:"pointer"}}>Entrar</span>
      </div>
    </div>
  </div>
);

// ═══ LOGIN ════════════════════════════════════════════════════
const LoginScreen=({onBack,todos,onLogado})=>{
  const [em,setEm]=useState(""),[sen,setSen]=useState(""),[err,setErr]=useState("");
  const entrar=()=>{
    const u=todos.find(x=>x.email.toLowerCase()===em.toLowerCase()&&x.senha===sen);
    if(!u){setErr("E-mail ou senha incorretos");return;}
    onLogado(u);
  };
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <div style={{background:G,padding:"18px 18px 44px"}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,marginBottom:7}}>‹</button>
        <div style={{color:"rgba(255,255,255,.75)",fontSize:12}}>Bem-vindo de volta</div>
        <div style={{color:"white",fontSize:21,fontWeight:800,marginTop:3}}>Entrar na conta</div>
      </div>
      <div style={{flex:1,background:CARD,borderRadius:"22px 22px 0 0",marginTop:-22,padding:"26px 20px"}}>
        {err&&<div style={{background:"#ffebee",borderRadius:10,padding:"10px 13px",marginBottom:13,fontSize:13,color:RED,fontWeight:600}}>{err}</div>}
        <Inp label="E-mail" value={em} onChange={v=>{setEm(v);setErr("");}} type="email" placeholder="seu@email.com"/>
        <Inp label="Senha" value={sen} onChange={v=>{setSen(v);setErr("");}} type="password" placeholder="••••••••"/>
        <div style={{height:8}}/>
        <Btn label="Entrar" onClick={entrar}/>
        <div style={{textAlign:"center",marginTop:18}}>
          <span style={{color:SUB,fontSize:13}}>Não tem conta? </span>
          <span onClick={onBack} style={{color:G,fontWeight:700,fontSize:13,cursor:"pointer"}}>Primeiro acesso</span>
        </div>
      </div>
    </div>
  );
};

// ═══ CAD PRODUTOR ════════════════════════════════════════════
const SPRODS=["Dados pessoais","Sua propriedade","Confirmar"];
const CadProdutor=({onBack,onDone,emailExistente})=>{
  const [step,setStep]=useState(0);
  const [d,setD]=useState({nome:"",cpf:"",tel:"",email:"",senha:"",fazenda:"",mun:"",uf:"",area:"",cultura:"",obs:""});
  const [emailErr,setEmailErr]=useState("");
  const s=(k,v)=>setD(p=>({...p,[k]:v}));
  const checkEmail=()=>{if(emailExistente(d.email)){setEmailErr("E-mail já cadastrado");return false;}return true;};
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{background:G,padding:"15px 18px 18px",flexShrink:0}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,marginBottom:7}}>‹</button>
        <div style={{color:"rgba(255,255,255,.7)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Cadastro Produtor</div>
        <div style={{color:"white",fontSize:18,fontWeight:800,marginTop:2}}>🧑‍🌾 {SPRODS[step]}</div>
      </div>
      <ProgSteps steps={SPRODS} current={step} cor={G}/>
      <div style={{flex:1,overflowY:"auto",padding:"14px 18px 24px"}}>
        {step===0&&<>
          <HintBox text="Ficha de associado — preencha uma vez, use para sempre."/>
          <Inp label="Nome completo *" value={d.nome} onChange={v=>s("nome",v)} placeholder="Ex: José Ferreira da Silva"/>
          <Inp label="CPF *" value={d.cpf} onChange={v=>s("cpf",masks.cpf(v))} placeholder="000.000.000-00"/>
          <Inp label="WhatsApp *" value={d.tel} onChange={v=>s("tel",masks.fone(v))} placeholder="(62) 99999-0000"/>
          <Inp label="E-mail *" value={d.email} onChange={v=>{s("email",v);setEmailErr("");}} type="email" placeholder="jose@email.com" err={emailErr}/>
          <Inp label="Senha *" value={d.senha} onChange={v=>s("senha",v)} type="password" placeholder="Mínimo 8 caracteres"/>
          <Btn label="Próximo →" onClick={()=>{if(checkEmail())setStep(1);}} disabled={!d.nome||!d.cpf||!d.email||!d.senha||d.senha.length<6}/>
        </>}
        {step===1&&<>
          <HintBox text="O tratorista vê esses dados antes de aceitar — ajuda a dimensionar o serviço."/>
          <Inp label="Nome da fazenda *" value={d.fazenda} onChange={v=>s("fazenda",v)} placeholder="Ex: Fazenda Santa Luzia"/>
          <Inp label="Município *" value={d.mun} onChange={v=>s("mun",v)} placeholder="Ex: Rondonópolis"/>
          <Sel label="Estado *" value={d.uf} onChange={v=>s("uf",v)} options={UFS}/>
          <Inp label="Área total (ha)" value={d.area} onChange={v=>s("area",v.replace(/\D/g,""))} placeholder="Ex: 150"/>
          <div style={{marginBottom:13}}>
            <div style={{fontSize:12,color:SUB,marginBottom:7,fontWeight:600}}>Cultura principal *</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
              {CULTURAS.map(c=><button key={c} onClick={()=>s("cultura",c)} style={{padding:"7px 12px",borderRadius:20,cursor:"pointer",border:`1.5px solid ${d.cultura===c?G:BORDER}`,background:d.cultura===c?G:"transparent",color:d.cultura===c?"white":TEXT,fontSize:12,fontWeight:600,fontFamily:"inherit"}}>{c}</button>)}
            </div>
          </div>
          <div style={{marginBottom:13}}>
            <div style={{fontSize:12,color:SUB,marginBottom:5,fontWeight:600}}>Observações (opcional)</div>
            <textarea value={d.obs} onChange={e=>s("obs",e.target.value)} rows={2} placeholder="Ex: acesso por estrada de terra..." style={{width:"100%",boxSizing:"border-box",padding:"11px 12px",borderRadius:11,border:`1.5px solid ${BORDER}`,fontSize:13,fontFamily:"inherit",outline:"none",resize:"none",background:BG}}/>
          </div>
          <div style={{display:"flex",gap:7}}>
            <div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(0)}/></div>
            <div style={{flex:2}}><Btn label="Próximo →" onClick={()=>setStep(2)} disabled={!d.fazenda||!d.mun||!d.uf||!d.cultura}/></div>
          </div>
        </>}
        {step===2&&<>
          <div style={{textAlign:"center",marginBottom:18}}>
            <div style={{width:80,height:80,borderRadius:40,background:GL,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 9px",border:`3px dashed ${G}`,fontSize:30}}>🧑‍🌾</div>
            <div style={{fontSize:11,color:SUB}}>Foto de perfil (opcional)</div>
          </div>
          <div style={{background:GL,borderRadius:13,padding:"13px 15px",marginBottom:18}}>
            <div style={{fontWeight:700,fontSize:12,color:G,marginBottom:9}}>✅ RESUMO DO CADASTRO</div>
            {[["👤",d.nome],["📱",d.tel],["📧",d.email],["🏡",d.fazenda],["📍",`${d.mun}–${d.uf}`],["📐",d.area?`${d.area} ha`:"—"],["🌱",d.cultura]].map(([k,v])=>(
              <div key={k} style={{display:"flex",gap:8,padding:"5px 0",borderBottom:`1px solid ${G}22`,fontSize:13}}>
                <span style={{width:20,flexShrink:0}}>{k}</span><span style={{fontWeight:600,flex:1}}>{v||"—"}</span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:7}}>
            <div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(1)}/></div>
            <div style={{flex:2}}><Btn label="✅ Criar conta" onClick={()=>onDone({...d,id:uid(),tipo:"produtor",createdAt:Date.now()})}/></div>
          </div>
        </>}
      </div>
    </div>
  );
};

// ═══ CAD TRATORISTA ══════════════════════════════════════════
const STRATS=["Dados pessoais","Localização","Trator","Implementos","Serviços","Confirmar"];
const CadTratorista=({onBack,onDone,emailExistente})=>{
  const [step,setStep]=useState(0);
  const [d,setD]=useState({nome:"",cpf:"",tel:"",email:"",senha:"",mun:"",uf:"",raio:"50",marca:"",marcaNome:"",modelo:"",ano:"",cv:"",impls:[],servs:{}});
  const [emailErr,setEmailErr]=useState("");
  const s=(k,v)=>setD(p=>({...p,[k]:v}));
  const togImpl=id=>s("impls",d.impls.includes(id)?d.impls.filter(x=>x!==id):[...d.impls,id]);
  const togServ=id=>{const sv={...d.servs};sv[id]?delete sv[id]:sv[id]=CATALOGO.find(x=>x.id===id)?.base||80;s("servs",sv);};
  const setPreco=(id,v)=>s("servs",{...d.servs,[id]:v.replace(/\D/g,"")});
  const marcaObj=MARCAS.find(m=>m.id===d.marca);
  const servSel=CATALOGO.filter(sv=>d.servs[sv.id]!==undefined);
  const implSel=IMPLEMENTOS.filter(i=>d.impls.includes(i.id));
  const checkEmail=()=>{if(emailExistente(d.email)){setEmailErr("E-mail já cadastrado");return false;}return true;};
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{background:G,padding:"15px 18px 18px",flexShrink:0}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,marginBottom:7}}>‹</button>
        <div style={{color:"rgba(255,255,255,.7)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Cadastro Tratorista</div>
        <div style={{color:"white",fontSize:18,fontWeight:800,marginTop:2}}>🚜 {STRATS[step]}</div>
      </div>
      <ProgSteps steps={STRATS} current={step} cor={G}/>
      <div style={{flex:1,overflowY:"auto",padding:"14px 18px 24px"}}>
        {step===0&&<>
          <HintBox text="Sua ficha profissional — produtores veem isso antes de contratar. Capriche!"/>
          <Inp label="Nome completo *" value={d.nome} onChange={v=>s("nome",v)} placeholder="Ex: Marcos Antônio Pereira"/>
          <Inp label="CPF *" value={d.cpf} onChange={v=>s("cpf",masks.cpf(v))} placeholder="000.000.000-00"/>
          <Inp label="WhatsApp *" value={d.tel} onChange={v=>s("tel",masks.fone(v))} placeholder="(62) 99999-0000"/>
          <Inp label="E-mail *" value={d.email} onChange={v=>{s("email",v);setEmailErr("");}} type="email" placeholder="marcos@email.com" err={emailErr}/>
          <Inp label="Senha *" value={d.senha} onChange={v=>s("senha",v)} type="password" placeholder="Mínimo 8 caracteres"/>
          <Btn label="Próximo →" onClick={()=>{if(checkEmail())setStep(1);}} disabled={!d.nome||!d.cpf||!d.email||!d.senha||d.senha.length<6}/>
        </>}
        {step===1&&<>
          <HintBox text="Maior raio = mais pedidos, mas mais deslocamento."/>
          <Inp label="Município base *" value={d.mun} onChange={v=>s("mun",v)} placeholder="Ex: Sorriso"/>
          <Sel label="Estado *" value={d.uf} onChange={v=>s("uf",v)} options={UFS}/>
          <div style={{marginBottom:18}}>
            <div style={{fontSize:12,color:SUB,marginBottom:7,fontWeight:600}}>Raio de atendimento: <strong style={{color:G}}>{d.raio} km</strong></div>
            <input type="range" min={10} max={200} step={10} value={d.raio} onChange={e=>s("raio",e.target.value)} style={{width:"100%",accentColor:G}}/>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:SUB,marginTop:3}}><span>10km</span><span>100km</span><span>200km</span></div>
          </div>
          <div style={{display:"flex",gap:7}}><div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(0)}/></div><div style={{flex:2}}><Btn label="Próximo →" onClick={()=>setStep(2)} disabled={!d.mun||!d.uf}/></div></div>
        </>}
        {step===2&&<>
          <HintBox text="Seu trator é seu cartão de visita — produtores comparam equipamentos."/>
          <div style={{fontSize:12,color:SUB,marginBottom:8,fontWeight:600}}>Marca *</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:16}}>
            {MARCAS.map(m=>(
              <div key={m.id} onClick={()=>{s("marca",m.id);s("marcaNome",m.nome);}} style={{background:d.marca===m.id?m.bg:CARD,borderRadius:11,padding:"9px 11px",border:`2px solid ${d.marca===m.id?m.cor:BORDER}`,cursor:"pointer",display:"flex",gap:7,alignItems:"center"}}>
                <span style={{fontSize:15}}>{m.logo}</span>
                <div style={{fontSize:11,fontWeight:700,color:d.marca===m.id?m.cor:TEXT,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.nome}</div>
                {d.marca===m.id&&<span style={{color:m.cor,fontSize:13}}>✓</span>}
              </div>
            ))}
          </div>
          <Inp label="Modelo *" value={d.modelo} onChange={v=>s("modelo",v)} placeholder="Ex: 5075E, 4275, TL75E"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
            <Inp label="Ano *" value={d.ano} onChange={v=>s("ano",masks.ano(v))} placeholder="Ex: 2019"/>
            <Inp label="CV" value={d.cv} onChange={v=>s("cv",v.replace(/\D/g,"").slice(0,4))} placeholder="Ex: 75"/>
          </div>
          <div style={{display:"flex",gap:7}}><div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(1)}/></div><div style={{flex:2}}><Btn label="Próximo →" onClick={()=>setStep(3)} disabled={!d.marca||!d.modelo||!d.ano}/></div></div>
        </>}
        {step===3&&<>
          <HintBox text="Cada implemento é um serviço a mais no seu portfólio."/>
          <div style={{fontSize:12,color:SUB,marginBottom:11,fontWeight:600}}>Implementos ({d.impls.length} selecionados) *</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:18}}>
            {IMPLEMENTOS.map(imp=>{
              const sel=d.impls.includes(imp.id);
              return(<div key={imp.id} onClick={()=>togImpl(imp.id)} style={{background:sel?GL:CARD,borderRadius:11,padding:"11px 9px",border:`2px solid ${sel?G:BORDER}`,cursor:"pointer",textAlign:"center"}}>
                <div style={{fontSize:22,marginBottom:3}}>{imp.icon}</div>
                <div style={{fontSize:11,fontWeight:sel?700:500,color:sel?G:TEXT,lineHeight:1.3}}>{imp.nome}</div>
                {sel&&<div style={{fontSize:10,color:G,marginTop:3,fontWeight:700}}>✓</div>}
              </div>);
            })}
          </div>
          <div style={{display:"flex",gap:7}}><div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(2)}/></div><div style={{flex:2}}><Btn label="Próximo →" onClick={()=>setStep(4)} disabled={d.impls.length===0}/></div></div>
        </>}
        {step===4&&<>
          <HintBox text="Preço certo = mais contratos. Você pode ajustar depois."/>
          <div style={{fontSize:12,color:SUB,marginBottom:11,fontWeight:600}}>Serviços e preços ({Object.keys(d.servs).length} selecionados) *</div>
          {CATALOGO.map(sv=>{
            const ativo=d.servs[sv.id]!==undefined;
            return(<div key={sv.id} style={{background:ativo?sv.bg:CARD,borderRadius:13,padding:"12px",border:`2px solid ${ativo?sv.cor:BORDER}`,marginBottom:9}}>
              <div style={{display:"flex",gap:11,alignItems:"center"}}>
                <div onClick={()=>togServ(sv.id)} style={{width:42,height:42,borderRadius:11,background:ativo?sv.cor:"rgba(0,0,0,.06)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,cursor:"pointer",flexShrink:0}}>{sv.icon}</div>
                <div style={{flex:1}}><div style={{fontWeight:700,fontSize:13}}>{sv.nome}</div><div style={{fontSize:10,color:SUB}}>ref: R${sv.base}/h</div></div>
                <div onClick={()=>togServ(sv.id)} style={{width:26,height:26,borderRadius:13,border:`2px solid ${ativo?sv.cor:BORDER}`,background:ativo?sv.cor:"transparent",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0}}>
                  {ativo&&<span style={{color:"white",fontSize:13}}>✓</span>}
                </div>
              </div>
              {ativo&&(<div style={{marginTop:10,display:"flex",gap:9,alignItems:"center"}}>
                <span style={{fontSize:12,color:SUB}}>R$</span>
                <input type="text" value={d.servs[sv.id]} onChange={e=>setPreco(sv.id,e.target.value)} placeholder={String(sv.base)} style={{flex:1,padding:"9px 11px",borderRadius:9,border:`1.5px solid ${sv.cor}`,fontSize:15,fontWeight:700,color:sv.cor,textAlign:"center",outline:"none",fontFamily:"inherit",background:"white"}}/>
                <span style={{fontSize:12,color:SUB}}>/hora</span>
              </div>)}
            </div>);
          })}
          <div style={{marginTop:4,display:"flex",gap:7}}><div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(3)}/></div><div style={{flex:2}}><Btn label="Próximo →" onClick={()=>setStep(5)} disabled={Object.keys(d.servs).length===0}/></div></div>
        </>}
        {step===5&&<>
          <div style={{textAlign:"center",marginBottom:16}}>
            <div style={{width:80,height:80,borderRadius:40,background:GL,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 9px",border:`3px dashed ${G}`}}><TractorSVG size={42} color={G}/></div>
            <div style={{fontSize:11,color:G,fontWeight:600,cursor:"pointer",marginTop:3}}>+ Adicionar foto</div>
          </div>
          {[{tit:"👤 DADOS",rows:[["Nome",d.nome],["WhatsApp",d.tel],["E-mail",d.email]]},{tit:"📍 LOCAL",rows:[["Município",`${d.mun}–${d.uf}`],["Raio",`${d.raio}km`]]},{tit:"🚜 TRATOR",rows:[["Marca",d.marcaNome],["Modelo",d.modelo],["Ano",`${d.ano}${d.cv?` · ${d.cv}CV`:""}`]]}].map(sec=>(
            <div key={sec.tit} style={{background:CARD,borderRadius:12,padding:"11px 13px",marginBottom:9,border:`1.5px solid ${BORDER}`}}>
              <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:7}}>{sec.tit}</div>
              {sec.rows.map(([k,v])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:`1px solid ${BORDER}`,fontSize:12}}><span style={{color:SUB}}>{k}</span><span style={{fontWeight:600}}>{v||"—"}</span></div>
              ))}
            </div>
          ))}
          <div style={{background:GL,borderRadius:12,padding:"11px 13px",marginBottom:18}}>
            <div style={{fontWeight:700,fontSize:11,color:G,marginBottom:7}}>💰 SERVIÇOS ({servSel.length})</div>
            {servSel.map(sv=><div key={sv.id} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:`1px solid ${G}22`,fontSize:12}}><span>{sv.icon} {sv.nome}</span><span style={{fontWeight:700,color:sv.cor}}>R${d.servs[sv.id]}/h</span></div>)}
          </div>
          <div style={{display:"flex",gap:7}}><div style={{flex:1}}><Btn label="‹ Voltar" outline onClick={()=>setStep(4)}/></div><div style={{flex:2}}><Btn label="✅ Criar perfil" onClick={()=>onDone({...d,id:uid(),tipo:"tratorista",avatar:initials(d.nome),createdAt:Date.now()})}/></div></div>
        </>}
      </div>
    </div>
  );
};

// ═══ SUCESSO ══════════════════════════════════════════════════
const SucessoScreen=({tipo,nome,onNext})=>(
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",background:CARD,padding:"28px 22px",textAlign:"center"}}>
    <div style={{width:96,height:96,borderRadius:48,background:GL,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:18,animation:"popIn .5s ease",fontSize:46}}>{tipo==="produtor"?"🧑‍🌾":"🚜"}</div>
    <div style={{fontWeight:800,fontSize:22,marginBottom:7}}>Conta criada, {nome.split(" ")[0]}!</div>
    <div style={{color:SUB,fontSize:13,lineHeight:1.7,marginBottom:24,maxWidth:300}}>{tipo==="produtor"?"Agora escolha o serviço e encontre o tratorista certo.":"Seu perfil está ativo. Aguarde pedidos na sua região."}</div>
    <div style={{background:GL,borderRadius:14,padding:"13px 15px",width:"100%",maxWidth:300,marginBottom:24,textAlign:"left"}}>
      <div style={{fontWeight:700,fontSize:12,color:G,marginBottom:8}}>🎯 PRÓXIMOS PASSOS</div>
      {(tipo==="produtor"?["📋 Escolha o serviço que precisa","📍 Veja tratoristas disponíveis no mapa","📅 Agende e acompanhe em tempo real"]:["🔔 Fique online para receber pedidos","✅ Aceite pedidos e confirme pelo app","💬 Combine detalhes pelo WhatsApp"]).map((p,i)=>(
        <div key={i} style={{display:"flex",gap:7,padding:"5px 0",borderBottom:`1px solid ${G}22`,fontSize:12}}><span style={{color:G}}>✓</span><span>{p}</span></div>
      ))}
    </div>
    <Btn label="Entrar no app →" onClick={onNext}/>
  </div>
);

// ═══ HOME PRODUTOR ════════════════════════════════════════════
const HomeProdutorScreen=({usuario,onNav,onLogout,pedidoAtivo,totalTratoristas})=>(
  <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
    <div style={{background:G,padding:"18px 18px 34px",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",right:-20,top:-20,width:100,height:100,borderRadius:"50%",background:"rgba(255,255,255,.06)"}}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{color:"rgba(255,255,255,.7)",fontSize:12}}>🧑‍🌾 Produtor · {usuario?.fazenda||""}</div>
          <div style={{color:"white",fontSize:20,fontWeight:800,marginTop:3}}>Olá, {usuario?.nome?.split(" ")[0]}!</div>
        </div>
        <div style={{width:40,height:40,borderRadius:20,background:"rgba(255,255,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:15}}>{initials(usuario?.nome||"?")}</div>
      </div>
    </div>
    <div style={{flex:1,padding:"0 14px 24px",marginTop:-18,overflowY:"auto"}}>
      {/* Pedido ativo */}
      {pedidoAtivo&&(
        <div onClick={()=>onNav("acompanhamento")} style={{background:CARD,borderRadius:16,padding:"14px",marginBottom:11,border:`2px solid ${STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.cor||ORANGE}`,cursor:"pointer",boxShadow:`0 4px 16px ${STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.cor||ORANGE}20`}}>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <div style={{width:44,height:44,borderRadius:13,background:(STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.cor||ORANGE)+"20",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.icon||"⏳"}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:10,color:STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.cor||ORANGE,fontWeight:800,letterSpacing:1}}>PEDIDO ATIVO — TOQUE PARA VER</div>
              <div style={{fontWeight:700,fontSize:14}}>{pedidoAtivo.servico}</div>
              <div style={{fontSize:12,color:SUB}}>{STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.label}</div>
            </div>
            <span style={{fontSize:18,color:STATUS_FLOW.find(s=>s.id===pedidoAtivo.status)?.cor||ORANGE}}>›</span>
          </div>
        </div>
      )}
      {/* Card principal serviços */}
      <div onClick={()=>onNav("servicos_menu")} style={{background:CARD,borderRadius:18,padding:"18px",marginBottom:11,cursor:"pointer",border:`2px solid ${G}`,boxShadow:`0 6px 22px ${G}18`,position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",right:-16,top:-16,width:80,height:80,borderRadius:"50%",background:GL}}/>
        <div style={{display:"flex",gap:8,marginBottom:13,flexWrap:"nowrap",overflowX:"auto"}}>
          {CATALOGO.slice(0,5).map(sv=><div key={sv.id} style={{flexShrink:0,width:44,height:44,borderRadius:12,background:sv.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{sv.icon}</div>)}
          <div style={{flexShrink:0,width:44,height:44,borderRadius:12,background:BG,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:SUB,fontWeight:700,border:`1.5px solid ${BORDER}`}}>+{CATALOGO.length-5}</div>
        </div>
        <div style={{fontWeight:800,fontSize:17}}>Escolher serviço</div>
        <div style={{color:SUB,fontSize:12,marginTop:3}}>{CATALOGO.length} serviços disponíveis</div>
        <div style={{marginTop:11,background:GL,borderRadius:9,padding:"6px 12px",display:"inline-flex",alignItems:"center",gap:6,color:G,fontSize:12,fontWeight:700}}>Ver todos →</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:14}}>
        {[{icon:"🗺️",label:"Ver no mapa",sub:"Tratoristas próximos",nav:"mapa",bg:"#e3f2fd"},{icon:"📋",label:"Meu histórico",sub:"Pedidos anteriores",nav:"historico",bg:"#f3e5f5"}].map(({icon,label,sub,nav,bg})=>(
          <div key={nav} onClick={()=>onNav(nav)} style={{background:CARD,borderRadius:15,padding:"14px",cursor:"pointer",border:`1.5px solid ${BORDER}`}}>
            <div style={{width:38,height:38,borderRadius:11,background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,marginBottom:7}}>{icon}</div>
            <div style={{fontWeight:700,fontSize:13}}>{label}</div>
            <div style={{color:SUB,fontSize:11,marginTop:2}}>{sub}</div>
          </div>
        ))}
      </div>
      <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:7,letterSpacing:1}}>NA SUA REGIÃO</div>
      <div style={{display:"flex",gap:7}}>
        {[[`${totalTratoristas}🚜`,"tratoristas","cadastrados"],["⭐","avaliação","média"],["📍","na região","disponíveis"]].map(([ic,vl,lb])=>(
          <div key={vl} style={{flex:1,background:CARD,borderRadius:13,padding:"10px 5px",textAlign:"center",border:`1.5px solid ${BORDER}`}}>
            <div style={{fontSize:17}}>{ic}</div>
            <div style={{fontWeight:800,fontSize:14,color:G,marginTop:1}}>{totalTratoristas>0?"Sim":"—"}</div>
            <div style={{fontSize:9,color:SUB,marginTop:1,lineHeight:1.3}}>{lb}</div>
          </div>
        ))}
      </div>
      <button onClick={onLogout} style={{width:"100%",marginTop:16,padding:"11px",background:"none",border:`1.5px solid ${BORDER}`,borderRadius:12,color:SUB,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Sair da conta</button>
    </div>
  </div>
);

// ═══ HOME TRATORISTA ══════════════════════════════════════════
const HomeTratoristaScreen=({usuario,onNav,onLogout,pedidos,atualizarPedido})=>{
  const [online,setOnline]=useState(true);
  const meusPedidos=pedidos.filter(p=>p.tratoristaId===usuario?.id);
  const pendentes=meusPedidos.filter(p=>p.status==="aguardando");
  const ativos=meusPedidos.filter(p=>p.status==="confirmado"||p.status==="andamento");
  const concluidos=meusPedidos.filter(p=>p.status==="concluido");
  const ganhos=concluidos.reduce((s,p)=>s+(p.total||0),0);
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <div style={{background:G,padding:"18px 18px 28px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",right:-20,top:-20,width:100,height:100,borderRadius:"50%",background:"rgba(255,255,255,.06)"}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{color:"rgba(255,255,255,.7)",fontSize:12}}>🚜 {usuario?.marcaNome} {usuario?.modelo}</div>
            <div style={{color:"white",fontSize:20,fontWeight:800,marginTop:2}}>Olá, {usuario?.nome?.split(" ")[0]}!</div>
          </div>
          <div style={{display:"flex",gap:9,alignItems:"center"}}>
            <div style={{width:38,height:38,borderRadius:19,background:"rgba(255,255,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:14}}>{initials(usuario?.nome||"?")}</div>
            <div onClick={()=>setOnline(o=>!o)} style={{background:online?"rgba(255,255,255,.2)":"rgba(0,0,0,.25)",borderRadius:22,padding:"6px 12px",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
              <div style={{width:10,height:10,borderRadius:5,background:online?"#a8e6bb":"#ff8a80"}}/>
              <span style={{color:"white",fontSize:12,fontWeight:700}}>{online?"Online":"Offline"}</span>
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:9,marginTop:14}}>
          {[[pendentes.length,"Novos",ORANGE],[ativos.length,"Ativos",TEAL],[ganhos>0?`R$${ganhos}`:concluidos.length,"Concluídos",G]].map(([v,l,c])=>(
            <div key={l} style={{flex:1,background:"rgba(255,255,255,.13)",borderRadius:11,padding:"9px 6px",textAlign:"center"}}>
              <div style={{fontWeight:800,fontSize:17,color:"white"}}>{v}</div>
              <div style={{fontSize:9,color:"rgba(255,255,255,.75)",marginTop:2}}>{l}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 24px"}}>
        {!online&&<div style={{background:"#ffebee",borderRadius:12,padding:"11px 13px",marginBottom:13,border:"1.5px solid #ffcdd2",display:"flex",gap:9,alignItems:"center"}}><span style={{fontSize:18}}>⚠️</span><span style={{fontSize:13,color:RED,fontWeight:600}}>Offline — novos pedidos não chegam.</span></div>}

        {/* Novos pedidos */}
        {pendentes.length>0&&<>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
            <div style={{fontWeight:700,fontSize:11,color:ORANGE,letterSpacing:1}}>🔔 NOVOS PEDIDOS</div>
            <div style={{background:ORANGE,color:"white",borderRadius:10,padding:"1px 8px",fontSize:10,fontWeight:700}}>{pendentes.length}</div>
          </div>
          {pendentes.map(p=>{
            const sv=CATALOGO.find(s=>s.nome===p.servico)||{cor:G,bg:GL,icon:"🚜"};
            return(<div key={p.id} style={{background:CARD,borderRadius:15,padding:"14px",marginBottom:10,border:`2px solid ${ORANGE}`,boxShadow:`0 4px 14px ${ORANGE}18`}}>
              <div style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:11}}>
                <div style={{width:44,height:44,borderRadius:13,background:sv.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{sv.icon}</div>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14}}>{p.produtorNome}</div>
                  <div style={{fontSize:11,color:SUB,marginTop:1}}>{p.servico}</div>
                  <div style={{fontSize:11,color:SUB,marginTop:2}}>📅 {p.dia} às {p.hora} · ⏱️ {p.horas}h</div>
                  <div style={{fontSize:11,color:SUB,marginTop:1}}>💰 R${p.total} · 🏡 {p.fazenda||""} {p.area?`· ${p.area} ha`:""}</div>
                </div>
              </div>
              <div style={{display:"flex",gap:7}}>
                <div style={{flex:1}}><Btn label="❌ Recusar" small outline color={RED} onClick={()=>atualizarPedido(p.id,"recusado")}/></div>
                <div style={{flex:2}}><Btn label="✅ Aceitar pedido" small onClick={()=>atualizarPedido(p.id,"confirmado")}/></div>
              </div>
            </div>);
          })}
        </>}

        {/* Pedidos ativos */}
        {ativos.length>0&&<>
          <div style={{fontWeight:700,fontSize:11,color:TEAL,marginBottom:9,letterSpacing:1}}>🚜 EM ANDAMENTO</div>
          {ativos.map(p=>{
            const sv=CATALOGO.find(s=>s.nome===p.servico)||{cor:G,bg:GL,icon:"🚜"};
            const emAnd=p.status==="andamento";
            return(<div key={p.id} style={{background:CARD,borderRadius:15,padding:"14px",marginBottom:10,border:`2px solid ${emAnd?TEAL:G}`}}>
              <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:10}}>
                <div style={{width:42,height:42,borderRadius:13,background:sv.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{sv.icon}</div>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14}}>{p.produtorNome}</div>
                  <div style={{fontSize:11,color:SUB}}>{p.servico} · {p.dia}</div>
                </div>
                <div style={{background:emAnd?TEAL+"20":"#e8f5e9",borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700,color:emAnd?TEAL:G,flexShrink:0}}>{emAnd?"🚜 Andamento":"✅ Confirmado"}</div>
              </div>
              <div style={{display:"flex",gap:7}}>
                <div style={{flex:1}}><Btn label="💬 WhatsApp" small color={WA} onClick={()=>window.open(`https://wa.me/${p.foneProdutor||""}?text=Olá! Confirmando o serviço de ${p.servico}.`,"_blank")}/></div>
                {!emAnd&&<div style={{flex:1}}><Btn label="🚜 Iniciar" small color={TEAL} onClick={()=>atualizarPedido(p.id,"andamento")}/></div>}
                {emAnd&&<div style={{flex:1}}><Btn label="🎉 Concluir" small onClick={()=>atualizarPedido(p.id,"concluido")}/></div>}
              </div>
            </div>);
          })}
        </>}

        {meusPedidos.length===0&&(
          <div style={{background:CARD,borderRadius:14,padding:"28px",textAlign:"center",color:SUB,fontSize:13,border:`1.5px solid ${BORDER}`,marginBottom:13}}>
            <div style={{fontSize:36,marginBottom:10}}>📭</div>
            <div style={{fontWeight:700,marginBottom:4}}>Nenhum pedido ainda</div>
            <div style={{fontSize:12}}>Fique online para receber solicitações.</div>
          </div>
        )}
        <button onClick={onLogout} style={{width:"100%",marginTop:8,padding:"11px",background:"none",border:`1.5px solid ${BORDER}`,borderRadius:12,color:SUB,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Sair da conta</button>
      </div>
    </div>
  );
};

// ═══ MENU SERVIÇOS ════════════════════════════════════════════
const ServicosMenuScreen=({onBack,onSelect})=>{
  const [busca,setBusca]=useState("");
  const filtrados=CATALOGO.filter(s=>s.nome.toLowerCase().includes(busca.toLowerCase())||s.desc.toLowerCase().includes(busca.toLowerCase()));
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <div style={{background:G,padding:"16px 18px 28px",flexShrink:0}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0,marginBottom:8}}>‹</button>
        <div style={{color:"rgba(255,255,255,.75)",fontSize:12}}>O que você precisa?</div>
        <div style={{color:"white",fontSize:21,fontWeight:800,marginTop:2}}>📋 Serviços disponíveis</div>
        <div style={{position:"relative",marginTop:13}}>
          <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",fontSize:15}}>🔍</span>
          <input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar serviço..." style={{width:"100%",boxSizing:"border-box",padding:"11px 12px 11px 36px",borderRadius:12,border:"none",background:"rgba(255,255,255,.18)",color:"white",fontSize:13,outline:"none",fontFamily:"inherit"}}/>
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"12px 14px 24px",marginTop:-14}}>
        <div style={{fontSize:11,color:SUB,marginBottom:10,fontWeight:600,letterSpacing:1}}>{filtrados.length} SERVIÇO{filtrados.length!==1?"S":""}</div>
        {filtrados.map(sv=>(
          <div key={sv.id} onClick={()=>onSelect(sv)} style={{background:CARD,borderRadius:16,padding:"14px 15px",cursor:"pointer",border:`2px solid ${BORDER}`,display:"flex",gap:13,alignItems:"center",marginBottom:9,boxShadow:"0 2px 8px rgba(0,0,0,.05)"}}>
            <div style={{width:52,height:52,borderRadius:15,background:sv.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>{sv.icon}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:800,fontSize:15,color:sv.cor}}>{sv.nome}</div>
              <div style={{fontSize:12,color:SUB,marginTop:2}}>{sv.desc}</div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:11,color:SUB}}>a partir de</div>
              <div style={{fontWeight:800,fontSize:16,color:sv.cor}}>R${sv.base}</div>
              <div style={{fontSize:10,color:SUB}}>/hora</div>
              <div style={{color:sv.cor,fontSize:18,marginTop:2}}>›</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══ MAPA (com tratoristas reais) ════════════════════════════
const MapaScreen=({onBack,servicoAtivo,tratoristas,onSelect})=>{
  const [picked,setPicked]=useState(null);
  const disponiveis=tratoristas.slice(0,8);
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <Hdr title="Tratoristas disponíveis" onBack={onBack}
        right={servicoAtivo&&<div style={{background:"rgba(255,255,255,.2)",borderRadius:20,padding:"3px 10px",fontSize:11,color:"white",fontWeight:700}}>{servicoAtivo.icon} {servicoAtivo.nome}</div>}/>
      <div style={{flex:1,overflowY:"auto",padding:"11px 13px 24px"}}>
        {servicoAtivo&&(<div style={{background:servicoAtivo.bg,borderRadius:12,padding:"9px 12px",marginBottom:11,border:`1.5px solid ${servicoAtivo.cor}44`,display:"flex",gap:8,alignItems:"center"}}>
          <span style={{fontSize:20}}>{servicoAtivo.icon}</span>
          <div><div style={{fontWeight:700,fontSize:13,color:servicoAtivo.cor}}>{servicoAtivo.nome}</div><div style={{fontSize:11,color:SUB}}>A partir de R${servicoAtivo.base}/h</div></div>
        </div>)}
        {/* Mapa com tratoristas reais */}
        <div style={{background:"#e8f0ec",borderRadius:18,overflow:"hidden",height:240}}>
          <svg width="100%" height="240" viewBox="0 0 380 240">
            {[[0,120,380,120],[190,0,190,240],[0,55,380,180],[65,0,265,240]].map(([x1,y1,x2,y2],i)=>(
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c8d8cc" strokeWidth={i<2?10:5} opacity={0.7}/>
            ))}
            {[[28,16,85,65],[240,145,95,76],[280,16,66,56],[40,182,96,46]].map(([x,y,w,h],i)=>(
              <rect key={i} x={x} y={y} width={w} height={h} rx={5} fill="#d4e8d8" opacity={0.45}/>
            ))}
            <circle cx={190} cy={185} r={9} fill="#4285f4"/>
            <circle cx={190} cy={185} r={20} fill="#4285f4" opacity={0.18}/>
            <text x={190} y={207} textAnchor="middle" fontSize={9} fill="#2952b0" fontWeight="bold">Você</text>
            {disponiveis.map((t,i)=>{
              const pos=MAPA_POSICOES[i]||[100+i*30,100];const active=picked?.id===t.id;
              return(<g key={t.id} onClick={()=>setPicked(t)} style={{cursor:"pointer"}}>
                <circle cx={pos[0]} cy={pos[1]} r={active?19:12} fill={active?"#1a5f32":corAvatar(i)} style={{transition:"r .2s"}}/>
                {active&&<circle cx={pos[0]} cy={pos[1]} r={26} fill="none" stroke={corAvatar(i)} strokeWidth={2} opacity={0.35}/>}
                <text x={pos[0]} y={pos[1]+4} textAnchor="middle" fontSize={active?9:8} fill="white" fontWeight="bold">{t.avatar||initials(t.nome)}</text>
              </g>);
            })}
            {disponiveis.length===0&&<text x="190" y="120" textAnchor="middle" fontSize="12" fill={SUB}>Nenhum tratorista cadastrado ainda</text>}
          </svg>
        </div>

        {disponiveis.length===0&&(
          <div style={{background:CARD,borderRadius:13,padding:16,marginTop:10,textAlign:"center",color:SUB,fontSize:13,border:`1.5px solid ${BORDER}`}}>
            <div style={{fontSize:28,marginBottom:6}}>🚜</div>
            Nenhum tratorista cadastrado ainda.<br/>
            <span style={{fontSize:12}}>Peça para os tratoristas se cadastrarem!</span>
          </div>
        )}

        {picked&&(<div style={{background:CARD,borderRadius:14,padding:13,marginTop:10,border:`2px solid ${G}`}}>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <div style={{width:44,height:44,borderRadius:22,background:corAvatar(disponiveis.findIndex(t=>t.id===picked.id)),display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:14}}>{picked.avatar||initials(picked.nome)}</div>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:14}}>{picked.nome}</div>
              <div style={{fontSize:12,color:SUB,marginTop:1}}>{picked.marcaNome} {picked.modelo} · {picked.mun}–{picked.uf}</div>
            </div>
          </div>
          <div style={{display:"flex",gap:7,marginTop:11}}>
            <div style={{flex:1}}><Btn label="💬 WhatsApp" small color={WA} onClick={()=>window.open(`https://wa.me/55${picked.tel?.replace(/\D/g,"")}?text=Olá ${picked.nome.split(" ")[0]}! Vi seu perfil no Trator na Hora.`,"_blank")}/></div>
            <div style={{flex:1}}><Btn label="Ver perfil" small onClick={()=>onSelect(picked)}/></div>
          </div>
        </div>)}

        {/* Lista dos tratoristas */}
        {disponiveis.length>0&&<div style={{marginTop:11}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:9,letterSpacing:1}}>TRATORISTAS CADASTRADOS</div>
          {disponiveis.map((t,i)=>(
            <div key={t.id} onClick={()=>setPicked(t)} style={{background:picked?.id===t.id?GL:CARD,borderRadius:13,padding:"11px 12px",marginBottom:8,display:"flex",gap:11,alignItems:"center",border:`1.5px solid ${picked?.id===t.id?G:BORDER}`,cursor:"pointer"}}>
              <div style={{width:40,height:40,borderRadius:20,background:corAvatar(i),display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:13,flexShrink:0}}>{t.avatar||initials(t.nome)}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:600,fontSize:13}}>{t.nome}</div>
                <div style={{fontSize:11,color:SUB,marginTop:1}}>{t.marcaNome} {t.modelo} · {t.mun}–{t.uf}</div>
                <div style={{fontSize:11,color:G,marginTop:2,fontWeight:600}}>{Object.keys(t.servs||{}).length} serviços · raio {t.raio}km</div>
              </div>
              <span style={{fontSize:18,color:SUB}}>›</span>
            </div>
          ))}
        </div>}
      </div>
    </div>
  );
};

// ═══ PERFIL TRATORISTA ════════════════════════════════════════
const PerfilScreen=({onBack,operador,servicoAtivo,onNext,idx=0})=>(
  <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
    <div style={{background:G,padding:"15px 18px 50px"}}><button onClick={onBack} style={{background:"none",border:"none",color:"white",fontSize:23,cursor:"pointer",padding:0}}>‹</button></div>
    <div style={{display:"flex",justifyContent:"center",marginTop:-40}}>
      <div style={{width:78,height:78,borderRadius:39,background:corAvatar(idx),display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:24,border:"4px solid white",boxShadow:"0 4px 14px rgba(0,0,0,.15)"}}>{operador?.avatar||initials(operador?.nome||"?")}</div>
    </div>
    <div style={{flex:1,padding:"9px 17px 24px",overflowY:"auto"}}>
      <div style={{textAlign:"center",marginBottom:13}}>
        <div style={{fontWeight:800,fontSize:21}}>{operador?.nome}</div>
        <div style={{color:SUB,fontSize:12,marginTop:3}}>{operador?.mun}–{operador?.uf} · raio {operador?.raio}km</div>
      </div>
      {servicoAtivo&&(<div style={{background:servicoAtivo.bg,borderRadius:12,padding:"10px 13px",marginBottom:13,border:`1.5px solid ${servicoAtivo.cor}44`,display:"flex",gap:9,alignItems:"center"}}>
        <span style={{fontSize:22}}>{servicoAtivo.icon}</span>
        <div><div style={{fontWeight:700,fontSize:13,color:servicoAtivo.cor}}>Serviço: {servicoAtivo.nome}</div><div style={{fontSize:11,color:SUB}}>A partir de R${servicoAtivo.base}/h</div></div>
      </div>)}
      <div style={{background:CARD,borderRadius:13,padding:"12px 14px",marginBottom:10}}>
        <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:7}}>🚜 EQUIPAMENTO</div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}><TractorSVG size={32} color={G}/><div><div style={{fontWeight:700}}>{operador?.marcaNome} {operador?.modelo}</div><div style={{color:SUB,fontSize:12}}>{operador?.ano}{operador?.cv?` · ${operador?.cv}CV`:""}</div></div></div>
      </div>
      {Object.keys(operador?.servs||{}).length>0&&(
        <div style={{background:CARD,borderRadius:13,padding:"12px 14px",marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:7}}>💰 SERVIÇOS E PREÇOS</div>
          {Object.entries(operador.servs||{}).map(([id,preco])=>{
            const sv=CATALOGO.find(s=>s.id===id);if(!sv)return null;
            return(<div key={id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${BORDER}`,fontSize:13}}>
              <span>{sv.icon} {sv.nome}</span><span style={{fontWeight:700,color:sv.cor}}>R${preco}/h</span>
            </div>);
          })}
        </div>
      )}
      <div style={{display:"flex",gap:7}}>
        <div style={{flex:1}}><Btn label="💬 WhatsApp" color={WA} small onClick={()=>window.open(`https://wa.me/55${operador?.tel?.replace(/\D/g,"")}?text=Olá ${operador?.nome?.split(" ")[0]}! Quero contratar ${servicoAtivo?.nome||"serviço"}.`,"_blank")}/></div>
        <div style={{flex:2}}><Btn label="🚜 Contratar" small onClick={onNext}/></div>
      </div>
    </div>
  </div>
);

// ═══ AGENDA ═══════════════════════════════════════════════════
const AgendaScreen=({onBack,servico,operador,onNext})=>{
  const [dia,setDia]=useState(0);const [hora,setHora]=useState("10:00");const [horas,setHoras]=useState(4);
  const sv=servico||{base:80,nome:"Serviço",cor:G,bg:GL,icon:"🚜"};const total=sv.base*horas;
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:CARD}}>
      <Hdr title="Agendamento" onBack={onBack}/>
      <div style={{flex:1,padding:"13px 17px 24px",overflowY:"auto"}}>
        <div style={{background:sv.bg,borderRadius:11,padding:"9px 12px",display:"flex",gap:8,alignItems:"center",marginBottom:16}}>
          <span style={{fontSize:22}}>{sv.icon}</span>
          <div><div style={{fontWeight:700,fontSize:13,color:sv.cor}}>{sv.nome}</div><div style={{color:SUB,fontSize:11}}>{operador?.nome} · R${sv.base}/h</div></div>
        </div>
        <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:8}}>DIA</div>
        <div style={{display:"flex",gap:7,overflowX:"auto",paddingBottom:4,marginBottom:16}}>
          {DIAS.map((d,i)=><button key={d} onClick={()=>setDia(i)} style={{padding:"8px 12px",borderRadius:11,whiteSpace:"nowrap",border:`1.5px solid ${dia===i?G:BORDER}`,background:dia===i?G:CARD,color:dia===i?"white":TEXT,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{d}</button>)}
        </div>
        <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:8}}>HORÁRIO</div>
        <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:16}}>
          {HORAS.map(h=><button key={h} onClick={()=>setHora(h)} style={{padding:"8px 12px",borderRadius:11,border:`1.5px solid ${hora===h?G:BORDER}`,background:hora===h?G:CARD,color:hora===h?"white":TEXT,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{h}</button>)}
        </div>
        <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:8}}>DURAÇÃO</div>
        <div style={{background:BG,borderRadius:11,padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <button onClick={()=>setHoras(Math.max(1,horas-1))} style={{width:34,height:34,borderRadius:17,border:`1.5px solid ${BORDER}`,background:CARD,fontSize:21,cursor:"pointer"}}>−</button>
          <div style={{textAlign:"center"}}><div style={{fontWeight:800,fontSize:26,color:G}}>{horas}h</div><div style={{color:SUB,fontSize:12}}>≈ R${total}</div></div>
          <button onClick={()=>setHoras(Math.min(12,horas+1))} style={{width:34,height:34,borderRadius:17,border:`1.5px solid ${BORDER}`,background:CARD,fontSize:21,cursor:"pointer"}}>+</button>
        </div>
        <div style={{background:GL,borderRadius:12,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontWeight:700,fontSize:11,color:G,marginBottom:7}}>RESUMO</div>
          {[["Serviço",sv.nome],["Tratorista",operador?.nome],["Data",DIAS[dia]],["Início",hora],["Duração",`${horas}h`],["Total",`R$${total}`]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:`1px solid ${G}22`,fontSize:13}}><span style={{color:SUB}}>{k}</span><span style={{fontWeight:600}}>{v}</span></div>
          ))}
        </div>
        <Btn label="Confirmar agendamento" onClick={()=>onNext({dia:DIAS[dia],hora,horas,total})}/>
      </div>
    </div>
  );
};

// ═══ PAGAMENTO ════════════════════════════════════════════════
const PagScreen=({onBack,servico,operador,agenda,onNext})=>{
  const [pay,setPay]=useState("pix");const [processando,setProcessando]=useState(false);
  const total=(agenda?.total||0)+10;
  const PAGS=[{id:"pix",icon:"💠",label:"PIX",sub:"Instantâneo"},{id:"card",icon:"💳",label:"Cartão de crédito",sub:"Visa, Master, Elo"},{id:"debit",icon:"🏧",label:"Débito",sub:"Débito direto"}];
  const pagar=async()=>{
    setProcessando(true);
    await new Promise(r=>setTimeout(r,1200));
    setProcessando(false);
    onNext();
  };
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <Hdr title="Pagamento" onBack={onBack}/>
      <div style={{flex:1,padding:"13px 17px 24px",overflowY:"auto"}}>
        <div style={{background:CARD,borderRadius:13,padding:"12px 14px",marginBottom:13}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:8}}>RESUMO</div>
          {[[servico?.nome||"Serviço",`R$${servico?.base||80}/h × ${agenda?.horas}h`],["Taxa do serviço","R$10"]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${BORDER}`,fontSize:13}}><span>{k}</span><span style={{fontWeight:600}}>{v}</span></div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0 0",fontWeight:800,fontSize:17}}><span>Total</span><span style={{color:G}}>R${total}</span></div>
        </div>
        <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:8}}>FORMA DE PAGAMENTO</div>
        {PAGS.map(p=>(
          <div key={p.id} onClick={()=>setPay(p.id)} style={{background:pay===p.id?GL:CARD,borderRadius:12,padding:"12px 14px",marginBottom:8,border:`1.5px solid ${pay===p.id?G:BORDER}`,display:"flex",gap:10,alignItems:"center",cursor:"pointer"}}>
            <span style={{fontSize:22}}>{p.icon}</span>
            <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{p.label}</div><div style={{color:SUB,fontSize:11}}>{p.sub}</div></div>
            <div style={{width:21,height:21,borderRadius:11,border:`2px solid ${pay===p.id?G:"#ccc"}`,background:pay===p.id?G:"transparent",display:"flex",alignItems:"center",justifyContent:"center"}}>
              {pay===p.id&&<span style={{color:"white",fontSize:12}}>✓</span>}
            </div>
          </div>
        ))}
        <div style={{height:14}}/>
        {processando?(
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:12,padding:"16px",background:GL,borderRadius:13}}>
            <div style={{width:22,height:22,borderRadius:11,border:`3px solid ${G}`,borderTop:"3px solid transparent",animation:"spin 1s linear infinite"}}/>
            <span style={{fontSize:14,color:G,fontWeight:600}}>Processando pagamento...</span>
          </div>
        ):(
          <Btn label={`Pagar R$${total}`} onClick={pagar}/>
        )}
        <div style={{textAlign:"center",color:SUB,fontSize:11,marginTop:9}}>🔒 Pagamento simulado — validação</div>
      </div>
    </div>
  );
};

// ═══ ACOMPANHAMENTO (PRODUTOR) ════════════════════════════════
const AcompanhamentoScreen=({onBack,pedido,onAvaliar,onHome})=>{
  const statusAtual=STATUS_FLOW.find(s=>s.id===pedido?.status)||STATUS_FLOW[0];
  const statusIdx=STATUS_FLOW.findIndex(s=>s.id===pedido?.status)||0;
  const [tempo,setTempo]=useState(0);
  useEffect(()=>{if(pedido?.status==="aguardando"){const t=setInterval(()=>setTempo(s=>s+1),1000);return()=>clearInterval(t);}}, [pedido?.status]);
  const min=Math.floor(tempo/60);const seg=tempo%60;
  if(!pedido)return(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",padding:24,textAlign:"center",color:SUB}}><div style={{fontSize:36,marginBottom:10}}>📭</div><div>Nenhum pedido ativo</div><div style={{marginTop:16,width:"100%"}}><Btn label="Fazer um pedido" onClick={onHome}/></div></div>);
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <Hdr title="Acompanhar pedido" onBack={onBack} right={<div style={{background:"rgba(255,255,255,.2)",borderRadius:20,padding:"3px 10px",fontSize:11,color:"white"}}>Ao vivo</div>}/>
      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 28px"}}>
        {/* Status animado */}
        <div style={{background:CARD,borderRadius:20,padding:"22px 18px",marginBottom:14,textAlign:"center",border:`2px solid ${statusAtual.cor}`,boxShadow:`0 6px 24px ${statusAtual.cor}20`}}>
          <div style={{width:72,height:72,borderRadius:36,background:statusAtual.cor+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:38,margin:"0 auto 12px",animation:statusAtual.id==="aguardando"?"pulse 2s infinite":""}}>
            {statusAtual.icon}
          </div>
          <div style={{fontWeight:800,fontSize:20,color:statusAtual.cor,marginBottom:5}}>{statusAtual.label}</div>
          <div style={{fontSize:13,color:SUB,lineHeight:1.5}}>{statusAtual.desc}</div>
          {statusAtual.id==="aguardando"&&(
            <div style={{marginTop:12,background:BG,borderRadius:10,padding:"8px 14px",display:"inline-block"}}>
              <div style={{fontSize:11,color:SUB}}>Aguardando há</div>
              <div style={{fontWeight:800,fontSize:20,color:ORANGE,fontFamily:"monospace"}}>{String(min).padStart(2,"0")}:{String(seg).padStart(2,"0")}</div>
            </div>
          )}
        </div>
        {/* Timeline */}
        <div style={{background:CARD,borderRadius:16,padding:"16px 14px",marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:14,letterSpacing:1}}>PROGRESSO DO PEDIDO</div>
          {STATUS_FLOW.map((st,i)=>{
            const done=i<statusIdx;const current=i===statusIdx;
            return(<div key={st.id} style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:i<STATUS_FLOW.length-1?16:0}}>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:32,flexShrink:0}}>
                <div style={{width:32,height:32,borderRadius:16,background:done?st.cor:current?st.cor:BORDER,display:"flex",alignItems:"center",justifyContent:"center",fontSize:done?14:16,color:done?"white":current?"white":"#bbb",boxShadow:current?`0 0 0 4px ${st.cor}20`:"none",transition:"all .4s"}}>
                  {done?"✓":st.icon}
                </div>
                {i<STATUS_FLOW.length-1&&<div style={{width:2,height:24,background:done?st.cor:BORDER,marginTop:4,transition:"background .4s"}}/>}
              </div>
              <div style={{flex:1,paddingTop:4}}>
                <div style={{fontWeight:current?800:done?600:400,fontSize:14,color:done?st.cor:current?st.cor:SUB}}>{st.label}</div>
                <div style={{fontSize:11,color:SUB,marginTop:1}}>{st.desc}</div>
                {current&&st.id==="aguardando"&&<div style={{fontSize:11,color:ORANGE,marginTop:2,fontWeight:600}}>● Em análise pelo tratorista</div>}
                {current&&st.id==="confirmado"&&<div style={{fontSize:11,color:G,marginTop:2,fontWeight:600}}>● Tratorista confirmou!</div>}
                {current&&st.id==="andamento"&&<div style={{fontSize:11,color:BLUE,marginTop:2,fontWeight:600}}>● Serviço em execução</div>}
              </div>
            </div>);
          })}
        </div>
        {/* Detalhes */}
        <div style={{background:CARD,borderRadius:16,padding:"14px",marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:10,letterSpacing:1}}>DETALHES DO PEDIDO</div>
          {[["🔧 Serviço",pedido?.servico],["🚜 Tratorista",pedido?.tratoristaName],["📅 Data",pedido?.dia],["🕐 Horário",pedido?.hora],["⏱️ Duração",`${pedido?.horas}h`],["💰 Total",`R$${(pedido?.total||0)+10}`]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${BORDER}`,fontSize:13}}>
              <span style={{color:SUB}}>{k}</span><span style={{fontWeight:600}}>{v||"—"}</span>
            </div>
          ))}
        </div>
        {/* WhatsApp direto com o tratorista */}
        {pedido?.tratoristaFone&&(
          <div style={{marginBottom:14}}>
            <Btn label={`💬 Falar com ${pedido?.tratoristaName?.split(" ")[0]}`} color={WA}
              onClick={()=>window.open(`https://wa.me/55${pedido.tratoristaFone.replace(/\D/g,"")}?text=Olá! Acompanhando meu pedido de ${pedido.servico}.`,"_blank")}/>
          </div>
        )}
        {statusAtual.id==="concluido"?(
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <Btn label="⭐ Avaliar o serviço" onClick={onAvaliar}/>
            <Btn label="Novo pedido" outline onClick={onHome}/>
          </div>
        ):(
          <div style={{background:"#fff8e1",borderRadius:14,padding:"12px 14px",border:"1px solid #ffe082",display:"flex",gap:10,alignItems:"flex-start"}}>
            <span style={{fontSize:22,flexShrink:0}}>💡</span>
            <div style={{fontSize:12,color:SOIL,lineHeight:1.5}}>
              {statusAtual.id==="aguardando"&&"O tratorista tem até 30 min para confirmar. Você será avisado assim que ele responder."}
              {statusAtual.id==="confirmado"&&"Serviço confirmado! Combine os detalhes finais pelo WhatsApp."}
              {statusAtual.id==="andamento"&&"Serviço em execução. Tire fotos para seu registro."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══ AVALIAÇÃO ════════════════════════════════════════════════
const AvaliacaoScreen=({pedido,onFinalizar})=>{
  const [nota,setNota]=useState(0);const [hover,setHover]=useState(0);
  const [coment,setComent]=useState("");const [tags,setTags]=useState([]);
  const [enviado,setEnviado]=useState(false);
  const TAGS_P=["Pontual","Caprichoso","Atencioso","Bom preço","Equipamento ótimo","Recomendo"];
  const TAGS_N=["Atrasou","Serviço ruim","Preço alto","Sem comunicação"];
  const FRASES=["","😞 Muito ruim","😕 Ruim","😐 Regular","😊 Bom","🤩 Excelente!"];
  const enviar=()=>{if(!nota)return;setEnviado(true);setTimeout(()=>onFinalizar({nota,coment,tags}),2000);};
  if(enviado)return(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",background:CARD,padding:32,textAlign:"center"}}><div style={{fontSize:60,marginBottom:14,animation:"popIn .5s ease"}}>🙏</div><div style={{fontWeight:800,fontSize:21,marginBottom:7}}>Avaliação enviada!</div><div style={{color:SUB,fontSize:13}}>Obrigado! Sua opinião ajuda outros produtores.</div></div>);
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
      <div style={{background:G,padding:"18px 17px 42px",textAlign:"center"}}>
        <div style={{color:"rgba(255,255,255,.75)",fontSize:12,marginBottom:3}}>Como foi o serviço?</div>
        <div style={{color:"white",fontWeight:800,fontSize:19}}>Avalie o serviço de {pedido?.tratoristaName?.split(" ")[0]||"tratorista"}</div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"0 17px 24px",marginTop:-22}}>
        <div style={{background:CARD,borderRadius:18,padding:"18px 14px",marginBottom:12,textAlign:"center"}}>
          <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>{pedido?.tratoristaName}</div>
          <div style={{color:SUB,fontSize:12,marginBottom:16}}>{pedido?.servico} · {pedido?.dia}</div>
          <div style={{display:"flex",justifyContent:"center",gap:9,marginBottom:7}} onMouseLeave={()=>setHover(0)}>
            {[1,2,3,4,5].map(i=>(
              <div key={i} onMouseEnter={()=>setHover(i)} onClick={()=>setNota(i)} style={{cursor:"pointer",transform:hover>=i||nota>=i?"scale(1.2)":"scale(1)",transition:"transform .15s"}}>
                <StarSVG size={40} filled={hover>=i||nota>=i}/>
              </div>
            ))}
          </div>
          <div style={{fontSize:14,fontWeight:600,color:nota>0?GOLD:SUB,height:20}}>{FRASES[hover||nota]}</div>
        </div>
        {(nota>=4?TAGS_P:nota>0?TAGS_N:[]).length>0&&(
          <div style={{background:CARD,borderRadius:14,padding:"12px 13px",marginBottom:12}}>
            <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:9}}>O QUE SE DESTACOU?</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
              {(nota>=4?TAGS_P:TAGS_N).map(t=>(
                <button key={t} onClick={()=>setTags(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t])} style={{padding:"6px 12px",borderRadius:20,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",border:`1.5px solid ${tags.includes(t)?G:BORDER}`,background:tags.includes(t)?G:"transparent",color:tags.includes(t)?"white":TEXT}}>{tags.includes(t)?"✓ ":""}{t}</button>
              ))}
            </div>
          </div>
        )}
        {nota>0&&(<div style={{background:CARD,borderRadius:14,padding:"12px 13px",marginBottom:16}}>
          <div style={{fontWeight:700,fontSize:11,color:SUB,marginBottom:7}}>COMENTÁRIO</div>
          <textarea value={coment} onChange={e=>setComent(e.target.value)} placeholder="Conte como foi o serviço..." rows={3} style={{width:"100%",boxSizing:"border-box",padding:"10px 11px",borderRadius:10,border:`1.5px solid ${BORDER}`,fontSize:13,fontFamily:"inherit",outline:"none",resize:"none",background:BG}}/>
        </div>)}
        <Btn label="Enviar avaliação ⭐" disabled={nota===0} onClick={enviar}/>
        <button onClick={()=>onFinalizar(null)} style={{width:"100%",marginTop:9,padding:"9px",background:"none",border:"none",color:SUB,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Pular avaliação</button>
      </div>
    </div>
  );
};

// ═══ APP ROOT ═════════════════════════════════════════════════
export default function App(){
  const [screen,setScreen]       = useState("loading");
  const [tipo,setTipo]           = useState(null);
  const [usuario,setUsuario]     = useState(null);   // usuário logado
  const [tratoristas,setTrat]    = useState([]);     // cadastrados
  const [produtores,setProd]     = useState([]);     // cadastrados
  const [pedidos,setPedidos]     = useState([]);     // todos os pedidos
  const [servicoAtivo,setServ]   = useState(null);
  const [operador,setOp]         = useState(null);
  const [agenda,setAgenda]       = useState(null);
  const [pedidoAtivo,setPedAt]   = useState(null);   // pedido do produtor logado
  const [avaliarItem,setAvItem]  = useState(null);
  const [loadMsg,setLoadMsg]     = useState("Carregando dados...");
  const [showReset,setShowReset] = useState(false);
  const [opIdx,setOpIdx]         = useState(0);

  // ── Carregar dados do storage ao iniciar ──────────────────────
  useEffect(()=>{
    (async()=>{
      setLoadMsg("Carregando cadastros...");
      try{
        const [ts,ps,peds]=await Promise.all([
          dbGet(KEYS.tratoristas),
          dbGet(KEYS.produtores),
          dbGet(KEYS.pedidos),
        ]);
        setTrat(ts||[]);setProd(ps||[]);setPedidos(peds||[]);
      }catch(e){console.error("Erro ao carregar:",e);}
      setScreen("splash");
    })();
  },[]);

  // ── Atualizar pedidos no storage quando mudam ─────────────────
  const savePedidos=async(novos)=>{
    setPedidos(novos);
    await dbSet(KEYS.pedidos,novos);
    // Atualiza pedido ativo do produtor
    if(usuario?.tipo==="produtor"){
      const pa=novos.find(p=>p.produtorId===usuario.id&&p.status!=="recusado"&&p.status!=="concluido");
      setPedAt(pa||null);
    }
  };

  // ── Reload periódico dos pedidos (simula "tempo real") ────────
  useEffect(()=>{
    if(!usuario)return;
    const t=setInterval(async()=>{
      const peds=await dbGet(KEYS.pedidos);
      if(JSON.stringify(peds)!==JSON.stringify(pedidos)){
        setPedidos(peds||[]);
        if(usuario?.tipo==="produtor"){
          const pa=(peds||[]).find(p=>p.produtorId===usuario.id&&p.status!=="recusado"&&p.status!=="concluido");
          setPedAt(pa||null);
        }
      }
    },4000);
    return()=>clearInterval(t);
  },[usuario,pedidos]);

  const todos=[...tratoristas,...produtores];
  const emailExistente=email=>todos.some(u=>u.email.toLowerCase()===email.toLowerCase());
  const navTo=sc=>setScreen(sc);
  const logout=()=>{setUsuario(null);setTipo(null);setServ(null);setOp(null);setAgenda(null);setPedAt(null);setScreen("splash");};

  // ── Registrar produtor ────────────────────────────────────────
  const registrarProdutor=async(dados)=>{
    const novos=[...produtores,dados];
    setProd(novos);await dbSet(KEYS.produtores,novos);
    setUsuario(dados);setTipo("produtor");setScreen("sucesso");
  };

  // ── Registrar tratorista ──────────────────────────────────────
  const registrarTratorista=async(dados)=>{
    const novos=[...tratoristas,dados];
    setTrat(novos);await dbSet(KEYS.tratoristas,novos);
    setUsuario(dados);setTipo("tratorista");setScreen("sucesso");
  };

  // ── Login ─────────────────────────────────────────────────────
  const fazerLogin=user=>{
    setUsuario(user);setTipo(user.tipo);
    if(user.tipo==="produtor"){
      const pa=pedidos.find(p=>p.produtorId===user.id&&p.status!=="recusado"&&p.status!=="concluido");
      setPedAt(pa||null);
    }
    setScreen(user.tipo==="tratorista"?"home_trat":"home_prod");
  };

  // ── Confirmar pedido (após pagamento) ─────────────────────────
  const confirmarPedido=async(ag)=>{
    setAgenda(ag);
    const novoPedido={
      id:uid(),
      produtorId:usuario?.id,
      produtorNome:usuario?.nome,
      fazenda:usuario?.fazenda||"",
      area:usuario?.area||"",
      foneProdutor:usuario?.tel||"",
      tratoristaId:operador?.id,
      tratoristaName:operador?.nome,
      tratoristaFone:operador?.tel||"",
      servico:servicoAtivo?.nome||"Serviço",
      dia:ag.dia,hora:ag.hora,horas:ag.horas,total:ag.total,
      status:"aguardando",
      createdAt:Date.now(),
    };
    const novos=[novoPedido,...pedidos];
    await savePedidos(novos);
    setPedAt(novoPedido);
    // WhatsApp para o tratorista
    const msg=`🚜 *Trator na Hora* — Novo pedido!\n\n👤 Produtor: ${usuario?.nome}\n🏡 Fazenda: ${usuario?.fazenda||"—"}\n🔧 Serviço: ${servicoAtivo?.nome}\n📅 Data: ${ag.dia} às ${ag.hora}\n⏱️ Duração: ${ag.horas}h\n💰 Total: R$${ag.total}\n\nAcesse o app para aceitar ou recusar.`;
    window.open(`https://wa.me/55${operador?.tel?.replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`,"_blank");
    setScreen("acompanhamento");
  };

  // ── Tratorista atualiza status ─────────────────────────────────
  const atualizarPedido=async(pedidoId,novoStatus)=>{
    const novos=pedidos.map(p=>p.id===pedidoId?{...p,status:novoStatus}:p);
    await savePedidos(novos);
  };

  // ── Finalizar avaliação ───────────────────────────────────────
  const finalizarAvaliacao=async(av)=>{
    if(av&&avaliarItem){
      const novos=pedidos.map(p=>p.id===avaliarItem.id?{...p,avaliacao:av,status:"avaliado"}:p);
      await savePedidos(novos);
    }
    setAvItem(null);
    setScreen("home_prod");
  };

  // ── Reset de dados (admin) ─────────────────────────────────────
  const resetarDados=async()=>{
    await dbClear();
    setTrat([]);setProd([]);setPedidos([]);setUsuario(null);setTipo(null);
    setServ(null);setOp(null);setAgenda(null);setPedAt(null);
    setShowReset(false);setScreen("splash");
  };

  const meusPedidos=pedidos.filter(p=>usuario?.tipo==="tratorista"?p.tratoristaId===usuario?.id:p.produtorId===usuario?.id);

  return(
    <div style={{maxWidth:400,margin:"0 auto",height:"100vh",display:"flex",flexDirection:"column",background:CARD,fontFamily:"'Helvetica Neue',Arial,sans-serif",overflow:"hidden",boxShadow:"0 0 48px rgba(0,0,0,.12)",position:"relative"}}>

      {/* Botão admin reset (toque longo no rodapé) */}
      {usuario&&<div style={{position:"fixed",bottom:8,right:8,zIndex:999}}>
        <button onClick={()=>setShowReset(true)} style={{width:28,height:28,borderRadius:14,background:"rgba(0,0,0,.08)",border:"none",cursor:"pointer",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center"}}>⚙️</button>
      </div>}
      {showReset&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",zIndex:1000,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:CARD,borderRadius:"20px 20px 0 0",padding:"24px",width:"100%",maxWidth:400}}>
            <div style={{fontWeight:800,fontSize:18,marginBottom:8}}>⚙️ Admin — Limpar dados</div>
            <div style={{color:SUB,fontSize:13,marginBottom:20,lineHeight:1.6}}>Isso apagará <strong>todos os cadastros e pedidos</strong> para recomeçar os testes.</div>
            <div style={{display:"flex",gap:9}}>
              <div style={{flex:1}}><Btn label="Cancelar" outline onClick={()=>setShowReset(false)}/></div>
              <div style={{flex:1}}><Btn label="🗑️ Limpar tudo" color={RED} onClick={resetarDados}/></div>
            </div>
          </div>
        </div>
      )}

      <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>
        {screen==="loading"         && <Loading msg={loadMsg}/>}
        {screen==="splash"          && <SplashScreen onNext={s=>setScreen(s)}/>}
        {screen==="tipo"            && <TipoScreen onBack={()=>setScreen("splash")} onSelect={t=>{if(t==="login"){setScreen("login")}else{setTipo(t);setScreen(`cad_${t}`);}}}/>}
        {screen==="login"           && <LoginScreen onBack={()=>setScreen("tipo")} todos={todos} onLogado={fazerLogin}/>}
        {screen==="cad_produtor"    && <CadProdutor onBack={()=>setScreen("tipo")} onDone={registrarProdutor} emailExistente={emailExistente}/>}
        {screen==="cad_tratorista"  && <CadTratorista onBack={()=>setScreen("tipo")} onDone={registrarTratorista} emailExistente={emailExistente}/>}
        {screen==="sucesso"         && <SucessoScreen tipo={tipo} nome={usuario?.nome||""} onNext={()=>setScreen(tipo==="tratorista"?"home_trat":"home_prod")}/>}
        {screen==="home_prod"       && <HomeProdutorScreen usuario={usuario} onNav={navTo} onLogout={logout} pedidoAtivo={pedidoAtivo} totalTratoristas={tratoristas.length}/>}
        {screen==="home_trat"       && <HomeTratoristaScreen usuario={usuario} onNav={navTo} onLogout={logout} pedidos={pedidos} atualizarPedido={atualizarPedido}/>}
        {screen==="servicos_menu"   && <ServicosMenuScreen onBack={()=>navTo("home_prod")} onSelect={sv=>{setServ(sv);setScreen("mapa");}}/>}
        {screen==="mapa"            && <MapaScreen onBack={()=>navTo(servicoAtivo?"servicos_menu":"home_prod")} servicoAtivo={servicoAtivo} tratoristas={tratoristas} onSelect={(op,i)=>{setOp(op);setOpIdx(tratoristas.findIndex(t=>t.id===op.id));setScreen("perfil");}}/>}
        {screen==="perfil"          && <PerfilScreen onBack={()=>navTo("mapa")} operador={operador} servicoAtivo={servicoAtivo} onNext={()=>setScreen("agenda")} idx={opIdx}/>}
        {screen==="agenda"          && <AgendaScreen onBack={()=>setScreen("perfil")} servico={servicoAtivo} operador={operador} onNext={ag=>{setAgenda(ag);setScreen("pagamento");}}/>}
        {screen==="pagamento"       && <PagScreen onBack={()=>setScreen("agenda")} servico={servicoAtivo} operador={operador} agenda={agenda} onNext={()=>confirmarPedido(agenda)}/>}
        {screen==="acompanhamento"  && <AcompanhamentoScreen onBack={()=>setScreen("home_prod")} pedido={pedidoAtivo} onAvaliar={()=>{setAvItem(pedidoAtivo);setScreen("avaliacao");}} onHome={()=>{setServ(null);setOp(null);setAgenda(null);setPedAt(null);setScreen("servicos_menu");}}/>}
        {screen==="avaliacao"       && <AvaliacaoScreen pedido={avaliarItem} onFinalizar={finalizarAvaliacao}/>}
        {screen==="historico"       && <div style={{display:"flex",flexDirection:"column",height:"100%",background:BG}}>
          <Hdr title="Histórico 📋" onBack={()=>setScreen(tipo==="tratorista"?"home_trat":"home_prod")}/>
          <div style={{flex:1,overflowY:"auto",padding:"14px"}}>
            {meusPedidos.length===0
              ?<div style={{textAlign:"center",padding:"32px",color:SUB}}><div style={{fontSize:36,marginBottom:10}}>📭</div><div>Nenhum pedido ainda.</div></div>
              :meusPedidos.map(p=>{
                const sv=CATALOGO.find(s=>s.nome===p.servico)||{cor:G,bg:GL,icon:"🚜"};
                const stObj=STATUS_FLOW.find(s=>s.id===p.status)||STATUS_FLOW[0];
                return(<div key={p.id} style={{background:CARD,borderRadius:14,padding:"13px",marginBottom:9,border:`1.5px solid ${BORDER}`}}>
                  <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:8}}>
                    <div style={{width:40,height:40,borderRadius:12,background:sv.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{sv.icon}</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:14}}>{p.servico}</div>
                      <div style={{fontSize:11,color:SUB}}>{tipo==="produtor"?p.tratoristaName:p.produtorNome} · {p.dia}</div>
                    </div>
                    <div style={{background:stObj.cor+"18",borderRadius:20,padding:"3px 9px",fontSize:10,fontWeight:700,color:stObj.cor}}>{stObj.icon} {stObj.label}</div>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:SUB}}>
                    <span>⏱️ {p.horas}h · R${(p.total||0)+10}</span>
                    {p.avaliacao&&<span style={{color:GOLD}}>{"⭐".repeat(p.avaliacao.nota)}</span>}
                  </div>
                </div>);
              })
            }
          </div>
        </div>}
      </div>
      <style>{`
        @keyframes popIn{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        ::-webkit-scrollbar{display:none}*{box-sizing:border-box}select option{color:#1a1a1a}
      `}</style>
    </div>
  );
}
