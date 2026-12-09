import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { AdminGateProvider } from "./context/AdminGateContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import HomeRedirect from "./components/HomeRedirect";
import QrEntrada from "./components/QrEntrada";
import ComandaCliente from "./pages/cliente/ComandaCliente";
import CardapioDigitalAdmin from "./pages/gestao/CardapioDigitalAdmin";

import Login from "./pages/Login";
import SuperAdminLayout from "./components/SuperAdminLayout";
import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard";
import SuperAdminRestauranteVisual from "./pages/superadmin/SuperAdminRestauranteVisual";
import GarcomHome from "./pages/garcom/GarcomHome";
import CozinhaHome from "./pages/cozinha/CozinhaHome";
import RadioHome from "./pages/radio/RadioHome";
import CaixaHome from "./pages/caixa/CaixaHome";
import GestaoHome from "./pages/gestao/GestaoHome";
import AdministracaoHome from "./pages/gestao/AdministracaoHome";
import CardapioAdmin from "./pages/gestao/CardapioAdmin";
import ComandasFisicasAdmin from "./pages/gestao/ComandasFisicasAdmin";
import InsumosAdmin from "./pages/gestao/InsumosAdmin";
import ReceitasAdmin from "./pages/gestao/ReceitasAdmin";
import ReceitaProdutoEditor from "./pages/gestao/ReceitaProdutoEditor";
import RelatoriosAdmin from "./pages/gestao/RelatoriosAdmin";
import IdentidadeVisualAdmin from "./pages/gestao/IdentidadeVisualAdmin";
import CaixinhaAdmin from "./pages/gestao/CaixinhaAdmin";
import FidelidadeAdmin from "./pages/gestao/FidelidadeAdmin";
import ImpressaoAdmin from "./pages/gestao/ImpressaoAdmin";
import FuncionamentoAdmin from "./pages/gestao/FuncionamentoAdmin";
import ComandasAbertasAdmin from "./pages/gestao/ComandasAbertasAdmin";
import PagamentoPixAdmin from "./pages/gestao/PagamentoPixAdmin";
import HistoricoPedidosAdmin from "./pages/gestao/HistoricoPedidosAdmin";
import ComandaGarcom from "./pages/garcom/ComandaGarcom";
import AbrirComandaPorQR from "./pages/garcom/AbrirComandaPorQR";
import FechamentoCaixa from "./pages/caixa/FechamentoCaixa";

import "./App.css";
import "./equipe.css";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminGateProvider>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />

            <Route path="/garcom/abrir/:comandaFisicaId" element={<QrEntrada />} />
            <Route path="/c/:comandaFisicaId" element={<ComandaCliente />} />

            <Route
              element={
                <ProtectedRoute allowedRoles={["super_admin"]}>
                  <SuperAdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/superadmin" element={<SuperAdminDashboard />} />
              <Route
                path="/superadmin/restaurantes/:restaurantId/visual"
                element={<SuperAdminRestauranteVisual />}
              />
            </Route>

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/garcom"
                element={
                  <ProtectedRoute allowedRoles={["garcom", "gestao"]}>
                    <GarcomHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/garcom/comanda/:comandaId"
                element={
                  <ProtectedRoute allowedRoles={["garcom", "gestao"]}>
                    <ComandaGarcom />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/garcom/abrir-qr/:comandaFisicaId"
                element={
                  <ProtectedRoute allowedRoles={["garcom", "gestao"]}>
                    <AbrirComandaPorQR />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/radio"
                element={
                  <ProtectedRoute allowedRoles={["garcom", "cozinha", "caixa", "gestao"]}>
                    <RadioHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/cozinha"
                element={
                  <ProtectedRoute allowedRoles={["cozinha", "gestao"]}>
                    <CozinhaHome key="cozinha" tela="cozinha" />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/bar"
                element={
                  <ProtectedRoute allowedRoles={["cozinha", "gestao"]}>
                    <CozinhaHome key="bar" tela="bar" />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/caixa"
                element={
                  <ProtectedRoute allowedRoles={["caixa", "garcom", "gestao"]}>
                    <CaixaHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/caixa/comanda/:comandaId"
                element={
                  <ProtectedRoute allowedRoles={["caixa", "garcom", "gestao"]}>
                    <FechamentoCaixa />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <GestaoHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <AdministracaoHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/cardapio"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <CardapioAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/comandas-fisicas"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ComandasFisicasAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/cardapio-digital"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <CardapioDigitalAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/pedidos"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <GarcomHome />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/pedidos/comanda/:comandaId"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ComandaGarcom />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/estoque"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <InsumosAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/estoque/receitas"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ReceitasAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/estoque/receitas/:produtoId"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ReceitaProdutoEditor />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/relatorios"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <RelatoriosAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/identidade-visual"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <IdentidadeVisualAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/comandas-abertas"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ComandasAbertasAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/caixinha"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <CaixinhaAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/fidelidade"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <FidelidadeAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/funcionamento"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <FuncionamentoAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/impressao"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <ImpressaoAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/pix"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <PagamentoPixAdmin />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/gestao/administracao/historico"
                element={
                  <ProtectedRoute allowedRoles={["gestao"]}>
                    <HistoricoPedidosAdmin />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Routes>
        </AdminGateProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
