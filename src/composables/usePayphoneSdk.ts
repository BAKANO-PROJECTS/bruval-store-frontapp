const SDK_BASE = "https://cdn.payphonetodoesposible.com/box/v2.0/payphone-payment-box";
const LOAD_TIMEOUT_MS = 20000;

export interface PayphoneBoxConfig {
  token: string;
  storeId: string;
  clientTransactionId: string;
  responseUrl: string;
  amount: number;
  amountWithoutTax: number;
  currency: "USD";
  reference: string;
  lang: "es";
  defaultMethod: "card";
  timeZone: number;
  phoneNumber?: string;
  email?: string;
}

type PayphoneBoxCtor = new (config: PayphoneBoxConfig) => { render: (containerId: string) => void };

function payphoneCtor(): PayphoneBoxCtor | undefined {
  return (window as unknown as { PPaymentButtonBox?: PayphoneBoxCtor }).PPaymentButtonBox;
}

/** Espera a que una condición se cumpla, sin depender de eventos que ya pudieron dispararse. */
function waitFor(check: () => boolean, failMessage: string) {
  return new Promise<void>((resolve, reject) => {
    if (check()) return resolve();
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (check()) {
        window.clearInterval(timer);
        resolve();
      } else if (Date.now() - started > LOAD_TIMEOUT_MS) {
        window.clearInterval(timer);
        reject(new Error(failMessage));
      }
    }, 100);
  });
}

function loadStyles() {
  let link = document.querySelector<HTMLLinkElement>("link[data-payphone-styles]");
  if (!link) {
    link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${SDK_BASE}.css`;
    link.dataset.payphoneStyles = "true";
    document.head.appendChild(link);
  }
  const stylesheet = link;
  // Si los estilos fallan, la caja igual funciona: no se bloquea el pago por eso.
  return waitFor(() => Boolean(stylesheet.sheet), "").catch(() => undefined);
}

function loadScript() {
  if (payphoneCtor()) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>("script[data-payphone]");
  // Un intento anterior fallido deja la etiqueta sin la librería: se cambia por una nueva.
  if (existing?.dataset.failed) existing.remove();
  if (!existing || existing.dataset.failed) {
    const script = document.createElement("script");
    script.type = "module";
    script.src = `${SDK_BASE}.js`;
    script.dataset.payphone = "true";
    script.onerror = () => (script.dataset.failed = "true");
    document.head.appendChild(script);
  }
  return waitFor(() => Boolean(payphoneCtor()), "No se pudo cargar Payphone. Revisa tu conexión e inténtalo de nuevo.");
}

/** Carga la librería de Payphone (una sola vez por página) y pinta la caja de pago en el contenedor. */
export async function renderPayphoneBox(containerId: string, config: PayphoneBoxConfig) {
  if (!config.token || !config.storeId) throw new Error("El pago con tarjeta no está disponible en este momento.");
  await Promise.all([loadStyles(), loadScript()]);
  const container = document.getElementById(containerId);
  if (!container) throw new Error("No pudimos mostrar el pago. Inténtalo de nuevo.");
  container.innerHTML = "";
  const Ctor = payphoneCtor()!;
  new Ctor(config).render(containerId);
}
