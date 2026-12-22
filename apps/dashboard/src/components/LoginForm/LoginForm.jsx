import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "@/services/auth";
import { useAuth } from "@/contexts/AuthContext";
import logoRoundedUrl from "@/assets/brand/hive-horiz.svg";
import logoTop from "@/assets/brand/hive-horiz.svg";

import { Button, Input } from "../ui";

import styles from "./LoginForm.module.scss";

const LoginForm = () => {
  const navigate = useNavigate();
  const { handleLogin } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Reset errors on submit
    setErrors({});

    // Basic validation
    const newErrors = {};

    if (!email) {
      newErrors.email = "El correo electrónico es requerido";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Ingresa un correo electrónico válido";
    }

    if (!password) {
      newErrors.password = "La contraseña es requerida";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      const loginResponse = await login(email, password);
      // Use auth context to handle login
      await handleLogin(loginResponse);
      navigate("/gestion/publicaciones");
    } catch (error) {
      console.error("Error in login:", error);

      let errorMessage = "Credenciales inválidas";

      if (error.message === "Account is inactive") {
        errorMessage =
          "Tu cuenta no está verificada. Por favor, revisá tu email y verificá tu cuenta antes de continuar.";
      }

      // Set a general error message
      setErrors((prev) => ({
        ...prev,
        general: error.message,
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Google auth handlers removed for now to avoid unused code warnings

  // TODO: Implement useGoogleAuth hook
  // useGoogleAuth(handleGoogleSuccess, handleGoogleError, 'google-signin-button');

  return (
    <main className={styles.container}>
      {/* Desktop Left Side */}
      <div className={styles.leftSide}>
        <div className={styles.content}>
          <div className={styles.logoTop}>
            <img src={logoTop} alt="hive" width={260} height={160} />
          </div>

          <h1 className={styles.title}>
            Panel de
            <br />
            administración
            <br />
            de hive.
          </h1>

          <div className={styles.accentLine} />

          <p className={styles.subtitle}>
            Moderá publicaciones, aprobá cuentas
            <br />y gestioná los anuncios de la red.
          </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className={styles.rightSide}>
        <div className={styles.formContainer}>
          {/* Mobile Logo */}
          <div className={styles.mobileLogo}>
            <div className={styles.logoOval}>
              <img src={logoRoundedUrl} width={200} height={70} alt="hive" />
            </div>
          </div>

          {/* Mobile Title */}
          <div className={styles.mobileTitle}>
            <h3>
              PANEL DE
              <span className={styles.highlight}> ADMINISTRACIÓN</span>
            </h3>
          </div>

          <div className={styles.formWrapper}>
            <h2 className={styles.formTitle}>INICIAR SESIÓN</h2>

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <Input
                id="email"
                label="Correo electrónico"
                type="email"
                placeholder="Ingresá tu correo electrónico"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  // Clear error when user starts typing
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: null }));
                  }
                }}
                error={errors.email}
                autocomplete="email"
                labelWhite
              />

              <Input
                id="password"
                label="Contraseña"
                type="password"
                placeholder="Ingrese su contraseña"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  // Clear error when user starts typing
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: null }));
                  }
                }}
                error={errors.password}
                showPasswordToggle
                autocomplete="current-password"
                labelWhite
              />

              {/* General error message */}
              {errors.general && (
                <div className={styles.generalError}>
                  <p>{errors.general}</p>
                </div>
              )}

              {/* <button type="button" className={styles.forgotPassword}>
                ¿Olvidaste tu contraseña?
              </button> */}

              <div className={styles.buttonGroup}>
                <Button
                  style={{ maxWidth: "340px", width: "100%" }}
                  type="submit"
                  variant="default"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Ingresando..." : "Ingresar"}
                </Button>
                {/* <Button style={{maxWidth: "340px", width: "100%"}} type="button" variant="secondary" rounded="medium">
                  Crear Cuenta
                </Button> */}
              </div>
            </form>
            {/* <div className={styles.buttonGroup}>
              <div id="google-signin-button" className={styles.googleButton} />
            </div> */}
          </div>
        </div>
      </div>
    </main>
  );
};

export default LoginForm;
