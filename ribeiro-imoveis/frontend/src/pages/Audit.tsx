import { useEffect, useState } from "react";
import { api } from "../services/api";
type AuditItem={id:string;entity:string;entityId:string;action:string;createdAt:string;actor:{name:string;email:string}};
export default function Audit(){
 const [items,setItems]=useState<AuditItem[]>([]);const [error,setError]=useState("");
 useEffect(()=>{api<{items:AuditItem[]}>("/audit").then(v=>setItems(v.items)).catch(e=>setError(e.message));},[]);
 return <div className="page-stack"><section className="page-heading"><div><div className="eyebrow">SEGURANÇA E RASTREABILIDADE</div><h1>Auditoria</h1><p>Histórico de ações registradas no sistema.</p></div></section>{error&&<div className="form-error">{error}</div>}<section className="data-panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>Data</th><th>Usuário</th><th>Entidade</th><th>Ação</th><th>Identificador</th></tr></thead><tbody>{items.map(item=><tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("pt-BR")}</td><td>{item.actor?.name??"—"}</td><td>{item.entity}</td><td>{item.action}</td><td>{item.entityId}</td></tr>)}</tbody></table></div>{items.length===0&&!error&&<div className="empty-state">Nenhum evento de auditoria registrado.</div>}</section></div>;
}
