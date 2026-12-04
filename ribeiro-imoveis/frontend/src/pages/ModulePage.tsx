import { Construction, ShieldCheck } from "lucide-react";

type Props = { title: string; description: string };

export default function ModulePage({ title, description }: Props) {
  return (
    <div className="page-stack">
      <section className="page-heading">
        <div><div className="eyebrow">MÓDULO ADMINISTRATIVO</div><h1>{title}</h1><p>{description}</p></div>
      </section>
      <section className="module-placeholder">
        <div className="placeholder-icon"><Construction size={26} /></div>
        <span className="placeholder-label">ESTRUTURA INICIAL</span>
        <h2>Módulo reservado para implementação</h2>
        <p>Esta área já está integrada à navegação. As funcionalidades serão desenvolvidas com validação, API, persistência no PostgreSQL e controle de permissões. Nenhum registro fictício será apresentado como dado real.</p>
        <div className="placeholder-foot"><ShieldCheck size={16} /><span>Implementação incremental e auditável</span></div>
      </section>
    </div>
  );
}
