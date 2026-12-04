import { FormEvent, useEffect, useState } from "react";
import { Plus, ShieldCheck, Users } from "lucide-react";
import { api } from "../services/api";

type Permission={id:string;key:string;description:string|null};
type Role={id:string;name:string;description:string|null;permissions:{permission:Permission}[]};
type Department={id:string;name:string;active:boolean};
type Phase={id:string;code:string;title:string;description:string|null;order:number};

export default function Settings(){
 const [roles,setRoles]=useState<Role[]>([]);const [departments,setDepartments]=useState<Department[]>([]);const [permissions,setPermissions]=useState<Permission[]>([]);const [phases,setPhases]=useState<Phase[]>([]);
 const [roleName,setRoleName]=useState("");const [roleDescription,setRoleDescription]=useState("");const [selected,setSelected]=useState<string[]>([]);
 const [departmentName,setDepartmentName]=useState("");const [error,setError]=useState("");const [saving,setSaving]=useState(false);
 async function load(){try{const [data,phaseData]=await Promise.all([api<{roles:Role[];departments:Department[];permissions:Permission[]}>("/roles"),api<{items:Phase[]}>("/process-phases")]);setRoles(data.roles);setDepartments(data.departments);setPermissions(data.permissions);setPhases(phaseData.items);}catch(e){setError(e instanceof Error?e.message:"Falha ao carregar configurações.");}}
 async function savePhase(phase:Phase){try{await api(`/process-phases/${phase.id}`,{method:"PATCH",body:JSON.stringify({title:phase.title,description:phase.description})});}catch(e){setError(e instanceof Error?e.message:"Falha ao atualizar fase.");}}
 useEffect(()=>{void load();},[]);
 async function createRole(event:FormEvent){event.preventDefault();setSaving(true);setError("");try{await api("/roles",{method:"POST",body:JSON.stringify({name:roleName,description:roleDescription,permissionIds:selected})});setRoleName("");setRoleDescription("");setSelected([]);await load();}catch(e){setError(e instanceof Error?e.message:"Falha ao criar perfil.");}finally{setSaving(false);}}
 async function createDepartment(event:FormEvent){event.preventDefault();setSaving(true);setError("");try{await api("/departments",{method:"POST",body:JSON.stringify({name:departmentName})});setDepartmentName("");await load();}catch(e){setError(e instanceof Error?e.message:"Falha ao criar departamento.");}finally{setSaving(false);}}
 return <div className="page-stack">
  <section className="page-heading"><div><div className="eyebrow">ADMINISTRAÇÃO DO SISTEMA</div><h1>Configurações</h1><p>Gerencie perfis de acesso e departamentos.</p></div></section>
  {error&&<div className="form-error inline-error">{error}</div>}
  <div className="settings-grid">
   <section className="data-panel settings-panel"><div className="settings-title"><ShieldCheck size={19}/><div><h2>Perfis e permissões</h2><p>Crie perfis com acesso definido por funcionalidade.</p></div></div>
    <div className="settings-list">{roles.map(role=><div className="settings-item" key={role.id}><strong>{role.name}</strong><span>{role.description||"Sem descrição"}</span><small>{role.permissions.length} permissões</small></div>)}</div>
    <form className="settings-form" onSubmit={createRole}><h3>Novo perfil</h3><label>Nome do perfil<input required value={roleName} onChange={e=>setRoleName(e.target.value)}/></label><label>Descrição<input value={roleDescription} onChange={e=>setRoleDescription(e.target.value)}/></label><div className="permission-grid">{permissions.map(permission=><label key={permission.id}><input type="checkbox" checked={selected.includes(permission.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,permission.id]:v.filter(id=>id!==permission.id))}/><span>{permission.description||permission.key}</span></label>)}</div><button className="primary-button" disabled={saving}><Plus size={15}/> Criar perfil</button></form>
   </section>
   <section className="data-panel settings-panel"><div className="settings-title"><Users size={19}/><div><h2>Departamentos</h2><p>Organize os usuários por área.</p></div></div>
    <div className="settings-list">{departments.map(department=><div className="settings-item" key={department.id}><strong>{department.name}</strong><span>{department.active?"Ativo":"Inativo"}</span></div>)}</div>
    <form className="settings-form" onSubmit={createDepartment}><h3>Novo departamento</h3><label>Nome<input required value={departmentName} onChange={e=>setDepartmentName(e.target.value)}/></label><button className="primary-button" disabled={saving}><Plus size={15}/> Criar departamento</button></form>
   </section>
   <section className="data-panel settings-panel phase-settings"><div className="settings-title"><ShieldCheck size={19}/><div><h2>Fases da locação</h2><p>Os códigos F1–F13 já estão cadastrados. Ajuste os títulos conforme o procedimento oficial da imobiliária.</p></div></div>
    <div className="phase-list">{phases.map(phase=><div className="phase-edit" key={phase.id}><strong>{phase.code}</strong><input value={phase.title} onChange={e=>setPhases(v=>v.map(p=>p.id===phase.id?{...p,title:e.target.value}:p))}/><button className="secondary-button" onClick={()=>savePhase(phase)}>Salvar</button></div>)}</div>
   </section>
  </div>
 </div>;
}
