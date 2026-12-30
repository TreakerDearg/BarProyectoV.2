import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from "lucide-react";
import { useAuthStore } from "../../../store/authStore";
import { useThemeStore } from "../../../store/themeStore";
import { saveTokens } from "../../../utils/tokenStorage";
import { setAuthToken } from "../../../services/api";
import { resolveApiBaseUrl } from "../../../services/socketConfig";
import { extractApiErrorMessage } from "../../../utils/apiError";
import type { User } from "../../../types/auth";
import LoginBrandPanel, { BrandEmblem } from "../components/LoginBrandPanel";
import "../components/login.css";

const REMEMBERED_EMAIL_KEY = "bartender_remembered_email";

interface ElectronSsoPayload {
  success: boolean;
  token?: string;
  refreshToken?: string;
  user?: User;
  error?: string;
}

interface ElectronApiBridge {
  sso?: {
    onToken?: (cb: (payload: ElectronSsoPayload) => void) => (() => void) | undefined;
  };
}

interface PublicVenueInfo {
  name: string;
  openingHours?: string;
  address?: string;
}

type ServerStatus = "checking" | "online" | "offline";

function readRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated, initialize, setAuth, user } = useAuthStore();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const [email, setEmail] = useState(readRememberedEmail);
  const [rememberEmail, setRememberEmail] = useState(() => Boolean(readRememberedEmail()));
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(false);

  const [serverStatus, setServerStatus] = useState<ServerStatus>("checking");
  const [venue, setVenue] = useState<PublicVenueInfo>({
    name: "Nebula Bar & Lounge",
  });

  useEffect(() => {
    void initialize();
  }, [initialize]);

  // Obtener nombre real del establecimiento y verificar disponibilidad del servidor
  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    const url = `${resolveApiBaseUrl()}/config/web-showcase`;

    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("offline");
        const json = (await res.json()) as {
          data?: { business?: PublicVenueInfo; webSchedule?: { scheduleSummary?: string } };
          business?: PublicVenueInfo;
        };
        const biz = json?.data?.business || json?.business;
        if (biz?.name) {
          setVenue({
            name: biz.name,
            openingHours: biz.openingHours || undefined,
            address: biz.address || undefined,
          });
        }
        setServerStatus("online");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setServerStatus("offline");
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  // Redirigir si ya hay sesión iniciada
  useEffect(() => {
    if (isAuthenticated && user?.role === "client") {
      useAuthStore.getState().logout();
      setError("Esta cuenta es de cliente. Ingresa desde el portal web del bar.");
      setErrorTick((n) => n + 1);
      return;
    }
    if (isAuthenticated && user?.role && user.role !== "client") {
      navigate("/dashboard");
    }
  }, [isAuthenticated, user, navigate]);

  // SSO vía Electron IPC (bartender://auth?t=<token>)
  useEffect(() => {
    const bridge = (window as unknown as { electronAPI?: ElectronApiBridge }).electronAPI;
    if (!bridge?.sso?.onToken) return;

    setSsoLoading(true);

    const cleanup = bridge.sso.onToken((payload) => {
      setSsoLoading(false);

      if (!payload.success || !payload.token || !payload.user) {
        setError(payload.error || "El acceso automático expiró. Inicia sesión manualmente.");
        setErrorTick((n) => n + 1);
        return;
      }

      if (payload.user.role === "client") {
        setError("Esta cuenta es de cliente. Ingresa desde el portal web del bar.");
        setErrorTick((n) => n + 1);
        return;
      }

      saveTokens(payload.token, payload.refreshToken || payload.token);
      setAuthToken(payload.token);
      setAuth(payload.token, payload.user, payload.refreshToken);
      navigate("/dashboard");
    });

    const timeout = window.setTimeout(() => setSsoLoading(false), 10_000);

    return () => {
      cleanup?.();
      window.clearTimeout(timeout);
    };
  }, [navigate, setAuth]);

  const handlePasswordKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Completa tu correo electrónico y contraseña.");
      setErrorTick((n) => n + 1);
      return;
    }

    setLoading(true);
    try {
      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // almacenamiento opcional
      }

      await login(trimmedEmail, password);
      navigate("/dashboard");
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, "Credenciales incorrectas."));
      setErrorTick((n) => n + 1);
    } finally {
      setLoading(false);
    }
  };

  if (ssoLoading) {
    return (
      <div
        data-theme={theme}
        className="dash-shell login-shell min-h-screen w-full flex items-center justify-center bg-[var(--dash-bg)] text-[var(--dash-text)] p-6"
      >
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <BrandEmblem className="h-11 w-11" />
          <Loader2
            size={24}
            className="animate-spin text-[var(--dash-gold)]"
            aria-hidden="true"
          />
          <div>
            <h1 className="text-base font-semibold text-[var(--dash-text)]">
              Iniciando sesión automática
            </h1>
            <p className="text-xs text-[var(--dash-text-muted)] mt-1">
              Verificando tus credenciales de acceso con {venue.name}.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const statusMeta =
    serverStatus === "online"
      ? { label: "Servidor en línea", dotCls: "bg-[var(--dash-success)]" }
      : serverStatus === "offline"
        ? { label: "Sin conexión al servidor", dotCls: "bg-[var(--dash-danger)]" }
        : { label: "Conectando...", dotCls: "bg-[var(--dash-text-muted)]" };

  return (
    <div
      data-theme={theme}
      className="dash-shell login-shell min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[var(--dash-bg)] text-[var(--dash-text)]"
    >
      {/* Panel editorial izquierdo (escritorio) */}
      <LoginBrandPanel
        venueName={venue.name}
        openingHours={venue.openingHours}
        address={venue.address}
      />

      {/* Columna de autenticación */}
      <main className="lg:col-span-5 flex flex-col justify-between bg-[var(--dash-surface)] min-h-screen px-6 py-6 sm:px-10 sm:py-8 lg:px-12 xl:px-16">
        {/* Barra superior: marca móvil + estado real + tema */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            <BrandEmblem className="h-8 w-8 shrink-0" />
            <span className="text-sm font-semibold text-[var(--dash-text)] truncate">
              {venue.name}
            </span>
          </div>

          <div
            className="hidden lg:inline-flex items-center gap-2 text-[11px] font-medium text-[var(--dash-text-muted)]"
            role="status"
          >
            <span className={`h-2 w-2 rounded-full ${statusMeta.dotCls}`} aria-hidden="true" />
            <span>{statusMeta.label}</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            className="login-icon-btn inline-flex items-center justify-center h-9 w-9 rounded-[8px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] shrink-0"
          >
            {theme === "dark" ? (
              <Sun size={16} aria-hidden="true" />
            ) : (
              <Moon size={16} aria-hidden="true" />
            )}
          </button>
        </header>

        {/* Formulario centrado verticalmente */}
        <section className="w-full max-w-[380px] mx-auto my-auto py-10">
          <div className="login-reveal mb-8 space-y-2">
            <h1 className="login-display-font text-3xl font-medium tracking-tight text-[var(--dash-text)]">
              Iniciar sesión
            </h1>
            <p className="text-sm text-[var(--dash-text-muted)]">
              Accede con tu cuenta de equipo para operar el turno.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="login-reveal login-reveal-1 space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[var(--dash-text-secondary)]"
              >
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                disabled={loading}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus={!email}
                placeholder="nombre@nebula.bar"
                className="login-input w-full h-11 px-3.5 rounded-[8px] border border-[var(--dash-border-strong)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] disabled:opacity-60"
              />
            </div>

            <div className="login-reveal login-reveal-2 space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-[var(--dash-text-secondary)]"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  value={password}
                  disabled={loading}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={handlePasswordKey}
                  onKeyDown={handlePasswordKey}
                  autoComplete="current-password"
                  autoFocus={Boolean(email)}
                  placeholder="Ingresa tu contraseña"
                  className="login-input w-full h-11 pl-3.5 pr-11 rounded-[8px] border border-[var(--dash-border-strong)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="login-icon-btn absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[6px] inline-flex items-center justify-center text-[var(--dash-text-muted)] border border-transparent"
                >
                  {showPass ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
              {capsLockOn && (
                <p className="text-[11px] font-medium text-[var(--dash-warning-text)]">
                  Bloq Mayús activado.
                </p>
              )}
            </div>

            <div className="login-reveal login-reveal-3 flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--dash-text-secondary)] cursor-pointer select-none min-h-[28px]">
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  disabled={loading}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--dash-gold)]"
                />
                <span>Recordar correo en este equipo</span>
              </label>
            </div>

            {error && (
              <div
                key={errorTick}
                role="alert"
                className="login-error-motion flex items-start gap-2.5 p-3 rounded-[8px] border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="login-reveal login-reveal-4 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="login-submit-btn w-full h-11 rounded-[8px] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                <span>{loading ? "Ingresando..." : "Entrar al panel"}</span>
              </button>
            </div>
          </form>

          <p className="mt-6 text-xs text-[var(--dash-text-muted)] leading-relaxed">
            ¿Necesitas una cuenta o restablecer tu clave? Solicítalo a administración.
          </p>
        </section>

        {/* Pie discreto y real */}
        <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--dash-text-muted)] pt-4 border-t border-[var(--dash-border)]">
          <span className="inline-flex items-center gap-1.5 lg:hidden">
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotCls}`} aria-hidden="true" />
            <span>{statusMeta.label}</span>
          </span>
          <span className="hidden lg:inline">Uso exclusivo para personal</span>
          <span>Clientes: portal web del bar</span>
        </footer>
      </main>
    </div>
  );
}
