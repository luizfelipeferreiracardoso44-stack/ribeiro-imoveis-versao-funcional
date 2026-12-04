import { FormEvent, useEffect, useMemo, useState } from "react";
import { Plus, Search, RefreshCw, Pencil, Archive, X, Clock3, KeyRound } from "lucide-react";
import { api } from "../services/api";

type Field = { key: string; label: string; type?: "text"|"email"|"number"|"date"|"datetime-local"|"select"|"multi-select"|"textarea"; options?: string[]; required?: boolean; };
type Config = { endpoint: string; title: string; fields: Field[]; columns: string[]; labels: Record<string,string>; };
const enumLabels: Record<string,string> = {
  OWNER:"Proprietário", TENANT:"Locatário", APPLICANT:"Pretendente", FINANCIAL_RESPONSIBLE:"Responsável financeiro", OTHER:"Outro",
  HOUSE:"Casa", APARTMENT:"Apartamento", COMMERCIAL:"Comercial", LAND:"Terreno", RURAL:"Rural",
  AVAILABLE:"Disponível", RESERVED:"Reservado", RENTAL_PROCESS:"Em locação", RENTED:"Alugado", INACTIVE:"Inativo",
  DRAFT:"Rascunho", PENDING_SIGNATURE:"Aguardando assinatura", ACTIVE:"Ativo", ENDED:"Encerrado", CANCELED:"Cancelado",
  SCHEDULED:"Agendado", CONFIRMED:"Confirmado", COMPLETED:"Concluído", RESCHEDULED:"Reagendado",
  INCOME:"Receita", EXPENSE:"Despesa", PENDING:"Pendente", RECEIVED:"Recebido", PAID:"Pago", OVERDUE:"Atrasado",
  IN_PROGRESS:"Em andamento", ON_HOLD:"Em espera", BLOCKED:"Bloqueado", NOT_APPLICABLE:"Não se aplica", OPEN:"Aberta", RESOLVED:"Resolvida",
  LOFT:"Loft", CREDPAGO:"CredPago", PORTO_SEGURO:"Porto Seguro", TOKIO_MARINE:"Tokio Marine", YELUM:"Yelum"
};
const configs: Record<string,Config> = {
  clientes:{endpoint:"clients",title:"Clientes",fields:[
    {key:"fullName",label:"Nome completo",required:true},{key:"type",label:"Tipo",type:"select",options:["OWNER","TENANT","APPLICANT","FINANCIAL_RESPONSIBLE","OTHER"],required:true},
    {key:"document",label:"CPF/CNPJ"},{key:"email",label:"E-mail",type:"email"},{key:"phone",label:"Telefone"},{key:"whatsapp",label:"WhatsApp"},
    {key:"birthDate",label:"Data de nascimento",type:"date"},{key:"address",label:"Endereço"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["fullName","type","document","phone","email"],labels:{fullName:"Nome",type:"Tipo",document:"CPF/CNPJ",phone:"Telefone",email:"E-mail"}},
  imoveis:{endpoint:"properties",title:"Imóveis",fields:[
    {key:"code",label:"Código",required:true},{key:"type",label:"Tipo",type:"select",options:["HOUSE","APARTMENT","COMMERCIAL","LAND","RURAL","OTHER"],required:true},
    {key:"status",label:"Situação",type:"select",options:["AVAILABLE","RESERVED","RENTAL_PROCESS","RENTED","INACTIVE"]},
    {key:"street",label:"Rua",required:true},{key:"number",label:"Número"},{key:"complement",label:"Complemento"},{key:"neighborhood",label:"Bairro",required:true},
    {key:"city",label:"Cidade"},{key:"state",label:"UF"},{key:"postalCode",label:"CEP"},{key:"bedrooms",label:"Quartos",type:"number"},{key:"bathrooms",label:"Banheiros",type:"number"},
    {key:"parkingSpaces",label:"Vagas",type:"number"},{key:"builtArea",label:"Área construída (m²)",type:"number"},{key:"totalArea",label:"Área total (m²)",type:"number"},
    {key:"ownerIds",label:"Proprietários vinculados",type:"multi-select"},{key:"rentAmount",label:"Aluguel (R$)",type:"number",required:true},{key:"condominiumAmount",label:"Condomínio (R$)",type:"number"},{key:"iptuAmount",label:"IPTU (R$)",type:"number"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["code","type","status","street","neighborhood","rentAmount"],labels:{code:"Código",type:"Tipo",status:"Situação",street:"Endereço",neighborhood:"Bairro",rentAmount:"Aluguel"}},
  contratos:{endpoint:"contracts",title:"Contratos",fields:[
    {key:"number",label:"Número do contrato",required:true},{key:"propertyId",label:"ID do imóvel",required:true},{key:"ownerId",label:"ID do proprietário",required:true},{key:"tenantId",label:"ID do locatário",required:true},
    {key:"status",label:"Situação",type:"select",options:["DRAFT","PENDING_SIGNATURE","ACTIVE","ENDED","CANCELED"]},{key:"startDate",label:"Início",type:"date"},{key:"endDate",label:"Fim",type:"date"},
    {key:"rentAmount",label:"Valor do aluguel (R$)",type:"number",required:true},{key:"dueDay",label:"Dia de vencimento",type:"number"},{key:"adjustmentIndex",label:"Índice de reajuste"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["number","status","rentAmount","startDate","endDate"],labels:{number:"Contrato",status:"Situação",rentAmount:"Aluguel",startDate:"Início",endDate:"Fim"}},
  agendamentos:{endpoint:"appointments",title:"Agendamentos",fields:[
    {key:"propertyId",label:"ID do imóvel",required:true},{key:"clientId",label:"ID do cliente",required:true},{key:"assigneeId",label:"ID do responsável",required:true},
    {key:"startsAt",label:"Início",type:"datetime-local",required:true},{key:"endsAt",label:"Fim",type:"datetime-local",required:true},
    {key:"status",label:"Situação",type:"select",options:["SCHEDULED","CONFIRMED","COMPLETED","CANCELED","RESCHEDULED"]},{key:"result",label:"Resultado"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["startsAt","status","result"],labels:{startsAt:"Data e hora",status:"Situação",result:"Resultado"}},
  financeiro:{endpoint:"financial",title:"Financeiro",fields:[
    {key:"description",label:"Descrição",required:true},{key:"category",label:"Categoria",required:true},{key:"type",label:"Tipo",type:"select",options:["INCOME","EXPENSE"],required:true},
    {key:"amount",label:"Valor (R$)",type:"number",required:true},{key:"competenceAt",label:"Competência",type:"date",required:true},{key:"dueAt",label:"Vencimento",type:"date",required:true},
    {key:"paidAt",label:"Data de pagamento",type:"date"},{key:"paymentMethod",label:"Forma de pagamento"},{key:"status",label:"Situação",type:"select",options:["PENDING","RECEIVED","PAID","OVERDUE","CANCELED"]},
    {key:"contractId",label:"ID do contrato"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["description","category","type","amount","dueAt","status"],labels:{description:"Descrição",category:"Categoria",type:"Tipo",amount:"Valor",dueAt:"Vencimento",status:"Situação"}},
  processos:{endpoint:"processes",title:"Processos de locação",fields:[
    {key:"propertyId",label:"ID do imóvel",required:true},{key:"tenantId",label:"ID do locatário",required:true},{key:"appointmentId",label:"ID do agendamento"},
    {key:"contractId",label:"ID do contrato"},{key:"status",label:"Situação",type:"select",options:["IN_PROGRESS","COMPLETED","CANCELED","ON_HOLD"]},
    {key:"visitCompletedAt",label:"Visita realizada em",type:"datetime-local"},{key:"keysDeliveredAt",label:"Chaves entregues em",type:"datetime-local"},{key:"currentPhaseCode",label:"Fase atual"}],
    columns:["status","currentPhaseCode","sla","visitCompletedAt","keysDeliveredAt"],labels:{status:"Situação",currentPhaseCode:"Fase",sla:"Prazo operacional",visitCompletedAt:"Visita",keysDeliveredAt:"Entrega das chaves"}},
  usuarios:{endpoint:"users",title:"Usuários",fields:[
    {key:"name",label:"Nome",required:true},{key:"email",label:"E-mail",type:"email",required:true},{key:"password",label:"Senha inicial (mínimo 12 caracteres)",required:true},
    {key:"position",label:"Cargo/função"},{key:"roleId",label:"ID do perfil de acesso",required:true},{key:"departmentId",label:"ID do departamento"}],
    columns:["name","email","position","status"],labels:{name:"Nome",email:"E-mail",position:"Função",status:"Situação"}},
  tarefas:{endpoint:"tasks",title:"Tarefas dos processos",fields:[
    {key:"processId",label:"Processo",required:true},{key:"phaseId",label:"Fase",required:true},{key:"title",label:"Tarefa",required:true},{key:"description",label:"Descrição"},
    {key:"departmentId",label:"Departamento"},{key:"assigneeId",label:"Responsável"},{key:"status",label:"Situação",type:"select",options:["PENDING","IN_PROGRESS","COMPLETED","NOT_APPLICABLE","BLOCKED"]},
    {key:"startedAt",label:"Início",type:"datetime-local"},{key:"completedAt",label:"Conclusão",type:"datetime-local"},{key:"dueAt",label:"Prazo",type:"datetime-local"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["title","status","dueAt"],labels:{title:"Tarefa",status:"Situação",dueAt:"Prazo"}},
  ocorrencias:{endpoint:"occurrences",title:"Ocorrências",fields:[
    {key:"processId",label:"ID do processo",required:true},{key:"title",label:"Título",required:true},{key:"reason",label:"Motivo",required:true},{key:"description",label:"Descrição",required:true},
    {key:"departmentId",label:"ID do departamento"},{key:"assigneeId",label:"ID do responsável"},{key:"status",label:"Situação",type:"select",options:["OPEN","RESOLVED"]}],
    columns:["title","reason","status"],labels:{title:"Título",reason:"Motivo",status:"Situação"}},
  garantias:{endpoint:"guarantees",title:"Garantias locatícias",fields:[
    {key:"processId",label:"Processo"},{key:"contractId",label:"Contrato"},{key:"provider",label:"Seguradora/garantidora",type:"select",options:["LOFT","CREDPAGO","PORTO_SEGURO","TOKIO_MARINE","OTHER"],required:true},
    {key:"modality",label:"Modalidade",required:true},{key:"amount",label:"Valor (R$)",type:"number"},{key:"reference",label:"Referência"},{key:"validFrom",label:"Início da vigência",type:"date"},
    {key:"validUntil",label:"Fim da vigência",type:"date"},{key:"status",label:"Situação",required:true},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["provider","modality","amount","validUntil","status"],labels:{provider:"Provedor",modality:"Modalidade",amount:"Valor",validUntil:"Vigência até",status:"Situação"}},
  seguros:{endpoint:"insurances",title:"Seguros incêndio",fields:[
    {key:"processId",label:"Processo"},{key:"contractId",label:"Contrato"},{key:"provider",label:"Seguradora",type:"select",options:["YELUM","PORTO_SEGURO","OTHER"],required:true},
    {key:"amount",label:"Valor (R$)",type:"number"},{key:"policyNumber",label:"Número da apólice"},{key:"validFrom",label:"Início da vigência",type:"date"},{key:"validUntil",label:"Fim da vigência",type:"date"},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["provider","policyNumber","amount","validUntil"],labels:{provider:"Seguradora",policyNumber:"Apólice",amount:"Valor",validUntil:"Vigência até"}},
  feriados:{endpoint:"holidays",title:"Feriados e calendário",fields:[
    {key:"date",label:"Data",type:"date",required:true},{key:"name",label:"Nome do feriado",required:true},{key:"scope",label:"Abrangência",required:true},{key:"active",label:"Ativo",type:"select",options:["true","false"]}],
    columns:["date","name","scope","active"],labels:{date:"Data",name:"Feriado",scope:"Abrangência",active:"Ativo"}},
  manutencoes:{endpoint:"maintenances",title:"Manutenções",fields:[
    {key:"propertyId",label:"ID do imóvel"},{key:"processId",label:"ID do processo"},{key:"description",label:"Descrição",required:true},{key:"assigneeId",label:"ID do responsável"},
    {key:"dueAt",label:"Prazo",type:"date"},{key:"status",label:"Situação",required:true},{key:"notes",label:"Observações",type:"textarea"}],
    columns:["description","status","dueAt"],labels:{description:"Descrição",status:"Situação",dueAt:"Prazo"}}
};
function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return new Date(String(value)).toLocaleString("pt-BR");
  const text = String(value);
  return enumLabels[text] || text;
}

export default function ResourcePage({ module }: { module: string }) {
  const config = configs[module];
  const [items,setItems] = useState<Record<string,any>[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [query,setQuery] = useState("");
  const [editing,setEditing] = useState<Record<string,any>|null>(null);
  const [saving,setSaving] = useState(false);
  const [refresh,setRefresh] = useState(0);
  const [calendarView,setCalendarView] = useState(false);
  const [weekOffset,setWeekOffset] = useState(0);
  const [roles,setRoles] = useState<any[]>([]);
  const [departments,setDepartments] = useState<any[]>([]);
  const [relationOptions,setRelationOptions] = useState<Record<string,{id:string;label:string}[]>>({});
  const fields = useMemo(()=>config?.fields ?? [],[config]);
  const weekDays = useMemo(() => {
    const today = new Date();
    const monday = new Date(today);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) + weekOffset * 7);
    return Array.from({ length: 5 }, (_, index) => {
      const day = new Date(monday);
      day.setDate(monday.getDate() + index);
      return day;
    });
  }, [weekOffset]);

  useEffect(() => {
    if (config?.endpoint !== "users") return;
    api<{ roles: any[]; departments: any[] }>("/roles")
      .then((data) => { setRoles(data.roles); setDepartments(data.departments); })
      .catch((e) => setError(e.message));
  }, [config]);

  useEffect(() => {
    if (!config) return;
    const relationSources: Record<string, string> = {
      propertyId: "/properties", clientId: "/clients", ownerId: "/clients", tenantId: "/clients",
      assigneeId: "/users", processId: "/processes", contractId: "/contracts", appointmentId: "/appointments",
      phaseId: "/process-phases", ownerIds: "/clients",
    };
    const keys = [...new Set(fields.map((field) => field.key).filter((key) => relationSources[key]))];
    if (!keys.length) return;
    Promise.all(keys.map(async (key) => {
      try {
        const result = await api<{items?: any[]}>(relationSources[key]);
        const items = result.items ?? [];
        const filteredItems = key === "ownerIds" ? items.filter((item) => item.type === "OWNER") : items;
        return [key, filteredItems.map((item) => ({
          id: item.id,
          label: item.fullName || item.name || item.number || item.code || item.title || item.email || item.id,
        }))] as const;
      } catch { return [key, []] as const; }
    })).then((entries) => setRelationOptions((current) => ({ ...current, ...Object.fromEntries(entries) })));
  }, [config, fields]);

  useEffect(()=>{
    if(!config) return;
    setLoading(true); setError("");
    const url = config.endpoint === "users" ? "/users" : `/${config.endpoint}?q=${encodeURIComponent(query)}&pageSize=100`;
    api<{items?:Record<string,any>[];roles?:any[];departments?:any[]}>(url)
      .then(data=>{setItems(data.items ?? []); if(data.roles)setRoles(data.roles); if(data.departments)setDepartments(data.departments);})
      .catch(e=>setError(e.message))
      .finally(()=>setLoading(false));
  },[config,query,refresh]);

  if(!config) return <div className="module-placeholder"><h2>Módulo não encontrado</h2></div>;

  function newRecord(){ setEditing({}); }
  function editRecord(item:Record<string,any>){
    const next={...item};
    for(const key of ["propertyId","clientId","assigneeId","ownerId","tenantId","contractId","processId","phaseId","appointmentId","departmentId","roleId"]){
      if(!next[key] && item[key.replace("Id","")]?.id) next[key]=item[key.replace("Id","")].id;
    }
    if(item.role?.id) next.roleId=item.role.id;
    if(item.department?.id) next.departmentId=item.department.id;
    if(item.owners) next.ownerIds=item.owners.map((owner:any)=>owner.clientId);
    for(const field of fields){
      const value=next[field.key];
      if(field.type==="date" && value) next[field.key]=new Date(value).toISOString().slice(0,10);
      if(field.type==="datetime-local" && value) next[field.key]=new Date(new Date(value).getTime()-3*60*60*1000).toISOString().slice(0,16);
      if(field.key==="active" && typeof value==="boolean") next[field.key]=String(value);
    }
    setEditing(next);
  }
  async function save(event:FormEvent){
    event.preventDefault(); if(!editing)return; setSaving(true);setError("");
    const payload={...editing};
    for(const field of fields){
      const value=payload[field.key];
      if(field.key==="password" && editing.id && !value) { delete payload[field.key]; continue; }
      if(field.type==="number" && value!=="" && value!==null && value!==undefined) payload[field.key]=Number(value);
      if((field.type==="date"||field.type==="datetime-local") && value) payload[field.key]=new Date(value).toISOString();
      if(value==="") payload[field.key]=null;
      if(field.key==="active" && typeof value==="string") payload[field.key]=value==="true";
    }
    try{
      const isEdit=Boolean(editing.id);
      const endpoint=config.endpoint==="users" ? "/users" : `/${config.endpoint}`;
      await api(endpoint+(isEdit?`/${editing.id}`:""),{method:isEdit?"PATCH":"POST",body:JSON.stringify(payload)});
      setEditing(null);setRefresh(v=>v+1);
    }catch(e){setError(e instanceof Error?e.message:"Falha ao salvar.");}
    finally{setSaving(false);}
  }
  async function archive(item:Record<string,any>){
    if(!window.confirm("Deseja arquivar este registro?"))return;
    try{await api(`/${config.endpoint}/${item.id}`,{method:"DELETE"});setRefresh(v=>v+1);}
    catch(e){setError(e instanceof Error?e.message:"Falha ao arquivar.");}
  }

  async function registerProcessEvent(item: Record<string, any>, event: "register-visit" | "register-keys") {
    const label = event === "register-visit" ? "Registrar visita realizada agora?" : "Registrar entrega das chaves agora?";
    if (!window.confirm(label)) return;
    try {
      await api(`/processes/${item.id}/${event}`, { method: "POST", body: "{}" });
      setRefresh((value) => value + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível registrar o evento.");
    }
  }

  return <div className="page-stack">
    <section className="page-heading"><div><div className="eyebrow">GESTÃO ADMINISTRATIVA</div><h1>{config.title}</h1><p>Cadastros conectados à API e ao banco de dados.</p></div><div className="heading-actions">{config.endpoint==="appointments"&&<button className="secondary-button" onClick={()=>setCalendarView(v=>!v)}>{calendarView?"Ver lista":"Ver calendário"}</button>}<button className="primary-button compact" onClick={newRecord}><Plus size={17}/> Novo cadastro</button></div></section>
    <section className="data-panel">
      <div className="data-toolbar"><div className="data-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar registros..."/></div><button className="icon-button" onClick={()=>setRefresh(v=>v+1)} title="Atualizar"><RefreshCw size={17}/></button><span className="record-count">{items.length} registros</span></div>
      {error && <div className="form-error inline-error">{error}</div>}
      {loading?<div className="empty-state">Carregando dados...</div>:items.length===0?<div className="empty-state">Nenhum registro encontrado. Use “Novo cadastro” para começar.</div>:
      config.endpoint==="appointments"&&calendarView?
        <div className="calendar-wrap"><div className="calendar-controls"><button className="secondary-button" onClick={()=>setWeekOffset(v=>v-1)}>Semana anterior</button><strong>{weekDays[0].toLocaleDateString("pt-BR")} a {weekDays[4].toLocaleDateString("pt-BR")}</strong><button className="secondary-button" onClick={()=>setWeekOffset(v=>v+1)}>Próxima semana</button></div><div className="calendar-grid">{weekDays.map(day=><section className="calendar-day" key={day.toISOString()}><header><strong>{day.toLocaleDateString("pt-BR",{weekday:"long"})}</strong><span>{day.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</span></header>{items.filter(item=>new Date(item.startsAt).toDateString()===day.toDateString()).map(item=><article className="calendar-event" key={item.id}><strong>{new Date(item.startsAt).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</strong><span>{item.property?.code||item.property?.street||"Imóvel"}</span><small>{item.client?.fullName||"Cliente"} · {item.status}</small></article>)}</section>)}</div></div>:
      <div className="table-wrap"><table className="data-table"><thead><tr>{config.columns.map(c=><th key={c}>{config.labels[c]||c}</th>)}<th>Ações</th></tr></thead><tbody>
        {items.map(item=><tr key={item.id}>{config.columns.map(c=><td key={c}>{c==="sla"&&item.sla?<span className={`sla-pill ${String(item.sla.status).toLowerCase()}`}>{item.sla.status==="GREEN"?"No prazo":item.sla.status==="YELLOW"?"Atenção":item.sla.status==="RED"?"Atrasado":"Aguardando visita"}{item.sla.elapsedHours?` · ${item.sla.elapsedHours}h`:""}</span>:display(item[c])}</td>)}<td><div className="table-actions">{config.endpoint==="processes"&&!item.visitCompletedAt&&<button className="icon-button" onClick={()=>registerProcessEvent(item,"register-visit")} title="Registrar visita realizada"><Clock3 size={15}/></button>}{config.endpoint==="processes"&&item.visitCompletedAt&&!item.keysDeliveredAt&&<button className="icon-button" onClick={()=>registerProcessEvent(item,"register-keys")} title="Registrar entrega das chaves"><KeyRound size={15}/></button>}<button className="icon-button" onClick={()=>editRecord(item)} title="Editar"><Pencil size={15}/></button>{["clients","properties"].includes(config.endpoint)&&<button className="icon-button danger-icon" onClick={()=>archive(item)} title="Arquivar"><Archive size={15}/></button>}</div></td></tr>)}
      </tbody></table></div>}
    </section>
    {editing!==null&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditing(null)}}><section className="edit-modal">
      <div className="modal-heading"><div><span className="eyebrow">{editing.id?"ATUALIZAÇÃO":"NOVO REGISTRO"}</span><h2>{editing.id?"Editar":"Cadastrar"} {config.title.toLowerCase()}</h2></div><button className="icon-button" onClick={()=>setEditing(null)}><X size={18}/></button></div>
      <form onSubmit={save} className="resource-form">
        {fields.map(field=><label className={field.type==="textarea"?"field-wide":""} key={field.key}>{field.label}
          {field.type==="multi-select"?<select multiple value={editing[field.key]??[]} onChange={e=>setEditing(v=>({...v,[field.key]:Array.from(e.currentTarget.selectedOptions,option=>option.value)}))}>{relationOptions[field.key]?.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select>:
          relationOptions[field.key]?<select required={field.required} value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}><option value="">Selecione...</option>{relationOptions[field.key].map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select>:
          field.key==="roleId"?<select required={field.required} value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}><option value="">Selecione o perfil...</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>:
          field.key==="departmentId"?<select value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}><option value="">Sem departamento</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>:
          field.type==="select"?<select required={field.required} value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}><option value="">Selecione...</option>{field.options?.map(o=><option key={o} value={o}>{enumLabels[o]||o}</option>)}</select>:
          field.type==="textarea"?<textarea value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}/>:
          <input required={field.required && !(editing.id && field.key==="password")} type={field.type||"text"} step={field.type==="number"?"0.01":undefined} value={editing[field.key]??""} onChange={e=>setEditing(v=>({...v,[field.key]:e.target.value}))}/>}
        </label>)}
        {config.endpoint==="users"&&<p className="field-help">Para cadastrar usuários, informe os IDs de perfil e departamento retornados pela administração. A senha deve ter pelo menos 12 caracteres.</p>}
        {error&&<div className="form-error field-wide">{error}</div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setEditing(null)}>Cancelar</button><button className="primary-button" disabled={saving}>{saving?"Salvando...":"Salvar registro"}</button></div>
      </form>
    </section></div>}
  </div>;
}
