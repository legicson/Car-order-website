"use client";
import { supabase } from "./../../../supabaseClient"; // Importuojame klientą
import { use, useState, useEffect } from "react";
import CustomerCarInfo from "../../../components/cards/CustomerCarInfo";
import PartsCard from "../../../components/cards/PartsCard";
import { colors, layout, radius, shadow, space, text } from "../../../theme";
import { useRouter } from "next/navigation";
import StatusDropdown from "../../../components/StatusDropdown";
import { parseDecimal } from "../../../lib/numbers";
import DeleteOrderDialog from "../../../components/DeleteOrderDialog";
import SearchInput from "@/app/components/UI/SearchInput";

// price/profit_percentage arrive from Supabase as float columns, so they are
// already numbers; the guards are for rows saved before the columns existed.
const toAmount = (value) => Number(value) || 0;

const formatPrice = (value) => `${toAmount(value).toFixed(2)} €`;

// Retail = the part's own price plus its profit margin, rounded to cents.
const calculateRetailPrice = (price, profitPercentage) =>
  Math.round(toAmount(price) * (1 + toAmount(profitPercentage) / 100) * 100) /
  100;

// Rows written before retail_price existed fall back to the bare price.
const orderItemRetailPrice = (orderItem) =>
  toAmount(orderItem.retail_price ?? orderItem.price_at_sale);

