import { Sheet } from './Sheet';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useToast } from './Toast';
import { DownloadIcon, ShareIcon } from './Icons';
import { trackLead } from '../lib/actions';

export function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { canInstall, needsIosGuide, installed, promptInstall } = useInstallPrompt();
  const toast = useToast();

  const install = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      trackLead('install_prompt', {});
      toast.show('Instalando o Arroboi…');
      onClose();
    } else if (outcome === 'unavailable') {
      toast.show('Instalação direta indisponível neste navegador.');
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Instalar App (PWA)"
      subtitle="O Arroboi funciona em tela cheia, com cache do shell e fallback offline."
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-line p-3">
          <img src="/brand/icon-192.png" alt="Ícone do Arroboi" className="h-12 w-12 rounded-xl" />
          <div>
            <p className="text-[12.5px] font-semibold">Arroboi</p>
            <p className="text-[10.5px] text-muted">Leilões &amp; Mercado de Gado</p>
            <p className="mt-0.5 text-[10px] text-faint">
              {installed
                ? 'App já instalado neste dispositivo.'
                : canInstall
                  ? 'Pronto para instalar.'
                  : 'Use o guia abaixo no seu navegador.'}
            </p>
          </div>
        </div>

        {canInstall ? (
          <button type="button" onClick={() => void install()} className="btn-primary w-full">
            <DownloadIcon size={15} />
            Instalar agora
          </button>
        ) : null}

        {needsIosGuide || (!canInstall && !installed) ? (
          <div className="rounded-xl border border-line p-3">
            <p className="text-[11.5px] font-semibold">iPhone / iPad (Safari)</p>
            <ol className="mt-1.5 space-y-1.5 text-[11px] leading-relaxed text-muted">
              <li className="flex gap-1.5">
                <span className="font-semibold text-ink">1.</span>
                Toque no botão
                <ShareIcon size={12} className="mt-0.5" />
                <span>Compartilhar</span> na barra do Safari.
              </li>
              <li>
                <span className="font-semibold text-ink">2.</span> Escolha{' '}
                <span className="font-medium text-ink">Adicionar à Tela de Início</span>.
              </li>
              <li>
                <span className="font-semibold text-ink">3.</span> Confirme em{' '}
                <span className="font-medium text-ink">Adicionar</span>. O Arroboi abrirá em tela
                cheia.
              </li>
            </ol>
          </div>
        ) : null}

        <div className="rounded-xl border border-line p-3">
          <p className="text-[11.5px] font-semibold">Android / Chrome / Edge</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Abra o menu do navegador e toque em “Instalar aplicativo” ou “Adicionar à tela
            inicial”. Se o botão “Instalar agora” aparecer acima, use ele.
          </p>
        </div>

        <p className="text-[10px] leading-relaxed text-faint">
          O modo offline mantém apenas o shell do app em cache. Lotes, mensagens e preços exigem
          conexão — nunca exibimos dados inventados como se fossem atuais.
        </p>
      </div>
    </Sheet>
  );
}
