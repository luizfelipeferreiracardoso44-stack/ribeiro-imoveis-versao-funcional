import { useEffect, useState } from "react";
import { ArrowUpRight, Building2, CalendarClock, ClipboardCheck, FileText, CircleAlert, Wallet, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

type Summary={properties:number;activeContracts:number;processes:number;upcomingAppointments:number;pendingFinancialAmount:number|string;overdueFinancialEntries:number;openOccurrences:number};
const shortcuts=[
  {label:"Cadastrar imóvel",detail:"Adicionar um imóvel ao portfólio",icon:Building2,path:"/imoveis"},
  {label:"Novo cliente",detail:"Cadastrar proprietário ou interessado",icon:ArrowUpRight,path:"/clientes"},
  {label:"Acompanhar locações",detail:"Abrir processos em andamento",icon:ClipboardCheck,path:"/processos"},
  {label:"Ver agenda",detail:"Consultar visitas e compromissos",icon:CalendarClock,path:"/agendamentos"},
];
export default function Dashboard(){
 const [data,setData]=useState<Summary|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 async function load(){setLoading(true);setError("");try{setData(await api<Summary>("/dashboard/summary"));}catch(e){setError(e instanceof Error?e.message:"Não foi possível carregar os indicadores.");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 const money=Number(data?.pendingFinancialAmount||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
 return <div className="page-stack">
  <section className="page-heading"><div><div className="eyebrow">PAINEL DE CONTROLE</div><h1>Visão geral</h1><p>Acompanhe a operação da Ribeiro Imóveis em um só lugar.</p></div><button className="secondary-button" onClick={load}><RefreshCw size={16}/> Atualizar</button></section>
  <section className="welcome-panel"><div className="welcome-copy"><span className="welcome-kicker">RIBEIRO IMÓVEIS · GESTÃO</span><h2>Gestão clara.<br/><em>Decisões melhores.</em></h2><p>Indicadores operacionais consolidados a partir dos registros do sistema.</p></div><div className="welcome-art" aria-hidden="true"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><Building2 size={82} strokeWidth={0.8}/></div></section>
  {error&&<div className="form-error inline-error">{error}</div>}
  <section className="section-block"><div className="section-heading"><div><h2>Indicadores operacionais</h2><p>Dados atuais do banco de dados.</p></div><span className="live-tag"><i/> {loading?"ATUALIZANDO":"DADOS DO SISTEMA"}</span></div>
   <div className="metrics-grid">
    {[{label:"Imóveis cadastrados",value:data?.properties??"—",icon:Building2},{label:"Contratos ativos",value:data?.activeContracts??"—",icon:FileText},{label:"Locações em andamento",value:data?.processes??"—",icon:ClipboardCheck},{label:"Próximos agendamentos",value:data?.upcomingAppointments??"—",icon:CalendarClock},{label:"Financeiro pendente",value:data?money:"—",icon:Wallet},{label:"Lançamentos vencidos",value:data?.overdueFinancialEntries??"—",icon:CircleAlert},{label:"Ocorrências abertas",value:data?.openOccurrences??"—",icon:CircleAlert}].map(({label,value,icon:Icon})=><div className="metric-card" key={label}><div className="metric-top"><span>{label}</span><Icon size={18}/></div><div className="metric-value">{value}</div><span className="metric-note">Atualizado sob demanda</span></div>)}
   </div>
  </section>
  <section className="section-block"><div className="section-heading"><div><h2>Acesso rápido</h2><p>Atalhos para as áreas principais do sistema.</p></div></div><div className="shortcuts-grid">{shortcuts.map(({label,detail,icon:Icon,path})=><Link to={path} className="shortcut-card" key={label}><div className="shortcut-icon"><Icon size={19}/></div><div><strong>{label}</strong><span>{detail}</span></div><ArrowUpRight size={17} className="shortcut-arrow"/></Link>)}</div></section>
 </div>;
}
