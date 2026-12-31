import { lazy, Suspense, useEffect, useRef, useState, type AnimationEvent, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, TriangleAlert } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { ApiError, msgErro } from '../lib/api';
import { saudacaoAgora } from '../lib/saudacao';
import { pintarBarraDoNavegador } from '../lib/theme';
import { useLenteLiquida } from '../components/useLenteLiquida';
import { BotaoLiquido } from '../features/login/BotaoLiquido';
import '../features/login/login.css';

const TornoAnimado = lazy(() => import('../features/login/TornoAnimado'));

export function Login() {
  const { entrar, logado, motivoSaida } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [tremendo, setTremendo] = useState(false);
  const palco = useRef<HTMLDivElement>(null);
  const vidro = useRef<HTMLFormElement>(null);
  useLenteLiquida(vidro);
  useEffect(() => { document.title = 'Entrar · ProMEC'; }, []);
  // O login é preto em qualquer tema: a barra do navegador acompanha e volta ao normal na saída.
  useEffect(() => {
    pintarBarraDoNavegador('--pm-menu');
    return () => pintarBarraDoNavegador();
  }, []);
  const destino = (loc.state as { de?: string } | null)?.de ?? '/';

  if (logado && !enviando) return <Navigate to={destino} replace />;

  const falhar = (mensagem: string) => {
    setErro(mensagem);
    setTremendo(true);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !senha) {
      falhar('Preencha o e-mail e a senha para entrar.');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(email.trim(), senha);
      navigate(destino, { replace: true });
    } catch (err) {
      falhar(err instanceof ApiError && err.status === 401 ? 'E-mail ou senha não conferem. Confira o Caps Lock e tente de novo.' : msgErro(err));
    } finally {
      setEnviando(false);
    }
  };

  const aviso = erro ?? motivoSaida;
  // O tremor fica na moldura do formulário, e não no vidro, para não reiniciar a entrada dele.
  const fimDoTremor = (e: AnimationEvent) => e.animationName === 'lg-tremer' && setTremendo(false);

  return (
    <div className="lg-fundo">
      <div aria-hidden className="lg-brilho lg-brilho-a" />
      <div aria-hidden className="lg-brilho lg-brilho-b" />
      <Suspense fallback={null}>
        <TornoAnimado palco={palco} />
      </Suspense>

      <header className="lg-marca">
        <div className="lg-logo lg-in-scale">
          <span className="lg-selo">
            <svg aria-hidden width="27" height="27" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
              <circle cx="16" cy="16" r="8" />
              <circle cx="16" cy="16" r="3" />
              <path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M7.5 24.5l2.8-2.8M21.7 10.3l2.8-2.8" />
            </svg>
          </span>
          <span className="lg-nome">ProMEC</span>
        </div>
        <div ref={palco} aria-hidden className="lg-palco" />
      </header>

      <main className={`lg-principal ${tremendo ? 'lg-tremer' : ''}`} onAnimationEnd={fimDoTremor}>
        <form ref={vidro} onSubmit={enviar} noValidate aria-labelledby="h-login" className="lg-vidro lg-in-focus">
          <div className="lg-topo">
            <h1 id="h-login" className="lg-titulo lg-in-mask">{saudacaoAgora()}! Vamos entrar?</h1>
            <p className="lg-sub">Use o e-mail e a senha da empresa.</p>
          </div>
          {aviso && (
            <div id="lg-aviso" role="alert" className={`lg-aviso ${erro ? 'lg-aviso-erro' : 'lg-aviso-nota'}`}>
              <TriangleAlert size={18} aria-hidden />
              <span>{aviso}</span>
            </div>
          )}
          <label className="lg-campo">
            <input
              className="lg-linha"
              type="email"
              placeholder=" "
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? 'lg-aviso' : undefined}
              autoFocus
            />
            <Mail size={18} strokeWidth={1.75} aria-hidden />
            <span>E-mail</span>
          </label>
          <div className="lg-senha">
            <label className="lg-campo">
              <input
                className="lg-linha"
                type={ver ? 'text' : 'password'}
                placeholder=" "
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                aria-invalid={erro ? true : undefined}
                aria-describedby={erro ? 'lg-aviso' : undefined}
              />
              <Lock size={18} strokeWidth={1.75} aria-hidden />
              <span>Senha</span>
            </label>
            <BotaoLiquido className="lg-ver" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}>
              {ver ? 'Esconder' : 'Mostrar'}
            </BotaoLiquido>
          </div>
          <BotaoLiquido type="submit" cor className="lg-entrar" disabled={enviando} aria-busy={enviando || undefined}>
            {enviando ? 'Entrando…' : <>Entrar <ArrowRight size={20} strokeWidth={2.6} aria-hidden /></>}
          </BotaoLiquido>
        </form>
      </main>
    </div>
  );
}
