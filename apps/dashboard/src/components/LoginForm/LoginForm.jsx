import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "@/services/auth";
import { useAuth } from "@/contexts/AuthContext";
import { getAppUrl } from "@/utils/appUrl";
import logoNegativo from "@/assets/brand/hive-horiz-negativo.svg";
import logoPositivo from "@/assets/brand/hive-horiz.svg";

import styles from "./LoginForm.module.scss";

const FEATURES = [
  {
    title: "Aprobá cuentas",
    text: "Revisá matrículas y datos antes de habilitar",
    icon: <path d="M5 12.5l4 4 10-10" />,
  },
  {
    title: "Gestioná anuncios",
    text: "Fechas, vistas y clics de cada anunciante",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M7 15l3-4 3 3 2-2 2 3" />
      </>
    ),
  },
  {
    title: "Moderá publicaciones",
    text: "Revisá reportes y aplicá sanciones",
    icon: <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />,
  },
];

const friendlyError = (message = "") => {
  if (/credenciales|invalid/i.test(message)) return "El correo o la contraseña no son correctos.";
  if (/inactive|no está verificada/i.test(message))
    return "Tu cuenta no está verificada. Revisá tu correo antes de continuar.";
  if (/solo administradores/i.test(message)) return "Esta cuenta no tiene acceso al panel. Si sos usuario, entrá en la web.";
  return message || "No pudimos ingresar. Probá de nuevo en unos segundos.";
};

const EyeIcon = ({ open }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {!open && <path d="M4 4l16 16" />}
  </svg>
);

const LoginForm = () => {
  const navigate = useNavigate();
  const { handleLogin } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!email) newErrors.email = "Ingresá tu correo electrónico";
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = "Ingresá un correo electrónico válido";
    if (!password) newErrors.password = "Ingresá tu contraseña";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      const loginResponse = await login(email, password);
      await handleLogin(loginResponse);
      navigate("/gestion/publicaciones");
    } catch (error) {
      setErrors({ general: friendlyError(error?.message) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className={styles.container}>
      <aside className={styles.leftSide}>
        <img className={styles.logo} src={logoNegativo} alt="hive" width={150} height={40} />
        <div className={styles.intro}>
          <span className={styles.kicker}>Panel de administración</span>
          <h1 className={styles.title}>todo lo que pasa en hive, en un solo lugar.</h1>
          <p className={styles.subtitle}>Herramientas para el equipo: revisá cuentas, cargá anuncios y cuidá la comunidad.</p>
          <ul className={styles.features}>
            {FEATURES.map((f) => (
              <li key={f.title} className={styles.feature}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F5A623" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {f.icon}
                </svg>
                <div>
                  <b>{f.title}</b>
                  <span>{f.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className={styles.rightSide}>
        <div className={styles.card}>
          <img className={styles.mobileLogo} src={logoPositivo} alt="hive" width={120} height={32} />
          <span className={styles.badge}>
            <i aria-hidden="true" />
            Solo equipo de hive
          </span>
          <h2 className={styles.formTitle}>ingresá al panel</h2>
          <p className={styles.formSubtitle}>Usá tu cuenta de administrador.</p>

          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <label className={styles.field} htmlFor="email">
              <span>Correo electrónico</span>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Ingresá tu correo electrónico"
                value={email}
                aria-invalid={!!errors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email || errors.general) setErrors((p) => ({ ...p, email: null, general: null }));
                }}
              />
              {errors.email && <small className={styles.error}>{errors.email}</small>}
            </label>

            <label className={styles.field} htmlFor="password">
              <span>Contraseña</span>
              <div className={styles.passwordWrap}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Ingresá tu contraseña"
                  value={password}
                  aria-invalid={!!errors.password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password || errors.general) setErrors((p) => ({ ...p, password: null, general: null }));
                  }}
                />
                <button
                  type="button"
                  className={styles.eye}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {errors.password && <small className={styles.error}>{errors.password}</small>}
            </label>

            {errors.general && (
              <div className={styles.generalError} role="alert">
                {errors.general}
              </div>
            )}

            <button type="submit" className={styles.submit} disabled={isSubmitting}>
              {isSubmitting ? "Ingresando…" : "Ingresar al panel"}
            </button>
          </form>

          <p className={styles.toWeb}>
            ¿Sos usuario de hive? <a href={getAppUrl()}>Entrá en la web</a>
          </p>
        </div>
      </section>
    </main>
  );
};

export default LoginForm;
