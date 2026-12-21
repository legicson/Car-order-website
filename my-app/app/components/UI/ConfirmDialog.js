"use client";

import Modal from "react-bootstrap/Modal";
import { colors, space } from "../../theme";

// Generic "are you sure?" popup for destructive actions. While `busy` is true
// the buttons are disabled and the popup cannot be dismissed, so a double
// click or an accidental Esc cannot interrupt a delete halfway.
export default function ConfirmDialog({
  show,
  title,
  children,
  confirmText = "Ištrinti",
  busyText = "Trinama…",
  cancelText = "Atšaukti",
  onConfirm,
  onCancel,
  busy = false,
  error = "",
}) {
  return (
    <Modal
      show={show}
      onHide={() => {
        if (!busy) onCancel();
      }}
      backdrop={busy ? "static" : true}
      keyboard={!busy}
      centered
    >
      <Modal.Header closeButton={!busy}>
        <Modal.Title style={styles.title}>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={styles.body}>
        {children}
        {error && (
          <p role="alert" style={styles.error}>
            {error}
          </p>
        )}
      </Modal.Body>
      <Modal.Footer>
        <button
          type="button"
          className="app-btn app-btn-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          {cancelText}
        </button>
        <button
          type="button"
          className="app-btn app-btn-danger"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? busyText : confirmText}
        </button>
      </Modal.Footer>
    </Modal>
  );
}

const styles = {
  title: {
    fontSize: "1.2rem",
    fontWeight: 700,
    color: colors.text,
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
    color: colors.text,
  },
  error: {
    margin: 0,
    padding: `${space.sm} ${space.md}`,
    backgroundColor: colors.dangerSoft,
    borderRadius: "6px",
    color: colors.danger,
    fontSize: "0.9rem",
  },
};
