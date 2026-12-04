import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import ResourcePage from "./pages/ResourcePage";
import Documents from "./pages/Documents";
import Settings from "./pages/Settings";
import Notifications from "./pages/Notifications";
import Audit from "./pages/Audit";
import Reports from "./pages/Reports";
import ModulePage from "./pages/ModulePage";
import { getToken } from "./services/api";

function PrivateArea({ children }: { children: ReactNode }) {
  return getToken() ? <>{children}</> : <Navigate to="/login" replace />;
}

const resources = [
  ["imoveis","imoveis"],["clientes","clientes"],["contratos","contratos"],
  ["agendamentos","agendamentos"],["financeiro","financeiro"],["processos","processos"],
  ["usuarios","usuarios"],["tarefas","tarefas"],["ocorrencias","ocorrencias"],["manutencoes","manutencoes"],["garantias","garantias"],["seguros","seguros"],["feriados","feriados"],
];

export default function App() {
  return <Routes>
    <Route path="/login" element={getToken() ? <Navigate to="/" replace/> : <Login/>}/>
    <Route element={<PrivateArea><DashboardLayout/></PrivateArea>}>
      <Route index element={<Dashboard/>}/>
      {resources.map(([path,module])=><Route key={path} path={path} element={<ResourcePage module={module}/>}/>)}
      <Route path="documentos" element={<Documents/>}/>
      <Route path="relatorios" element={<Reports/>}/>
      <Route path="configuracoes" element={<Settings/>}/>
      <Route path="notificacoes" element={<Notifications/>}/>
      <Route path="auditoria" element={<Audit/>}/>
      <Route path="ribeiro-ia" element={<ModulePage title="Ribeiro IA" description="A integração de inteligência artificial será ativada em uma etapa posterior."/>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Route>
  </Routes>;
}
