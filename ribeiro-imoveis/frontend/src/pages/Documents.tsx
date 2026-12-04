import { useEffect, useState } from "react";
import { Download, FilePlus2, FileText, RefreshCw, Trash2 } from "lucide-react";
import { api, getToken } from "../services/api";

type Doc = { id:string; fileName:string; mimeType:string; sizeBytes:number|string; uploadedAt:string };
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3333/api";

export default function Documents(){
 const [items,setItems]=useState<Doc[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [uploading,setUploading]=useState(false);
 async function load(){setLoading(true);setError("");try{const result=await api<{items:Doc[]}>("/documents");setItems(result.items);}catch(e){setError(e instanceof Error?e.message:"Falha ao carregar documentos.");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 async function upload(file?:File){
  if(!file)return;
  setError("");
  if(file.size>15*1024*1024){setError("O arquivo ultrapassa o limite de 15 MB.");return;}
  setUploading(true);
  try{
   const response=await fetch(`${API_URL}/documents`,{method:"POST",headers:{Authorization:`Bearer ${getToken()}`,"Content-Type":file.type||"application/octet-stream","x-file-name":encodeURIComponent(file.name)},body:file});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.message||"Falha ao enviar arquivo.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Falha ao enviar arquivo.");}
  finally{setUploading(false);}
 }
 async function download(item:Doc){
  try{
   const response=await fetch(`${API_URL}/documents/${item.id}/download`,{headers:{Authorization:`Bearer ${getToken()}`}});
   if(!response.ok)throw new Error("Não foi possível baixar o documento.");
   const blob=await response.blob();const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=item.fileName;anchor.click();URL.revokeObjectURL(url);
  }catch(e){setError(e instanceof Error?e.message:"Falha ao baixar documento.");}
 }
 async function remove(item:Doc){
  if(!window.confirm(`Excluir o documento "${item.fileName}"?`))return;
  try{await api(`/documents/${item.id}`,{method:"DELETE"});await load();}catch(e){setError(e instanceof Error?e.message:"Falha ao excluir documento.");}
 }
 return <div className="page-stack">
  <section className="page-heading"><div><div className="eyebrow">ARQUIVOS INTERNOS</div><h1>Documentos</h1><p>Envie e organize documentos vinculados ao sistema. Limite de 15 MB por arquivo.</p></div>
   <label className={`primary-button compact upload-button ${uploading?"disabled":""}`}><FilePlus2 size={17}/>{uploading?"Enviando...":"Enviar documento"}<input type="file" hidden disabled={uploading} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onChange={e=>{void upload(e.target.files?.[0]);e.currentTarget.value="";}}/></label>
  </section>
  {error&&<div className="form-error inline-error">{error}</div>}
  <section className="data-panel"><div className="data-toolbar"><strong>Arquivos cadastrados</strong><button className="icon-button" onClick={load} title="Atualizar"><RefreshCw size={17}/></button><span className="record-count">{items.length} documentos</span></div>
   {loading?<div className="empty-state">Carregando...</div>:items.length===0?<div className="empty-state">Nenhum documento enviado ainda.</div>:
   <div className="document-list">{items.map(item=><div className="document-row" key={item.id}><div className="document-icon"><FileText size={20}/></div><div className="document-info"><strong>{item.fileName}</strong><span>{item.mimeType} · {(Number(item.sizeBytes)/1024/1024).toFixed(2)} MB · {new Date(item.uploadedAt).toLocaleDateString("pt-BR")}</span></div><button className="icon-button" onClick={()=>download(item)} title="Baixar"><Download size={17}/></button><button className="icon-button danger-icon" onClick={()=>remove(item)} title="Excluir"><Trash2 size={16}/></button></div>)}</div>}
  </section>
  <p className="field-help">Os arquivos ficam no armazenamento privado local do backend. Para produção, configure um volume persistente e backups protegidos antes de guardar documentos reais.</p>
 </div>;
}
