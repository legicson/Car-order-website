import { useState } from "react";
import { supabase } from "@/app/supabaseClient";
import PartForm from "@/app/components/forms/PartForm";
import { parseDecimal } from "@/app/lib/numbers";

export default function NewPartFlow({
  showPartForm,
  setShowPartForm,
  fetchParts,
}) {
  const [partName, setPartName] = useState("");
  const [partPrice, setPartPrice] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [replacementCode, setReplacementCode] = useState("");
  const [profitPercentage, setProfitPercentage] = useState("");
  const [saving, setSaving] = useState(false);

  const resetValues = () => {
    setPartName("");
    setPartPrice("");
    setPartNumber("");
    setReplacementCode("");
    setProfitPercentage("");
  };

  const handlePartAdding = (e) => {
    e.preventDefault();
    if (saving) return; // a double-click would create the part twice
    addPart();
  };

  const addPart = async () => {
    const normalizedPrice = parseFloat(String(partPrice).replace(",", "."));
    const profit = parseDecimal(profitPercentage);
    setSaving(true);
    const { error } = await supabase.from("parts").insert([
      {
        partName: partName,
        price: normalizedPrice,
        partNumber: partNumber,
        replacement_code: replacementCode,
        profit_percentage: profit,
      },
    ]);
    setSaving(false);

    if (error) {
      console.error("Klaida pridedant dalį:", error.message);
      alert("Nepavyko pridėti dalies: " + error.message);
    } else {
      setShowPartForm(false);
      resetValues();
      fetchParts(); // Atkuriame dalis po pridėjimo
    }
  };
  return (
    <>
      {showPartForm && (
        <div style={styles.formWrapper}>
          <PartForm
            partName={partName}
            setPartName={setPartName}
            partPrice={partPrice}
            setPartPrice={setPartPrice}
            partNumber={partNumber ?? ""}
            setPartNumber={setPartNumber}
            replacementCode={replacementCode ?? ""}
            setReplacementCode={setReplacementCode}
            profitPercentage={profitPercentage}
            setProfitPercentage={setProfitPercentage}
            handlePartAdding={handlePartAdding}
            setShowPartForm={setShowPartForm}
            resetValues={resetValues}
            submitButtonText={"Išsaugoti"}
          />
        </div>
      )}
    </>
  );
}

const styles = {
  formWrapper: {
    display: "flex",
    justifyContent: "center",
    width: "100%",
  },
};
