import { useEffect } from "react";
import { Outlet, Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { roleLabel } from "./ProtectedRoute";
import { buildStaffThemeVars } from "../lib/theme";
import { corValida, degrade2Padrao, usaVisualAlp } from "../lib/cores";
import { carregarFontes } from "../lib/fontes";
import SinoChamados from "./SinoChamados";
import Avisos from "./Avisos";
import Icone from "./Icone";
import { RadioProvider, useRadio } from "../context/RadioContext";
import { useBarSeparado } from "../lib/useBarSeparado";

// O login do restaurante (papel "gestao") entra numa área por vez: Garçom, Cozinha, Bar ou Gestão.
// Os atalhos ficam sempre no topo, pra trocar sem passar pela tela inicial.
function areaAtual(pathname) {
  if (pathname.startsWith("/garcom")) return "garcom";
  if (pathname.startsWith("/cozinha")) return "cozinha";
  if (pathname.startsWith("/caixa")) return "garcom";
  if (pathname.startsWith("/bar")) return "bar";
  if (pathname.startsWith("/radio")) return "radio";
  if (pathname.startsWith("/gestao") && pathname !== "/gestao") return "gestao";
  return null;
}

// Se o navegador (principalmente no celular) bloquear o som do rádio, avisa em qualquer tela.
function AvisoSomRadio() {
  const { conectado, audioBloqueado, tocarParaAtivarSom } = useRadio();
  if (!conectado || !audioBloqueado) return null;
  return (
    <button type="button" className="radio-som-barra" onClick={tocarParaAtivarSom}>
      <Icone nome="volume" /> Toque aqui para ativar o som do rádio
    </button>
  );
}

function ChipRadio({ ativa }) {
  const { conectado, falando } = useRadio();
  return (
    <NavLink to="/radio" className={`area-chip${ativa ? " ativa" : ""}`}>
      Rádio
      {conectado && <span className={`radio-ponto${falando ? " falando" : ""}`} aria-label="rádio ligado" />}
    </NavLink>
  );
}

export default function AppLayout() {
  return (
    <RadioProvider>
      <LayoutInterno />
    </RadioProvider>
  );
}

function LayoutInterno() {
  const { profile, restaurant, signOut } = useAuth();
  const { pathname } = useLocation();
  const telaCheia = pathname === "/gestao/administracao";
  // Área do garçom: no computador ganha letras maiores (no celular nada muda).
  const areaGarcom =
    pathname.startsWith("/garcom") || pathname.startsWith("/gestao/pedidos") || pathname.startsWith("/caixa");
  const area = areaAtual(pathname);
  const loginUnico = profile?.role === "gestao";
  const visualAlp = usaVisualAlp(restaurant);
  const barSeparado = useBarSeparado(restaurant);

  useEffect(carregarFontes, []);

  // Telas da equipe em fundo escuro (inclusive a sobra ao puxar a página no celular).
  useEffect(() => {
    document.body.style.background = visualAlp ? "#051322" : "#080b12";
    return () => {
      document.body.style.background = "";
    };
  }, [visualAlp]);

  useEffect(() => {
    document.title = restaurant?.name || "ALP.pdv";
    const iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = restaurant?.logo_url || "/logo-simbolo.png";
    }
    return () => {
      document.title = "ALP.pdv";
      if (iconLink) iconLink.href = "/logo-simbolo.png";
    };
  }, [restaurant?.name, restaurant?.logo_url]);

  const themeVars = buildStaffThemeVars(restaurant?.cor_primaria);
  const shellStyle = {
    ...themeVars,
    "--degrade-1": corValida(restaurant?.cor_degrade_1) || themeVars["--color-blue-600"],
    "--degrade-2": corValida(restaurant?.cor_degrade_2) || degrade2Padrao(restaurant?.cor_primaria),
  };
  if (restaurant?.background_url) {
    const veu = "rgba(8,11,18,0.93)";
    shellStyle.backgroundImage = `linear-gradient(${veu}, ${veu}), url(${restaurant.background_url})`;
    shellStyle.backgroundSize = "cover";
    shellStyle.backgroundPosition = "center";
    shellStyle.backgroundAttachment = "fixed";
  }

  const brand = (
    <>
      {restaurant?.logo_url ? (
        <div
          className="brand-mark"
          style={{ background: `url(${restaurant.logo_url}) center/cover`, padding: 0 }}
        />
      ) : (
        <div className="brand-mark" style={{ background: "url(/logo-simbolo.png) center/cover", padding: 0 }} />
      )}
      <span className="brand-nome">{restaurant ? restaurant.name : "ALP.pdv"}</span>
    </>
  );

  return (
    <div className={`app-shell equipe${visualAlp ? " alp" : ""}`} style={shellStyle}>
      <header className="topbar">
        {loginUnico ? (
          <Link to="/gestao" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
            {brand}
          </Link>
        ) : (
          <div className="brand">{brand}</div>
        )}
        <div className="topbar-user">
          <SinoChamados />
          {!loginUnico && <span className="topbar-nome">{profile?.full_name}</span>}
          {!loginUnico && profile?.role && <span className="role-badge">{roleLabel(profile.role)}</span>}
          <button className="logout-btn" onClick={signOut}>
            Sair
          </button>
        </div>
      </header>

      {loginUnico && pathname !== "/gestao" && (
        <nav className="area-nav" aria-label="Áreas do restaurante">
          <NavLink to="/garcom" className={`area-chip${area === "garcom" ? " ativa" : ""}`}>
            Garçom
          </NavLink>
          <NavLink to="/cozinha" className={`area-chip${area === "cozinha" ? " ativa" : ""}`}>
            Cozinha
          </NavLink>
          {barSeparado && (
            <NavLink to="/bar" className={`area-chip${area === "bar" ? " ativa" : ""}`}>
              Bar
            </NavLink>
          )}
          <NavLink to="/gestao/administracao" className={`area-chip${area === "gestao" ? " ativa" : ""}`}>
            Gestão
          </NavLink>
          <ChipRadio ativa={area === "radio"} />
        </nav>
      )}

      <AvisoSomRadio />
      <Avisos />

      <main
        className={`page-content${telaCheia ? " page-content--cheia" : ""}${areaGarcom ? " page-content--garcom" : ""}`}
      >
        <Outlet context={{ barSeparado }} />
      </main>
    </div>
  );
}
