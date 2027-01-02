import { useState } from "react";
import { supabase } from "@/app/supabaseClient";
import LaborForm from "./LaborForm";

export default function NewLaborFlow({
  showLaborForm,
  setShowLaborForm,
  fetchLabors,
}) {
  const [laborName, setLaborName] = useState("");
  const [laborPrice, setLaborPrice] = useState("");
  const [laborType, setLaborType] = useState("Kita");

  const handleLaborAdding = (e) => {
    e.preventDefault();
    addLabor();
    resetValues();
  };

  const addLabor = async () => {
    const normalizedPrice = parseFloat(String(laborPrice).replace(",", "."));

    const { error } = await supabase.from("labor_templates").insert([
      {
        name: laborName,
        default_price: normalizedPrice,
        labor_type: laborType,
      },
    ]);

    if (error) {
      console.error("Klaida pridedant darbą:", error.message);
      alert(
        error.code === "23505" // the name is already in the list
          ? "Darbas tokiu pavadinimu jau yra sąraše."
          : "Nepavyko pridėti darbo: " + error.message,
      );
    } else {
      setShowLaborForm(false);
      resetValues();
      fetchLabors(); // Atkuriame dalis po pridėjimo
    }
  };

  const resetValues = () => {};
  return (
    <>
      {showLaborForm && (
        <div style={styles.formWrapper}>
          <LaborForm
            setShowLaborForm={setShowLaborForm}
            laborName={laborName}
            setLaborName={setLaborName}
            laborPrice={laborPrice}
            setLaborPrice={setLaborPrice}
            laborType={laborType}
            setLaborType={setLaborType}
            handleLaborAdding={handleLaborAdding}
            resetValues={resetValues}
            submitButtonText={"Pridėti"}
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