export default function orderList({ params, searchParams }) {
  const router = useRouter();
  const [showPartAddingSection, setShowPartAddingSection] = useState(false);
  const [showAddedParts, setShowAddedParts] = useState(true);
  const [showOrderDetailsSection, setShowOrderDetailsSection] = useState(false);

  const { id } = use(params);
  const { origin } = use(searchParams);

  const [car, setCar] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [parts, setParts] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [totalRetailPrice, setTotalRetailPrice] = useState(0);
  const [mileage, setMileage] = useState("");
  const [laborItems, setLaborItems] = useState([]);
  const [laborName, setLaborName] = useState("");
  const [laborPrice, setLaborPrice] = useState("");
  const [laborError, setLaborError] = useState("");
  const [status, setStatus] = useState(null);
  const [createdAt, setCreatedAt] = useState(null);
  const [closedAt, setClosedAt] = useState(null);
  const [paidAt, setPaidAt] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [search, setSearch] = useState("");

  const [addedParts, setAddedParts] = useState([]);

  const totalLabor = laborItems.reduce(
    (sum, item) => sum + toAmount(item.price),
    0,
  );

  useEffect(() => {
    fetchOrderDetails();
    fetchParts();
    fetchLaborItems();
  }, []);

  useEffect(() => {
    fetchOrderItems();
  }, [showPartAddingSection]);

  useEffect(() => {
    calculateOrderTotals();
  }, [orderItems]);

  const fetchParts = async () => {
    const { data, error } = await supabase.from("parts").select("*");

    if (error) {
      console.error("Klaida gaunant dalis:", error.message);
    } else {
      setParts(data);
    }
  };

  const fetchOrderItems = async () => {
    const { data, error } = await supabase
      .from("order_items")
      .select("*, parts(partName, partNumber)")
      .eq("order_id", id);

    if (error) {
      console.error("Klaida gaunant dalis:", error.message);
    } else {
      setOrderItems(data);
    }
  };

  const fetchLaborItems = async () => {
    const { data, error } = await supabase
      .from("labor_items")
      .select("*")
      .eq("order_id", id);

    if (error) {
      console.error("Klaida gaunant darbus:", error.message);
    } else {
      setLaborItems(data);
    }
  };

  const addLaborItem = async (e) => {
    e.preventDefault();
    if (!laborName.trim()) return;

    // Same rule as the part price: comma or dot, at most 2 decimals. The
    // field used to be type="number", which on a Lithuanian-locale PC read
    // "50,5" as empty and saved the job as 0 €.
    const trimmedPrice = laborPrice.trim();
    if (!/^\d+([.,]\d{1,2})?$/.test(trimmedPrice)) {
      setLaborError(
        "Kaina turi būti skaičius su ne daugiau nei 2 skaičiais po kablelio.",
      );
      return;
    }

    const { data, error } = await supabase
      .from("labor_items")
      .insert([
        {
          order_id: id,
          name: laborName,
          price: parseDecimal(trimmedPrice),
        },
      ])
      .select();

    if (error) {
      console.error("Klaida pridedant darbą:", error.message);
      setLaborError("Nepavyko pridėti darbo: " + error.message);
    } else {
      setLaborItems([...laborItems, data[0]]);
      setLaborName("");
      setLaborPrice("");
      setLaborError("");
    }
  };

  const deleteLaborItem = async (laborItemId) => {
    const { error } = await supabase
      .from("labor_items")
      .delete()
      .eq("id", laborItemId);

    if (error) {
      console.error("Klaida šalinant darbą:", error.message);
      return;
    }

    setLaborItems(laborItems.filter((item) => item.id !== laborItemId));
  };

  const calculateOrderTotals = () => {
    const cost = orderItems.reduce(
      (sum, item) => sum + item.quantity * toAmount(item.price_at_sale),
      0,
    );
    const retail = orderItems.reduce(
      (sum, item) => sum + item.quantity * orderItemRetailPrice(item),
      0,
    );

    setTotalPrice(cost);
    setTotalRetailPrice(retail);
  };

  const deleteOrderItem = async (orderItemId) => {
    const { error } = await supabase
      .from("order_items")
      .delete()
      .eq("id", orderItemId);

    if (error) {
      console.error("Klaida šalinant užsakymo elementą:", error.message);
      return;
    }

    setOrderItems(orderItems.filter((item) => item.id !== orderItemId));
  };

  const addOrderItems = async () => {
    const rows = addedParts.map((part) => ({
      order_id: id,
      part_id: part.id,
      quantity: part.quantity,
      price_at_sale: toAmount(part.price),
      retail_price: calculateRetailPrice(part.price, part.profit_percentage),
    }));

    const { error } = await supabase.from("order_items").insert(rows);

    if (error) {
      console.error("Klaida pridedant užsakymo elementą:", error.message);
      alert("Nepavyko pridėti dalių: " + error.message);
      return;
    }

    setAddedParts([]);
    setShowPartAddingSection(false);
    setShowAddedParts(true);
    fetchOrderItems();
  };

  const fetchOrderDetails = async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
    id,
    created_at,
    paid_at,
    closed_at,
    status,
    mileage,
    car:cars (
      id,
      car_name,
      registration_no,
      year,
      customer:customers (
        id,
        name,
        phone_number,
        creation_date
      )
    )
  `,
      )
      .eq("id", id)
      .single();

    if (error) {
      console.log(error);
    } else {
      setCar(data.car);
      setCustomer(data.car.customer);
      console.log(data.mileage);
      setMileage(data.mileage);
      setStatus(data.status);
      setCreatedAt(data.created_at);
      setClosedAt(data.closed_at);
      setPaidAt(data.paid_at);
    }
  };

  const saveOrderDetails = async (e) => {
    e.preventDefault();

    const { error } = await supabase
      .from("orders")
      .update({
        mileage: mileage === "" ? null : Number(mileage),
      })
      .eq("id", id);

    if (error) {
      console.error("Klaida išsaugant užsakymo duomenis:", error.message);
      return;
    }

    setShowOrderDetailsSection(false);
  };

  // Saved as soon as it is picked, so the change survives leaving the page by
  // any route (top navigation, back button, reload), not only via the button.
  const saveStatus = async (newStatus) => {
    if (newStatus === status) return;

    const { data, error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", id)
      // closed_at is set by the set_order_closed_at trigger in the database
      // (supabase/migrations/001_orders_closed_at.sql); read it back so
      // "Uždarytas" updates without a reload.
      .select("status, closed_at, paid_at")
      .single();

    if (error) {
      console.error("Klaida išsaugant statusą:", error.message);
      alert("Nepavyko pakeisti statuso: " + error.message);
      return;
    }

    setStatus(data.status);
    setClosedAt(data.closed_at);
    setPaidAt(data.paid_at);
  };

  const returnOrderDetailsSection = () => {
    return (
      <form style={styles.detailsForm} onSubmit={saveOrderDetails}>
        <div style={styles.detailsField}>
          <label style={text.label} htmlFor="order-mileage">
            Rida (km)
          </label>
          <input
            id="order-mileage"
            className="app-input"
            type="number"
            min="0"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
            placeholder="206000"
          />
        </div>
        <div style={styles.dashboardActions}>
          <button type="submit" className="app-btn app-btn-primary">
            Išsaugoti
          </button>
        </div>
      </form>
    );
  };

  // Retail is what the customer pays, so it leads; the bare part price sits
  // underneath it as the cost line.
  const returnPriceStack = (retail, cost) => (
    <span style={styles.priceStack}>
      <span>{formatPrice(retail)}</span>
      <span style={styles.priceCost}>Savikaina: {formatPrice(cost)}</span>
    </span>
  );

  const returnAddedParts = () => {
    return addedParts.map((part) => (
      <PartsCard
        key={part.id}
        onClick={() => removeCard(part.id)}
        header={part.partName}
        details={
          <>
            {part.partNumber && <p>Kodas: {part.partNumber}</p>}
            {part.quantity && <p>Kiekis: {part.quantity}</p>}
          </>
        }
        price={returnPriceStack(
          calculateRetailPrice(part.price, part.profit_percentage),
          part.price,
        )}
      />
    ));
  };

  const returnPartAddingSection = () => {
    return (
      <div style={styles.partAddingSection}>
        <div>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Ieškoti dalies..."
            label="Ieškoti dalių"
          />
        </div>

        <div style={styles.partAddingSectionContent}>
          <div style={styles.column}>
            <h2 style={text.sectionTitle}>Galimos dalys</h2>
            <div style={layout.content}>{returnAvailableParts()}</div>
          </div>
          <div style={styles.column}>
            <h2 style={text.sectionTitle}>Pasirinktos dalys</h2>
            <div style={layout.content}>
              {addedParts.length === 0 ? (
                <p style={layout.emptyState}>Dar nieko nepasirinkta</p>
              ) : (
                returnAddedParts()
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const selectCard = (id) => {
    const selectedPart = parts.find((part) => part.id === id);
    if (!selectedPart) return;

    const existingPart = addedParts.find((part) => part.id === id);
    if (existingPart) {
      setAddedParts(
        addedParts.map((part) =>
          part.id === id ? { ...part, quantity: part.quantity + 1 } : part,
        ),
      );
      return;
    } else {
      setAddedParts([...addedParts, { ...selectedPart, quantity: 1 }]);
    }
  };

  const removeCard = (id) => {
    const existingPart = addedParts.find((part) => part.id === id);
    if (!existingPart) return;

    if (existingPart.quantity > 1) {
      setAddedParts(
        addedParts.map((part) =>
          part.id === id ? { ...part, quantity: part.quantity - 1 } : part,
        ),
      );
    } else {
      setAddedParts(addedParts.filter((part) => part.id !== id));
    }
  };

  const query = search.trim().toLowerCase();

  const filteredParts = () => {
    if (query === "") {
      return parts;
    } else {
      const filteredParts = parts.filter((part) => {
        return (
          (part.partName ?? "").toLowerCase().includes(query) ||
          (part.partNumber ?? "").toLowerCase().includes(query) ||
          (part.replacement_code ?? "").toLowerCase().includes(query)
        );
      });
      return filteredParts;
    }
  };

  const returnAvailableParts = () => {
    if (filteredParts().length === 0) {
      return <p style={layout.emptyState}>Nėra dalių</p>;
    }
    return filteredParts().map((part) => (
      <PartsCard
        key={part.id}
        header={part.partName}
        details={
          <>
            {part.partNumber && <p>Kodas: {part.partNumber}</p>}
            {part.replacement_code && <p>Alt kodas: {part.replacement_code}</p>}
          </>
        }
        price={returnPriceStack(
          calculateRetailPrice(part.price, part.profit_percentage),
          part.price,
        )}
        onClick={() => selectCard(part.id)}
      />
    ));
  };

  const showOrderItems = () => {
    return orderItems.map((orderItem) => (
      <PartsCard
        key={orderItem.id}
        onDelete={() => deleteOrderItem(orderItem.id)}
        header={
          parts.find((part) => part.id === orderItem.part_id)?.partName ||
          "Nežinoma dalis"
        }
        details={
          <>
            <p>Kiekis: {orderItem.quantity}</p>
            {orderItem.parts.partNumber && (
              <p>Kodas: {orderItem.parts.partNumber}</p>
            )}
          </>
        }
        price={returnPriceStack(
          orderItemRetailPrice(orderItem),
          orderItem.price_at_sale,
        )}
      />
    ));
  };

  const showLaborItems = () =>
    laborItems.map((item) => (
      <PartsCard
        key={item.id}
        header={item.name}
        price={formatPrice(item.price)}
        onDelete={() => deleteLaborItem(item.id)}
      />
    ));

  const returnToOrders = () => {
    if (mileage === "") {
      alert("Prašome įvesti ridą");
      return;
    }
    // Status, parts and labor are all saved as they change, so this button
    // only navigates back to where the user came from.
    router.push(origin === "main" ? "/" : "/screens/orders");
  };

  return (
    <div className="app-page" style={layout.page}>
      <div style={styles.dashboard}>
        <div style={styles.dashboardTop}>
          <div>
            <span style={styles.eyebrow}>Užsakymas</span>
            <h1 style={text.pageTitle}>#{id}</h1>
          </div>
          <div style={styles.dashboardActions}>
            <button
              className="app-btn app-btn-danger"
              onClick={() => setShowDeleteDialog(true)}
            >
              Ištrinti užsakymą
            </button>

            <button
              className="app-btn app-btn-secondary"
              onClick={() =>
                setShowOrderDetailsSection(!showOrderDetailsSection)
              }
            >
              Įvesti rida
            </button>

            <StatusDropdown status={status} setStatus={saveStatus} />

            <button
              className="app-btn app-btn-primary"
              onClick={returnToOrders}
            >
              Grįžti
            </button>
          </div>
        </div>

        <CustomerCarInfo
          customer={customer}
          car={car}
          mileage={mileage}
          createdAt={createdAt}
          closedAt={closedAt}
          paidAt={paidAt}
          status={status} 
        />

        {showOrderDetailsSection && returnOrderDetailsSection()}

        <div style={styles.totals}>
          <div style={styles.totalRow}>
            <span style={styles.totalLabelMuted}>Dalių savikaina</span>
            <span style={styles.totalValueMuted}>
              {formatPrice(totalPrice)}
            </span>
          </div>
          <div style={styles.totalRow}>
            <span style={styles.totalLabelMuted}>Dalys su antkainiu</span>
            <span style={styles.totalValueMuted}>
              {formatPrice(totalRetailPrice)}
            </span>
          </div>
          <div style={styles.totalRow}>
            <span style={styles.totalLabelMuted}>Darbai</span>
            <span style={styles.totalValueMuted}>
              {formatPrice(totalLabor)}
            </span>
          </div>
          <div style={{ ...styles.totalRow, ...styles.grandTotalRow }}>
            <span style={styles.totalLabel}>Bendra suma</span>
            <span style={styles.totalValue}>
              {formatPrice(totalRetailPrice + totalLabor)}
            </span>
          </div>
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.partsHeaderContainer}>
          {showAddedParts && (
            <div style={styles.partsLaborHeaderContainer}>
              <button
                className="app-btn app-btn-secondary"
                style={{ backgroundColor: "green", color: "white" }}
                onClick={() => {
                  setShowPartAddingSection(!showPartAddingSection);
                  setShowAddedParts(!showAddedParts);
                }}
              >
                Pridėti dalis
              </button>
              <form style={styles.laborAddForm} onSubmit={addLaborItem}>
                <input
                  className="app-input"
                  style={{ flex: "2 1 180px" }}
                  type="text"
                  value={laborName}
                  onChange={(e) => setLaborName(e.target.value)}
                  placeholder="Pridėkite darbą"
                  required
                />
                <input
                  className="app-input"
                  style={{ flex: "1 1 100px", maxWidth: "140px" }}
                  type="text"
                  inputMode="decimal"
                  value={laborPrice}
                  onChange={(e) => {
                    setLaborPrice(e.target.value);
                    if (laborError) setLaborError("");
                  }}
                  placeholder="Kaina €"
                  required
                  aria-invalid={laborError ? true : undefined}
                />
                <button type="submit" className="app-btn app-btn-primary">
                  Pridėti
                </button>
                {laborError && (
                  <span role="alert" style={styles.laborError}>
                    {laborError}
                  </span>
                )}
              </form>
            </div>
          )}
          {showPartAddingSection && (
            <button className="app-btn app-btn-primary" onClick={addOrderItems}>
              Išsaugoti
            </button>
          )}
        </div>
        {showPartAddingSection && returnPartAddingSection()}
        {showAddedParts && (
          <div style={styles.orderLists}>
            <div style={styles.column}>
              <h2 style={text.sectionTitle}>Užsakymo dalys</h2>

              <div style={layout.content}>
                {orderItems.length === 0 ? (
                  <p style={layout.emptyState}>Dalių dar nepridėta</p>
                ) : (
                  showOrderItems()
                )}
              </div>
            </div>
            <div style={styles.column}>
              <h2 style={text.sectionTitle}>Atlikti darbai</h2>

              <div style={layout.content}>
                {laborItems.length === 0 ? (
                  <p style={layout.emptyState}>Darbų dar nepridėta</p>
                ) : (
                  showLaborItems()
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showDeleteDialog && (
        <DeleteOrderDialog
          target={{
            id,
            customerName: customer?.name,
            carName: car?.car_name,
            partsCount: orderItems.length,
            laborCount: laborItems.length,
          }}
          onCancel={() => setShowDeleteDialog(false)}
          // Mileage is not required here: the order is gone, so we skip the
          // "Prašome įvesti ridą" check that the Grįžti button does.
          onDeleted={() =>
            router.push(origin === "main" ? "/" : "/screens/orders")
          }
        />
      )}
    </div>
  );
}

const styles = {
  dashboard: {
    display: "flex",
    flexDirection: "column",
    gap: space.xl,
    padding: space.xl,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: radius.lg,
    boxShadow: shadow.sm,
  },
  dashboardTop: {
    display: "flex",
    flexWrap: "wrap",
    gap: space.md,
    alignItems: "center",
    justifyContent: "space-between",
  },
  dashboardActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: space.sm,
  },
  detailsForm: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-end",
    gap: space.md,
    paddingTop: space.lg,
    borderTop: `1px solid ${colors.border}`,
  },
  detailsField: {
    display: "flex",
    flexDirection: "column",
    gap: space.xs,
    flex: "1 1 200px",
    maxWidth: "240px",
  },
  eyebrow: {
    ...text.label,
    display: "block",
    color: colors.textSubtle,
  },
  totals: {
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
    alignSelf: "flex-end",
    width: "100%",
    // maxWidth: "380px",
    padding: space.lg,
    backgroundColor: colors.surfaceAlt,
    border: `1px solid ${colors.border}`,
    borderRadius: radius.md,
  },
  totalRow: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: space.md,
  },
  grandTotalRow: {
    marginTop: space.xs,
    paddingTop: space.md,
    borderTop: `1px dashed ${colors.borderStrong}`,
  },
  totalLabel: {
    ...text.label,
    color: colors.text,
  },
  totalLabelMuted: {
    ...text.label,
    color: colors.textSubtle,
  },
  totalValueMuted: {
    fontSize: "1rem",
    fontWeight: 600,
    fontVariantNumeric: "tabular-nums",
    color: colors.textMuted,
  },
  priceStack: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "2px",
  },
  priceCost: {
    fontSize: "0.75rem",
    fontWeight: 500,
    color: colors.textMuted,
  },
  totalValue: {
    fontSize: "1.6rem",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    fontVariantNumeric: "tabular-nums",
    color: colors.accent,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    gap: space.xl,
    width: "100%",
  },
  partAddingSection: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },

  partAddingSectionContent: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: space.xl,
    marginTop: space.md,
    width: "100%",
  },
  column: {
    display: "flex",
    flexDirection: "column",
    gap: space.md,
    minWidth: 0,
  },
  partsHeaderContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: space.md,
    paddingBottom: space.md,
    borderBottom: `1px solid ${colors.border}`,
  },
  // Labor and parts lists side by side; stacks on narrow screens.
  orderLists: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: space.xl,
    width: "100%",
    alignItems: "start",
  },
  laborAddForm: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.sm,
  },
  laborError: {
    flexBasis: "100%",
    fontSize: "0.8rem",
    color: colors.danger,
  },
  partsLaborHeaderContainer: {
    display: "flex",
    flex: 1,
    flexDirection: "row",
    gap: space.md,
    justifyContent: "space-between",
  },
};
