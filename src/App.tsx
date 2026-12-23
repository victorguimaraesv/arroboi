import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider, useToast } from './components/Toast';
import { BottomNav } from './components/BottomNav';
import { AnnouncePill } from './components/AnnouncePill';
import { SplashScreen } from './components/SplashScreen';
import Home from './pages/Home';
import Auctions from './pages/Auctions';
import CreateLot from './pages/CreateLot';
import AiChat from './pages/AiChat';
import More from './pages/More';
import LotDetail from './pages/LotDetail';
import Messages from './pages/Messages';
import ProfilePage from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import Saved from './pages/Saved';
import Alerts from './pages/Alerts';
import News from './pages/News';
import NewsArticle from './pages/NewsArticle';
import Commercial from './pages/Commercial';
import Groups from './pages/Groups';
import GroupDetail from './pages/GroupDetail';
import Classifieds from './pages/Classifieds';
import { useAppState } from './hooks/useAppState';
import { store } from './lib/store';
import { applyTheme, registerServiceWorker } from './lib/pwa';
import { startReminderWatcher } from './lib/reminders';

const PILL_HIDDEN = ['/ia', '/anunciar', '/publicar', '/mais', '/perfil', '/mensagens', '/salvos', '/alertas', '/noticias', '/comercial', '/grupos', '/classificados'];

function ScrollReset() {
  const location = useLocation();
  useEffect(() => {
    document.querySelectorAll('.scroll-area, main').forEach((element) => {
      if (element instanceof HTMLElement) element.scrollTop = 0;
    });
  }, [location.pathname]);
  return null;
}

function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  if (online) return null;
  return (
    <div className="shrink-0 border-b border-line bg-surface-2 px-4 py-1 text-center text-[9.5px] text-muted">
      Sem conexão — mostrando dados locais em cache. Lotes e mensagens podem estar desatualizados.
    </div>
  );
}

function Shell() {
  const state = useAppState();
  const location = useLocation();
  const toast = useToast();
  const toastRef = useRef(toast.show);
  toastRef.current = toast.show;

  useEffect(() => {
    const override = new URLSearchParams(location.search).get('theme');
    applyTheme(override === 'light' || override === 'dark' ? override : state.theme);
  }, [state.theme, location.search]);

  useEffect(() => {
    void store.hydrate();
    registerServiceWorker();
    // Lembretes vencidos avisam em qualquer rota (uma única instância global).
    return startReminderWatcher((reminder) =>
      toastRef.current(`Lembrete: ${reminder.title}`),
    );
  }, []);

  const hidePill =
    PILL_HIDDEN.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`)) ||
    location.pathname.startsWith('/lote/');

  return (
    <div className="app-outer">
      <div className="app-frame">
        <OfflineBanner />
        <ScrollReset />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/leiloes" element={<Auctions />} />
          <Route path="/publicar" element={<CreateLot />} />
          <Route path="/anunciar" element={<CreateLot />} />
          <Route path="/ia" element={<AiChat />} />
          <Route path="/mais" element={<More />} />
          <Route path="/lote/:id" element={<LotDetail />} />
          <Route path="/mensagens" element={<Messages />} />
          <Route path="/mensagens/:id" element={<Messages />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/perfil/:id" element={<PublicProfile />} />
          <Route path="/salvos" element={<Saved />} />
          <Route path="/alertas" element={<Alerts />} />
          <Route path="/noticias" element={<News />} />
          <Route path="/noticias/:slug" element={<NewsArticle />} />
          <Route path="/grupos" element={<Groups />} />
          <Route path="/grupos/:id" element={<GroupDetail />} />
          <Route path="/classificados" element={<Classifieds />} />
          <Route path="/comercial" element={<Commercial />} />
          <Route path="/planos" element={<Navigate to="/comercial" replace />} />
          <Route path="/midia-kit" element={<Navigate to="/comercial" replace />} />
          <Route path="/precos" element={<Navigate to="/comercial" replace />} />
          <Route path="/assinatura" element={<Navigate to="/comercial" replace />} />
          <Route path="/checkout" element={<Navigate to="/publicar" replace />} />
          <Route
            path="*"
            element={
              <main className="scroll-area px-4">
                <div className="mt-10 text-center">
                  <p className="text-[14px] font-semibold">Página não encontrada</p>
                  <p className="mt-1 text-[11px] text-muted">Volte para o feed de lotes.</p>
                  <a href="/" className="btn-primary mt-3 inline-flex px-4">
                    Ir para o início
                  </a>
                </div>
              </main>
            }
          />
        </Routes>

        <div className="shrink-0">
          {hidePill ? null : <AnnouncePill />}
          <BottomNav />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SplashScreen />
        <Shell />
      </ToastProvider>
    </BrowserRouter>
  );
}
