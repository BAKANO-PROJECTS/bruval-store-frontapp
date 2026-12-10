<script setup lang="ts">
import { onMounted, ref } from "vue";
import { storeApi } from "@/services/storeApi";

const props = defineProps<{ orderNumber: string; paymentId: string }>();

type PaidOrder = { items: Array<{ name: string; price: number; quantity: number }>; total: number };

const order = ref<PaidOrder | null>(null);
const status = ref<"loading" | "paid" | "unpaid" | "unknown">("loading");
const formatPrice = (value: number) => `$${value.toFixed(2)}`;

onMounted(async () => {
  try {
    // Un pedido ya pagado se devuelve tal cual: no se vuelve a consultar ni a cobrar en Payphone.
    const { data } = await storeApi.confirmPayphonePayment(props.paymentId, props.orderNumber);
    order.value = data.order;
    status.value = data.approved ? "paid" : "unpaid";
  } catch {
    // Sin respuesta no se afirma nada: se muestra el pedido y se avisa que no se pudo leer el pago.
    status.value = "unknown";
  }
});
</script>

<template>
  <section class="paid-banner full" :class="{ unpaid: status === 'unpaid', neutral: status === 'unknown' || status === 'loading' }" aria-live="polite">
    <div class="paid-head">
      <i
        class="fa-solid"
        :class="status === 'paid' ? 'fa-circle-check' : status === 'unpaid' ? 'fa-circle-exclamation' : 'fa-receipt'"
        aria-hidden="true"
      ></i>
      <div>
        <p class="paid-title">{{ status === "paid" ? "Pago confirmado" : status === "unpaid" ? "Este pago no fue aprobado" : "Tu pedido" }}</p>
        <p class="paid-sub">
          Pedido <b>{{ orderNumber }}</b>
          <template v-if="order && status === 'paid'"> · Total pagado <b>{{ formatPrice(order.total) }}</b></template>
        </p>
      </div>
      <span v-if="status === 'paid'" class="paid-chip">Pagado</span>
    </div>
    <p v-if="status === 'loading'" class="paid-loading">Cargando el detalle de tu pedido...</p>
    <ul v-else-if="order && status === 'paid'" class="paid-items">
      <li v-for="item in order.items" :key="item.name">
        <span>{{ item.quantity }} × {{ item.name }}</span>
        <span>{{ formatPrice(item.price * item.quantity) }}</span>
      </li>
    </ul>
    <p v-if="status === 'unknown'" class="paid-loading">No pudimos leer el estado del pago. Recarga la página para verlo.</p>
    <p v-if="status === 'unpaid'" class="paid-loading">
      Si ya se debitó de tu tarjeta, escríbenos y lo revisamos contigo.
    </p>
  </section>
</template>

<style scoped>
.paid-banner {
  grid-column: 1 / -1;
  padding: 20px 24px;
  border: 1px solid #b9d3bf;
  background: #f1f8f2;
  color: #1d2b45;
}
.paid-banner.unpaid {
  border-color: #e3c2c5;
  background: #fbf1f1;
}
.paid-banner.neutral {
  border-color: #e1d4ce;
  background: #fffdf9;
}
.neutral .paid-head > i {
  color: #706663;
}
.paid-head {
  display: flex;
  align-items: center;
  gap: 14px;
}
.paid-head > i {
  font-size: 28px;
  color: #2f7a45;
}
.unpaid .paid-head > i {
  color: #9a4f58;
}
.paid-head > div {
  flex: 1;
  min-width: 0;
}
.paid-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.paid-sub {
  margin: 4px 0 0;
  font-size: 14px;
  color: #4f5a6b;
}
.paid-chip {
  padding: 6px 12px;
  background: #2f7a45;
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.paid-items {
  margin: 16px 0 0;
  padding: 14px 0 0;
  border-top: 1px solid #cfe1d3;
  list-style: none;
  display: grid;
  gap: 8px;
  font-size: 14px;
}
.paid-items li {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.paid-loading {
  margin: 12px 0 0;
  font-size: 13px;
  color: #4f5a6b;
}
@media (max-width: 520px) {
  .paid-banner {
    padding: 16px;
  }
  .paid-head {
    flex-wrap: wrap;
  }
}
</style>
