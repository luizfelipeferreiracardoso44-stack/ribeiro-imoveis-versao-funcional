import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { api } from "../services/api";
type Notification={id:string;title:string;message:string;readAt:string|null;createdAt:string};
export default function Notifications(){
 const [items,setItems]=useState<Notification[]>([]);const [error,setError]=useState("");
 async function load(){try{const result=await api<{items:Notification[]}>("/notifications");setItems(result.items);}catch(e){setError(e instanceof Error?e.message:"Falha ao carregar notificações.");}}
 useEffect(()=>{void load();},[]);
 async function markRead(id:string){try{await api(`/notifications/${id}/read`,{method:"PATCH"});await load();}catch(e){setError(e instanceof Error?e.message:"Falha ao atualizar notificação.");}}
 return <div className="page-stack"><section className="page-heading"><div><div className="eyebrow">CENTRAL DE AVISOS</div><h1>Notificações</h1><p>Acompanhe alertas enviados para sua conta.</p></div></section>{error&&<div className="form-error">{error}</div>}<section className="data-panel">{items.length===0?<div className="empty-state"><Bell size={22}/><p>Nenhuma notificação cadastrada.</p></div>:items.map(item=><div className={`notification-row ${item.readAt?"read":""}`} key={item.id}><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString("pt-BR")}</small></div>{!item.readAt&&<button className="secondary-button" onClick={()=>markRead(item.id)}><Check size={15}/> Marcar como lida</button>}</div>)}</section></div>;
}
