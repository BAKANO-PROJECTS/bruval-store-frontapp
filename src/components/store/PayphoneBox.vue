<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import { renderPayphoneBox } from "@/composables/usePayphoneSdk";

const props = defineProps<{
  token?: string;
  storeId?: string;
  orderNumber: string;
  total: number;
  phone?: string;
  email?: string;
}>();

// Id propio por pedido: Payphone pinta por id y nunca debe encontrar un contenedor viejo.
const containerId = ref("");
const status = ref<"loading" | "ready" | "error">("loading");
const errorText = ref("");

async function render() {
  status.value = "loading";
  errorText.value = "";
  containerId.value = `payphone-box-${props.orderNumber}-${Date.now()}`;
  // El contenedor se monta con el nuevo id antes de pedirle a Payphone que lo use.
  await nextTick();
  try {
    const cents = Math.round(props.total * 100);
    await renderPayphoneBox(containerId.value, {
      token: props.token || "",
      storeId: props.storeId || "",
      clientTransactionId: props.orderNumber,
      responseUrl: `${window.location.origin}/pay-response`,
      amount: cents,
      amountWithoutTax: cents,
      currency: "USD",
      reference: `Flores Bruval ${props.orderNumber}`,
      lang: "es",
      defaultMethod: "card",
      timeZone: -5,
      phoneNumber: props.phone,
      email: props.email,
    });
    status.value = "ready";
  } catch (error) {
    status.value = "error";
    errorText.value = error instanceof Error && error.message ? error.message : "No pudimos cargar el pago seguro.";
  }
}

onMounted(render);
watch(() => props.orderNumber, (current, previous) => {
  if (current && current !== previous) void render();
});
</script>

<template>
  <div class="payphone-box">
    <!-- Payphone es dueño de este contenedor: Vue no le pone hijos para no chocar con lo que pinta. -->
    <div :id="containerId" :key="containerId" class="payphone-target"></div>
    <div v-if="status === 'loading'" class="payphone-loading" role="status">
      <span aria-hidden="true"></span>
      <p>Cargando pago seguro...</p>
    </div>
    <div v-if="status === 'error'" class="payphone-error" role="alert">
      <p>{{ errorText }}</p>
      <button type="button" class="payphone-retry" @click="render">
        <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
        Reintentar
      </button>
    </div>
  </div>
</template>

<style scoped>
.payphone-box {
  width: 100%;
  min-width: 0;
}
.payphone-target {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow: visible;
}
.payphone-target :deep(iframe) {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
}
.payphone-loading {
  width: 100%;
  box-sizing: border-box;
  min-height: 280px;
  padding: 20px;
  border: 1px solid #e1d4ce;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #706663;
  font-size: 12px;
}
.payphone-loading span {
  width: 23px;
  height: 23px;
  border: 2px solid #dbc3b8;
  border-top-color: #9a4f58;
  border-radius: 50%;
  animation: payphone-spin 0.8s linear infinite;
}
.payphone-error {
  padding: 20px;
  border: 1px solid #e1d4ce;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  text-align: center;
  color: #9a4f58;
}
.payphone-retry {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 22px;
  border: 0;
  background: #1d2b45;
  color: #fff;
  font: inherit;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
}
.payphone-retry:focus-visible {
  outline: 2px solid #9a4f58;
  outline-offset: 3px;
}
@keyframes payphone-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
