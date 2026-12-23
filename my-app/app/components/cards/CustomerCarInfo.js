import PropTypes from "prop-types";
import { colors, radius, space } from "../../theme";

const Field = ({ label, value }) => (
  <div style={styles.field}>
    <span style={styles.label}>{label}</span>
    <span style={styles.value}>{value ?? "-"}</span>
  </div>
);

// "2026-12-21 14:05"; undefined (shown as "-") when there is no date.
const formatDateTime = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleString("lt-LT", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CustomerCarInfo = ({
  customer,
  car,
  mileage,
  createdAt,
  closedAt,
  paidAt,
  status,
}) => {
  return (
    <div style={styles.root}>
      <Field label="Klientas" value={customer?.name} />
      <Field label="Telefonas" value={customer?.phone_number} />
      <Field
        label="Automobilis"
        value={
          car?.car_name
            ? `${car.car_name}${car.registration_no ? ` · ${car.registration_no}` : ""}`
            : undefined
        }
      />
      <Field
        label="Rida"
        value={mileage || mileage === 0 ? `${mileage} km` : undefined}
      />
      <Field label="Sukurtas" value={formatDateTime(createdAt) ?? "-"} />
      <Field
        label={status === "Canceled" ? "Atšauktas" : "Darbas baigtas"}
        value={formatDateTime(closedAt) ?? "-"}
      />
      <Field label="Apmokėtas" value={formatDateTime(paidAt) ?? "-"} />
      {/* <div style={styles.field}>
        <span style={styles.label}>Sukurtas</span>
        <span style={styles.value}>{formatDateTime(createdAt) ?? "-"}</span>
        <span style={{ ...styles.label, marginTop: space.sm }}>
          {status === "Canceled" ? "Atšauktas" : "Darbas baigtas"}
        </span>
        <span style={styles.value}>{formatDateTime(closedAt) ?? "-"}</span>
        <span style={{ ...styles.label, marginTop: space.sm }}>Apmokėtas</span>
        <span style={styles.value}>{formatDateTime(paidAt) ?? "-"}</span>
      </div> */}
    </div>
  );
};

const styles = {
  root: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: space.md,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    padding: `${space.md} ${space.lg}`,
    backgroundColor: colors.surfaceAlt,
    border: `1px solid ${colors.border}`,
    borderRadius: radius.md,
    minWidth: 0,
  },
  label: {
    fontSize: "0.7rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: colors.textSubtle,
  },
  value: {
    fontSize: "1rem",
    fontWeight: 600,
    color: colors.text,
    overflowWrap: "anywhere",
  },
};

CustomerCarInfo.propTypes = {
  customer: PropTypes.shape({
    name: PropTypes.string,
    phone_number: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  }),
  car: PropTypes.shape({
    car_name: PropTypes.string,
    registration_no: PropTypes.string,
  }),
  mileage: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  createdAt: PropTypes.string,
  closedAt: PropTypes.string,
  paidAt: PropTypes.string,
  status: PropTypes.string,
};

export default CustomerCarInfo;
