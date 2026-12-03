"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

// Configuración de tiempos de inactividad
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutos
export const WARNING_BEFORE_TIMEOUT_MS = 2 * 60 * 1000; // Alerta 2 minutos antes (a los 28 min)
export const CHECK_INTERVAL_MS = 10 * 1000; // Chequeo periódico cada 10 segundos
export const ACTIVITY_STORAGE_KEY = "alpared_last_activity_ts";
const WARNING_TOAST_ID = "alpared-inactivity-warning";

/**
 * Rastreador de inactividad del usuario en la plataforma.
 * Cierra la sesión automáticamente tras 30 minutos sin interacción del usuario
 * y sincroniza la actividad entre pestañas del navegador mediante localStorage.
 */
export function SessionInactivityTracker() {
  const router = useRouter();
  const session = authClient.useSession();
  const isLoggedIn = Boolean(session.data?.user);

  const lastRecordedTimeRef = useRef<number>(0);
  const warningShownRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isLoggedIn) {
      warningShownRef.current = false;
      isLoggingOutRef.current = false;
      toast.dismiss(WARNING_TOAST_ID);
      return;
    }

    // Inicializar timestamp al montar si no existe
    const now = Date.now();
    lastRecordedTimeRef.current = now;
    if (typeof window !== "undefined") {
      const stored = Number(localStorage.getItem(ACTIVITY_STORAGE_KEY));
      if (!stored || now - stored > INACTIVITY_TIMEOUT_MS) {
        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now));
      }
    }

    const resetActivity = () => {
      const currentTime = Date.now();
      // Limitar escrituras a localStorage a máximo 1 vez cada 10s
      if (currentTime - lastRecordedTimeRef.current > 10_000) {
        lastRecordedTimeRef.current = currentTime;
        try {
          localStorage.setItem(ACTIVITY_STORAGE_KEY, String(currentTime));
        } catch {
          // localStorage restringido o lleno
        }
      }

      if (warningShownRef.current) {
        warningShownRef.current = false;
        toast.dismiss(WARNING_TOAST_ID);
        toast.success("Sesión extendida por actividad del usuario", {
          duration: 3000,
        });
      }
    };

    // Eventos de usuario para detectar interacción viva
    const activityEvents: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    activityEvents.forEach((event) => {
      window.addEventListener(event, resetActivity, { passive: true });
    });

    // Sincronización multi-pestaña (si el usuario interactúa en la Pestaña A, la Pestaña B se entera)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === ACTIVITY_STORAGE_KEY && e.newValue) {
        const remoteTime = Number(e.newValue);
        if (remoteTime > lastRecordedTimeRef.current) {
          lastRecordedTimeRef.current = remoteTime;
          if (warningShownRef.current) {
            warningShownRef.current = false;
            toast.dismiss(WARNING_TOAST_ID);
          }
        }
      }
    };
    window.addEventListener("storage", handleStorageChange);

    // Intervalo de evaluación periódica
    const intervalId = setInterval(async () => {
      if (isLoggingOutRef.current) return;

      const currentTime = Date.now();
      const storedTime =
        Number(localStorage.getItem(ACTIVITY_STORAGE_KEY)) ||
        lastRecordedTimeRef.current;
      const idleTime = currentTime - storedTime;

      // 1. Caso expiración superada (>= 30 minutos)
      if (idleTime >= INACTIVITY_TIMEOUT_MS) {
        isLoggingOutRef.current = true;
        toast.dismiss(WARNING_TOAST_ID);

        try {
          await authClient.signOut();
        } catch (err) {
          console.error("Error al cerrar sesión por inactividad:", err);
        }

        toast.error(
          "Sesión cerrada automáticamente por 30 minutos de inactividad.",
          {
            duration: 8000,
          },
        );

        router.push("/login?inactividad=1");
        return;
      }

      // 2. Caso aviso previo (>= 28 minutos)
      const warningThreshold =
        INACTIVITY_TIMEOUT_MS - WARNING_BEFORE_TIMEOUT_MS;
      if (idleTime >= warningThreshold && !warningShownRef.current) {
        warningShownRef.current = true;
        const remainingSeconds = Math.max(
          0,
          Math.round((INACTIVITY_TIMEOUT_MS - idleTime) / 1000),
        );
        const remainingMinutes = Math.ceil(remainingSeconds / 60);

        toast.warning(
          `Tu sesión se cerrará en ${remainingMinutes} ${remainingMinutes === 1 ? "minuto" : "minutos"} por inactividad por seguridad.`,
          {
            id: WARNING_TOAST_ID,
            duration: WARNING_BEFORE_TIMEOUT_MS,
            action: {
              label: "Mantener abierta",
              onClick: () => resetActivity(),
            },
          },
        );
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, resetActivity);
      });
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(intervalId);
    };
  }, [isLoggedIn, router]);

  return null;
}
