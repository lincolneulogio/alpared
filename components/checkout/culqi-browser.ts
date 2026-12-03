interface CulqiToken {
  id: string;
}

interface CulqiCheckoutInstance {
  open: () => void;
  close: () => void;
  token?: CulqiToken | null;
  error?: { user_message?: string } | null;
  culqi?: () => void;
}

interface CulqiCheckoutConfig {
  settings: {
    title: string;
    currency: "PEN";
    amount: number;
  };
  client: {
    email: string;
  };
  options: {
    lang: "es";
    installments: boolean;
    modal: boolean;
    paymentMethods: { tarjeta: boolean };
    paymentMethodsSort: ["tarjeta"];
  };
  appearance: {
    theme: "default";
    hiddenEmail: boolean;
  };
}

declare global {
  interface Window {
    CulqiCheckout?: new (publicKey: string, config: CulqiCheckoutConfig) => CulqiCheckoutInstance;
  }
}

function loadScript(): Promise<void> {
  if (window.CulqiCheckout) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Culqi tardó demasiado en cargar.")), 12_000);
    const loaded = () => {
      window.clearTimeout(timeout);
      if (window.CulqiCheckout) resolve();
      else reject(new Error("Culqi no está disponible."));
    };
    const failed = () => {
      window.clearTimeout(timeout);
      reject(new Error("No se pudo cargar Culqi."));
    };
    const existing = document.querySelector<HTMLScriptElement>("script[data-culqi='custom']");
    if (existing) {
      if (existing.dataset.loaded === "true") {
        loaded();
        return;
      }
      existing.addEventListener("load", loaded, { once: true });
      existing.addEventListener("error", failed, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.culqi.com/checkout-js";
    script.async = true;
    script.dataset.culqi = "custom";
    script.onload = () => {
      script.dataset.loaded = "true";
      loaded();
    };
    script.onerror = failed;
    document.body.appendChild(script);
  });
}

export function preloadCulqiCheckout(): Promise<void> {
  return loadScript();
}

export async function openCulqiCheckout(input: {
  publicKey: string;
  amountCents: number;
  title: string;
  email: string;
  onOpen?: () => void;
}): Promise<string> {
  await loadScript();
  const CulqiCheckout = window.CulqiCheckout;
  if (!CulqiCheckout) throw new Error("Culqi no está disponible.");

  const culqi = new CulqiCheckout(input.publicKey, {
    settings: {
      title: input.title,
      currency: "PEN",
      amount: input.amountCents,
    },
    client: {
      email: input.email,
    },
    options: {
      lang: "es",
      installments: false,
      modal: true,
      paymentMethods: { tarjeta: true },
      paymentMethodsSort: ["tarjeta"],
    },
    appearance: {
      theme: "default",
      hiddenEmail: true,
    },
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    const originalClose = culqi.close.bind(culqi);
    const cleanup = () => {
      culqi.close = originalClose;
      culqi.culqi = undefined;
    };

    culqi.token = null;
    culqi.error = null;
    culqi.close = () => {
      originalClose();
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("El pago con tarjeta fue cancelado."));
    };
    culqi.culqi = () => {
      const token = culqi.token?.id;
      const error = culqi.error?.user_message;
      settled = true;
      originalClose();
      cleanup();
      if (token) resolve(token);
      else reject(new Error(error || "No se pudo generar el token de pago."));
    };
    input.onOpen?.();
    culqi.open();
  });
}
