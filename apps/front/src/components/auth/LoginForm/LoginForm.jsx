"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Button, Input } from "@/components";
import { Spinner } from "@/components/ui";
import styles from "./LoginForm.module.scss";
import { useRouter } from "next/navigation";
import { loginAction, loginActionGoogle } from "@/actions";
import { useAuth } from "@/components/layout/AuthProvider";
import { useGoogleAuth } from "@/hooks";
import { saveGoogleData } from "@/utils/googleDataStorage";
const logoRoundedUrl = "/images/brand/hive-horiz.svg";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [syncAuthLoading, setSyncAuthLoading] = useState(false);
  const loadingTimeoutRef = useRef(null);
  const router = useRouter();
  const { handleLogin, loading: authLoading } = useAuth();
  const isProcessing = isSubmitting || syncAuthLoading;

  useEffect(() => {
    const clearLoadingTimeout = () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };

    if (authLoading) {
      clearLoadingTimeout();
      setSyncAuthLoading(true);
      return () => clearLoadingTimeout();
    }

    loadingTimeoutRef.current = setTimeout(() => {
      setSyncAuthLoading(false);
      loadingTimeoutRef.current = null;
    }, 600);

    return () => clearLoadingTimeout();
  }, [authLoading]);
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Reset errors on submit
    setErrors({});

    // Basic validation
    const newErrors = {};

    if (!email) {
      newErrors.email = "El correo electrónico es requerido";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Ingresá un correo electrónico válido";
    }

    if (!password) {
      newErrors.password = "La contraseña es requerida";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      const result = await loginAction(email, password);
      if (!result) {
        throw new Error("Credenciales inválidas");
      }

      // Actualizar el estado de auth con los datos del usuario
      setSyncAuthLoading(true);
      await handleLogin(result);

      // Verificar si hay una redirección pendiente después del login
      const redirectPath = sessionStorage.getItem("redirectAfterLogin");
      if (redirectPath) {
        sessionStorage.removeItem("redirectAfterLogin"); // Limpiar después de usar
        router.push(redirectPath);
      } else {
        router.push("/inicio");
      }
    } catch (error) {
      console.error("Error in login:", error);
      // Handle specific error cases
      let errorMessage = "El correo o la contraseña no son correctos.";

      if (error.message === "Account is inactive") {
        errorMessage =
          "Tu cuenta no está verificada. Revisá tu correo y verificala antes de continuar.";
      }
      if (error.message === "Account is blocked") {
        errorMessage = "Tu cuenta fue bloqueada por un administrador";
      }
      if (error.message === "Account has been deleted") {
        errorMessage = "Tu cuenta fue eliminada por un administrador";
      }
      if (error.message === "Account was rejected") {
        errorMessage =
          "Tu solicitud no fue aprobada. Te mandamos un mail con el detalle.";
      }
      // Set a general error message
      setErrors((prev) => ({
        ...prev,
        general: errorMessage,
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (idToken) => {
    try {
      setIsSubmitting(true);
      const result = await loginActionGoogle(idToken);
      if (!result) {
        throw new Error("Error en autenticación con Google");
      }

      setSyncAuthLoading(true);
      await handleLogin(result);

      // Verificar si hay una redirección pendiente después del login
      const redirectPath = sessionStorage.getItem("redirectAfterLogin");
      if (redirectPath) {
        sessionStorage.removeItem("redirectAfterLogin"); // Limpiar después de usar
        router.push(redirectPath);
      } else {
        router.push("/inicio");
      }
    } catch (error) {
      console.error("Error in Google login:", error);

      // Si el error contiene datos de Google, guardar en sessionStorage y redirigir
      if (error.needsRegistration && error.googleUserData) {
        saveGoogleData(error.googleUserData);
        router.push("/crear-cuenta/persona");
      } else {
        router.push("/crear-cuenta/persona");
      }

      setTimeout(() => {
        setErrors((prev) => {
          const { general, ...rest } = prev;
          return rest;
        });
      }, 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleError = (error) => {
    console.error("Google Auth Error:", error);
    setErrors((prev) => ({
      ...prev,
      general: "No pudimos cargar el acceso con Google. Probá de nuevo en un rato.",
    }));
  };

  useGoogleAuth(handleGoogleSuccess, handleGoogleError, "google-signin-button");

  return (
    <div className={styles.container}>
      {/* Desktop Left Side */}
      <div className={styles.leftSide}>
        <div className={styles.content}>
          <div className={styles.logoTop}>
            <Image
              src={logoRoundedUrl}
              alt="hive"
              width={176}
              height={64}
              priority
              fetchPriority="high"
            />
          </div>

          <h1 className={styles.title}>
            La red donde
            <br />
            el sector inmobiliario
            <br />
            trabaja en serio.
          </h1>

          <div className={styles.accentLine} />

          <p className={styles.subtitle}>
            Agentes, desarrolladores e inversores
            <br />
            en un espacio confiable, curado
            <br />y sin fricción.
          </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className={styles.rightSide}>
        <div className={styles.formContainer}>
          {/* Mobile Logo */}
          <div className={styles.mobileLogo}>
            <div className={styles.logoOval}>
              <Image
                src={"/images/brand/hive-horiz-negativo.svg"}
                alt="hive"
                width={176}
                height={64}
              />
            </div>
          </div>

          {/* Mobile Title */}
          <div className={styles.mobileTitle}>
            <h3>
              La red donde el sector inmobiliario
              <span className={styles.highlight}> trabaja en serio</span>.
            </h3>
          </div>

          <div className={styles.formWrapper}>
            <h2 className={styles.formTitle}>Iniciar sesión</h2>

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
                placeholder="Ingresá tu contraseña"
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

              <button
                type="button"
                onClick={() => router.push("/recuperar-contrasena")}
                className={styles.forgotPassword}
              >
                ¿Olvidaste tu contraseña?
              </button>

              <div className={styles.buttonGroup}>
                <Button
                  style={{ width: "100%" }}
                  type="submit"
                  variant="accent"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      Ingresando <Spinner color="primary" size="small" />
                    </>
                  ) : (
                    "Ingresar"
                  )}
                </Button>
                <Button
                  style={{ width: "100%" }}
                  onClick={() => router.push("/crear-cuenta/persona")}
                  type="button"
                  variant="outline-light"
                  rounded="medium"
                >
                  Crear cuenta
                </Button>
              </div>
            </form>
            <div className={styles.divider}><span>o</span></div>
            <div className={styles.buttonGroup}>
              <div id="google-signin-button" className={styles.googleButton} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
