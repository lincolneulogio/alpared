import confetti from "canvas-confetti";

/**
 * Paleta ceremonial de AlpaRed:
 * - Bosque andino y esmeralda (#164b2d, #1a7f4b, #2c7a4b)
 * - Dorado solar y trigo (#eba61a, #d4af37, #ffd700)
 * - Nieve andina (#ffffff, #f5f5f0, #e8f0ea)
 */
export const ALPARED_CONFETTI_COLORS = [
  "#164b2d",
  "#1a7f4b",
  "#2c7a4b",
  "#eba61a",
  "#d4af37",
  "#ffd700",
  "#ffffff",
  "#f5f5f0",
];

/**
 * Dispara una ráfaga ceremonial memorable al confirmar una compra con éxito.
 * Implementa física realista combinada (dispersión, velocidad variable y estrellas).
 */
export function fireCheckoutConfetti() {
  if (typeof window === "undefined") return;

  const defaults: confetti.Options = {
    origin: { y: 0.65 },
    colors: ALPARED_CONFETTI_COLORS,
    disableForReducedMotion: true,
    zIndex: 9999,
  };

  const fire = (particleRatio: number, opts: confetti.Options) => {
    void confetti({
      ...defaults,
      ...opts,
      particleCount: Math.floor(220 * particleRatio),
    });
  };

  // 1. Explosión central compacta de alta velocidad
  fire(0.25, {
    spread: 30,
    startVelocity: 60,
  });

  // 2. Dispersión amplia media
  fire(0.2, {
    spread: 65,
    startVelocity: 45,
  });

  // 3. Lluvia flotante de partículas pequeñas
  fire(0.35, {
    spread: 100,
    decay: 0.91,
    scalar: 0.8,
  });

  // 4. Confetti dorado grande
  fire(0.1, {
    spread: 120,
    startVelocity: 30,
    decay: 0.92,
    scalar: 1.3,
  });

  // 5. Cañón lateral izquierdo y derecho con breve retardo
  window.setTimeout(() => {
    void confetti({
      ...defaults,
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
    });
    void confetti({
      ...defaults,
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
    });
  }, 250);
}

/**
 * Pequeña micro-interacción de chispas festivas al hacer clic en elementos de celebración.
 */
export function fireMiniCelebration(event?: React.MouseEvent) {
  if (typeof window === "undefined") return;

  let origin = { x: 0.5, y: 0.5 };
  if (event) {
    origin = {
      x: event.clientX / window.innerWidth,
      y: event.clientY / window.innerHeight,
    };
  }

  void confetti({
    particleCount: 45,
    spread: 70,
    origin,
    colors: ALPARED_CONFETTI_COLORS,
    disableForReducedMotion: true,
    scalar: 0.9,
    zIndex: 9999,
  });
}
