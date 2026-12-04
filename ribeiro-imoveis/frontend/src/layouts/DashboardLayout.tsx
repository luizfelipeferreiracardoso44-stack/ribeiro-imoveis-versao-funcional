import { NavLink, Outlet } from "react-router-dom";
import {
  Building2, CalendarDays, ChartNoAxesCombined, ClipboardList, FileText,
  LayoutDashboard, Settings, Users, Wallet, ShieldCheck, Bot, Bell, Search,
  ChevronDown, Menu
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken } from "../services/api";

const navigation = [
  { label: "Visão geral", path: "/", icon: LayoutDashboard },
  { label: "Imóveis", path: "/imoveis", icon: Building2 },
  { label: "Clientes", path: "/clientes", icon: Users },
  { label: "Contratos", path: "/contratos", icon: FileText },
  { label: "Agendamentos", path: "/agendamentos", icon: CalendarDays },
  { label: "Financeiro", path: "/financeiro", icon: Wallet },
  { label: "Relatórios", path: "/relatorios", icon: ChartNoAxesCombined },
  { label: "Documentos", path: "/documentos", icon: FileText },
  { label: "Processos de locação", path: "/processos", icon: ClipboardList },
  { label: "Tarefas", path: "/tarefas", icon: ClipboardList },
  { label: "Garantias", path: "/garantias", icon: ShieldCheck },
  { label: "Seguros incêndio", path: "/seguros", icon: ShieldCheck },
];

const management = [
  { label: "Usuários e permissões", path: "/usuarios", icon: ShieldCheck },
  { label: "Ribeiro IA", path: "/ribeiro-ia", icon: Bot },
  { label: "Configurações", path: "/configuracoes", icon: Settings },
  { label: "Feriados", path: "/feriados", icon: CalendarDays },
  { label: "Notificações", path: "/notificacoes", icon: Bell },
  { label: "Auditoria", path: "/auditoria", icon: ShieldCheck },
];

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<{ nome: string; email: string; cargo: string } | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    api<{ usuario: { nome: string; email: string; cargo: string } }>("/auth/me")
      .then((data) => setUser(data.usuario))
      .catch(() => setUser(null));
  }, []);
  function logout() {
    setToken(null);
    navigate("/login", { replace: true });
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Building2 size={22} /></div>
          <div><strong>RIBEIRO</strong><span>IMÓVEIS</span></div>
        </div>
        <div className="workspace"><span className="workspace-dot" /> AMBIENTE ADMINISTRATIVO</div>
        <nav className="nav-groups">
          <span className="nav-caption">OPERAÇÃO</span>
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === "/"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
          <span className="nav-caption nav-caption-spaced">ADMINISTRAÇÃO</span>
          {management.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">RI</div>
          <div className="profile-copy"><strong>{user?.nome ?? "Carregando usuário"}</strong><span>{user?.cargo ?? "Conta autenticada"}</span></div>
          <button className="logout-button" onClick={logout} title="Sair">Sair</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={19} /></button>
          <div className="breadcrumb"><span>Ribeiro Imóveis</span><b>/</b><strong>Painel administrativo</strong></div>
          <div className="topbar-actions">
            <div className="global-search"><Search size={16} /><span>Pesquisar no sistema</span><kbd>⌘ K</kbd></div>
            <NavLink className="icon-button" to="/notificacoes" aria-label="Notificações"><Bell size={18} /></NavLink>
            <div className="topbar-divider" />
            <button className="user-chip" onClick={logout} title="Clique para sair"><div className="avatar small">{user?.nome?.slice(0,2).toUpperCase() ?? "RI"}</div><span>{user?.nome ?? "Usuário"}</span><ChevronDown size={15} /></button>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="app-footer"><span>Ribeiro Imóveis</span><span>Plataforma administrativa · Ambiente de desenvolvimento</span></footer>
      </main>
      {mobileOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />}
    </div>
  );
}
