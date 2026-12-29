import { useState } from "react";
import { supabase } from "@/app/supabaseClient";
import AddPartForm from "@/app/components/forms/AddPartForm";
import { parseDecimal } from "@/app/lib/numbers";
import formStyles from "../UI/formStyles";

const NAME_MIN_LENGTH = 3;

const LABOR_TYPES = [
  "Diagnostika",
  "Techninė priežiūra",
  "Variklis",
  "Transmisija",
  "Stabdžiai",
  "Važiuoklė",
  "Elektra",
  "Kita",
];

export default function NewLaborFlow({
  showLaborForm,
  setShowLaborForm,
  fetchLabors,
}) {
  const [laborName, setLaborName] = useState("");
  const [laborPrice, setLaborPrice] = useState("");
  const [laborType, setLaborType] = useState("Kita");
  const [errors, setErrors] = useState({});

  const resetValues = () => {
    setLaborName("");
    setLaborPrice("");
    setLaborType("Kita");
  };

  const validators = {
    laborName: (value) => {
      const trimmed = String(value ?? "").trim();
      if (!trimmed) return "Įveskite dalies pavadinimą.";
      if (trimmed.length < NAME_MIN_LENGTH) {
        return `Pavadinimas turi būti bent ${NAME_MIN_LENGTH} simbolių.`;
      }
      return "";
    },
    laborPrice: (value) => {
      const trimmed = String(value ?? "").trim();
      if (!trimmed) return "Įveskite dalies kainą.";
      if (!/^\d+([.,]\d{1,2})?$/.test(trimmed)) {
        return "Kaina turi būti skaičius su ne daugiau nei 2 skaičiais po kablelio.";
      }
      return "";
    },
  };

  const handleChange = (field, setValue) => (e) => {
    const value = e.target.value;
    setValue(value);
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validators[field](value) }));
    }
  };

  const handleBlur = (field) => (e) => {
    setErrors((prev) => ({
      ...prev,
      [field]: validators[field](e.target.value),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {
      laborName: validators.laborName(laborName),
      laborPrice: validators.laborPrice(laborPrice),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
  };
  return (
    <>
      {showLaborForm && (
        <form style={formStyles.card} onSubmit={handleSubmit} noValidate>
          <div style={formStyles.fields}>
            <h2 style={formStyles.title}>Darbas</h2>
            <div style={formStyles.field}>
              <label htmlFor="labor-name">Darbo pavadinimas</label>
              <input
                id="labor-name"
                className="app-input"
                style={errors.partName ? formStyles.inputError : undefined}
                type="text"
                value={laborName}
                onChange={handleChange("laborName", setLaborName)}
                onBlur={handleBlur("laborName")}
                minLength={NAME_MIN_LENGTH}
                required
                placeholder="Diagnostika"
                aria-invalid={errors.laborName ? true : undefined}
                aria-describedby={
                  errors.partName ? "labor-name-error" : undefined
                }
              />
              {errors.laborName && (
                <span
                  id="part-name-error"
                  style={formStyles.error}
                  role="alert"
                >
                  {errors.laborName}
                </span>
              )}
            </div>
            <div style={formStyles.field}>
              <label htmlFor="labor-price">Darbo kaina</label>
              <input
                id="labor-price"
                className="app-input"
                style={errors.laborPrice ? formStyles.inputError : undefined}
                type="text"
                value={laborPrice}
                onChange={handleChange("laborPrice", setLaborPrice)}
                onBlur={handleBlur("laborPrice")}
                inputMode="decimal"
                required
                placeholder="0,00"
                aria-invalid={errors.laborPrice ? true : undefined}
                aria-describedby={
                  errors.laborPrice ? "part-price-error" : undefined
                }
              />
              {errors.laborPrice && (
                <span
                  id="part-name-error"
                  style={formStyles.error}
                  role="alert"
                >
                  {errors.laborPrice}
                </span>
              )}
            </div>
            <div style={formStyles.field}>
              <label htmlFor="labor-type">Darbo tipas</label>
              <select
                id="labor-type"
                className="app-input"
                value={laborType}
                onChange={(e) => setLaborType(e.target.value)}
              >
                {LABOR_TYPES.map((item) => {
                  return (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
          <div style={formStyles.buttonRow}>
            <button type="submit" className="app-btn app-btn-primary">
              Pridėti
            </button>
            <button
              type="button"
              className="app-btn app-btn-secondary"
              onClick={() => {
                setErrors({});
                setShowLaborForm(false);

                resetValues();
              }}
            >
              Atšaukti
            </button>
          </div>
        </form>
      )}
    </>
  );
}
