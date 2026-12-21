"use client";

import { useState } from "react";
import ConfirmDialog from "./UI/ConfirmDialog";
import { deleteOrder } from "../services/orders";
import { colors } from "../theme";

// Lithuanian noun forms: 1 dalis, 2 dalys, 10 dalių (21 dalis, 11 dalių).
const plural = (n, one, few, many) => {
  const lastTwo = n % 100;
  const last = n % 10;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && (lastTwo < 12 || lastTwo > 19)) return few;
  return many;
};

// The lists load orders with their cars, customers and lines embedded; this
// picks out what the popup shows.
export const deleteTargetFromOrder = (order) => ({
  id: order.id,
  customerName: order.cars?.customers?.name,
  carName: order.cars?.car_name,
  partsCount: (order.order_items || []).length,
  laborCount: (order.labor_items || []).length,
});

// Render it only while an order is picked, with key={target.id}, so every
// opening starts with a clean error/busy state.
export default function DeleteOrderDialog({ target, onCancel, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setBusy(true);
    setError("");
    try {
      await deleteOrder(target.id);
      onDeleted(target.id);
    } catch (err) {
      setError(`Nepavyko ištrinti: ${err.message}`);
      setBusy(false);
    }
  };

  const { partsCount, laborCount } = target;
  const contents =
    partsCount === 0 && laborCount === 0
      ? "Užsakyme nėra dalių ar darbų."
      : `Kartu bus ištrinta: ${partsCount} ${plural(partsCount, "dalis", "dalys", "dalių")}, ${laborCount} ${plural(laborCount, "darbas", "darbai", "darbų")}.`;

  return (
    <ConfirmDialog
      show
      title={`Ištrinti užsakymą #${target.id}?`}
      onConfirm={handleConfirm}
      onCancel={onCancel}
      busy={busy}
      error={error}
    >
      <p style={styles.line}>
        <strong>{target.customerName || "Nežinomas klientas"}</strong>
        {" · "}
        {target.carName || "Nežinomas automobilis"}
      </p>
      <p style={styles.line}>{contents}</p>
      <p style={{ ...styles.line, color: colors.danger }}>
        Šio veiksmo atšaukti negalima.
      </p>
    </ConfirmDialog>
  );
}

const styles = {
  line: { margin: 0 },
};
