"use client";

import CustomButton from "@/app/components/UI/CustomButton";
import PartForm from "@/app/components/forms/PartForm";
import { useState, useEffect } from "react";
import PartsCard from "@/app/components/cards/PartsCard";
import SearchInput from "@/app/components/UI/SearchInput";
import { layout, text } from "@/app/theme";
import NewPartFlow from "@/app/components/forms/NewPartFlow";
import NewLaborFlow from "@/app/components/forms/NewLaborFlow";
import { parseDecimal } from "@/app/lib/numbers";

import { supabase } from "../../supabaseClient";
import LaborForm from "@/app/components/forms/LaborForm";

export default function PartsPage({ children }) {
  const [showPartForm, setShowPartForm] = useState(false);
  const [showEditPartForm, setShowEditPartForm] = useState(false);
  const [showLaborForm, setShowLaborForm] = useState(false);
  const [showLaborEditForm, setShowLaborEditForm] = useState(false);
  const [chosenType, setChosenType] = useState("parts");

  const [parts, setParts] = useState([]);
  const [labors, setLabors] = useState([]);
  const [search, setSearch] = useState("");

  const [partName, setPartName] = useState("");
  const [partPrice, setPartPrice] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [replacementCode, setReplacementCode] = useState("");
  const [profitPercentage, setProfitPercentage] = useState("");

  const [laborName, setLaborName] = useState("");
  const [laborPrice, setLaborPrice] = useState("");
  const [laborType, setLaborType] = useState("");
  const [selectedPart, setSelectedPart] = useState(null);

  const editPart = async (partId) => {
    const normalizedPrice = parseFloat(String(partPrice).replace(",", "."));
    const profit = parseDecimal(profitPercentage);
    const { error } = await supabase
      .from("parts")
      .update({
        partName: partName,
        price: normalizedPrice,
        partNumber: partNumber,
        replacement_code: replacementCode,
        profit_percentage: profit,
      })
      .eq("id", partId);

    if (error) {
      console.error("Klaida redaguojant dalį:", error.message);
      alert("Nepavyko išsaugoti dalies: " + error.message);
    } else {
      setShowEditPartForm(false);
      resetValues();
      fetchParts(); // Atkuriame dalis po redagavimo
    }
  };

  const editLabor = async (partId) => {
    const normalizedPrice = parseFloat(String(laborPrice).replace(",", "."));

    const { error } = await supabase
      .from("labor_templates")
      .update({
        name: laborName,
        default_price: normalizedPrice,
        labor_type: laborType,
      })
      .eq("id", partId);

    if (error) {
      console.error("Klaida redaguojant darbą:", error.message);
      alert(
        error.code === "23505" // the name is already in the list
          ? "Darbas tokiu pavadinimu jau yra sąraše."
          : "Nepavyko išsaugoti darbo: " + error.message,
      );
    } else {
      setShowLaborEditForm(false);
      resetValues();
      fetchLabors(); // Atkuriame dalis po redagavimo
    }
  };

  const deletePart = async (partId) => {
    const { error } = await supabase
      .from("parts")
      .update({ active: false })
      .eq("id", partId);

    if (error) {
      console.error("Klaida trinant dalį:", error.message);
    } else {
      fetchParts(); // Atkuriame dalis po trynimo
    }
  };

  const deleteLabor = async (laborId) => {
    const { error } = await supabase
      .from("labor_templates")
      .update({ active: false })
      .eq("id", laborId);

    if (error) {
      console.error("Klaida trinant darbą:", error.message);
    } else {
      fetchLabors();
    }
  };

  const handlePartEdit = (e) => {
    e.preventDefault();
    editPart(selectedPart.id);
  };

  const handleLaborEdit = (e) => {
    e.preventDefault();
    editLabor(selectedPart.id);
  };

  const handleItemDelete = (itemId) => {
    if (chosenType === "parts") {
      deletePart(itemId);
    } else {
      deleteLabor(itemId);
    }
  };

  const resetValues = () => {
    setPartName("");
    setPartPrice("");
    setPartNumber("");
    setReplacementCode("");
    setProfitPercentage("");

    setLaborName("");
    setLaborPrice("");
    setLaborType("");
    setSelectedPart(null);
  };

  const fetchParts = async () => {
    const { data, error } = await supabase
      .from("parts")
      .select("*")
      .eq("active", true);

    if (error) {
      console.error("Klaida gaunant dalis:", error.message);
    } else {
      setParts(data.sort((a, b) => new Date(b.id) - new Date(a.id)));
    }
  };

  const fetchLabors = async () => {
    const { data, error } = await supabase
      .from("labor_templates")
      .select("*")
      .eq("active", true);

    if (error) {
      console.error("Klaida gaunant darbus:", error.message);
    } else {
      setLabors(data.sort((a, b) => new Date(b.id) - new Date(a.id)));
    }
  };

  useEffect(() => {
    fetchParts();
  }, [showPartForm]);

  useEffect(() => {
    fetchLabors();
  }, [showLaborForm]);
  const query = search.trim().toLowerCase();

  const items = chosenType === "parts" ? parts : labors;

  const filteredParts = () => {
    if (query) {
      if (chosenType === "parts") {
        return parts.filter((part) => {
          const name = String(part.partName ?? "").toLowerCase();
          const number = String(part.partNumber ?? "").toLowerCase();
          return name.includes(query) || number.includes(query);
        });
      } else {
        return labors.filter((labor) => {
          const name = String(labor.name ?? "").toLowerCase();
          const type = String(labor.labor_type ?? "").toLowerCase();
          return name.includes(query) || type.includes(query);
        });
      }
    } else {
      return items;
    }
  };

  const filteredItems = filteredParts();
  const showParts = () => {
    return filteredItems.map((part) => (
      <PartsCard
        key={part.id}
        header={chosenType === "parts" ? part.partName : part.name}
        details={chosenType === "parts" ? part.partNumber : part.labor_type}
        price={chosenType === "parts" ? part.price : part.default_price}
        onDelete={() => handleItemDelete(part.id)}
        onClick={() =>
          chosenType === "parts"
            ? onPartCardClick(part)
            : onLaborCardClick(part)
        }
      />
    ));
  };

  // The numeric columns come back as numbers, but the form fields are text
  // inputs, so everything has to land in state as a string.
  const toFieldValue = (value) => (value == null ? "" : String(value));

  const onPartCardClick = (part) => {
    setPartName(toFieldValue(part.partName));
    setPartPrice(toFieldValue(part.price));
    setPartNumber(toFieldValue(part.partNumber));
    setReplacementCode(toFieldValue(part.replacement_code));
    setProfitPercentage(toFieldValue(part.profit_percentage));
    setSelectedPart(part);
    setShowEditPartForm(true);
  };

  const onLaborCardClick = (labor) => {
    setLaborName(toFieldValue(labor.name));
    setLaborPrice(toFieldValue(labor.default_price));
    setLaborType(labor.labor_type ?? "Kita");
    setSelectedPart(labor);
    setShowLaborEditForm(true);
  };

  const returnContent = () => {
    if (chosenType === "parts") {
      if (parts.length === 0) {
        return <p style={layout.emptyState}>Dalių dar nėra</p>;
      }
      if (filteredItems.length === 0) {
        return (
          <p style={layout.emptyState}>Pagal „{search.trim()}“ dalių nerasta</p>
        );
      }
    } else {
      if (labors.length === 0) {
        return <p style={layout.emptyState}>Darbų dar nėra</p>;
      }
      if (filteredItems.length === 0) {
        return (
          <p style={layout.emptyState}>Pagal „{search.trim()}“ darbų nerasta</p>
        );
      }
    }
    return showParts();
  };

  return (
    <div className="app-page" style={layout.page}>
      {!showPartForm &&
        !showLaborForm &&
        !showEditPartForm &&
        !showLaborEditForm && (
          <>
            <div style={layout.header}>
              <div>
                <h1 style={text.pageTitle}>Dalys ir Darbai</h1>
                <p style={layout.subtitle}>
                  {query
                    ? `Rasta ${filteredItems.length} iš ${items.length}`
                    : chosenType === "parts"
                      ? `${parts.length} ${parts.length === 1 ? "dalis" : "dalys"} duomenų bazėje`
                      : `${labors.length} ${labors.length === 1 ? "darbas" : "darbai"} duomenų bazėje`}
                </p>
              </div>
              <div>
                <CustomButton
                  ButtonText="+ Pridėti dalį"
                  onClick={() => setShowPartForm(true)}
                />
                <CustomButton
                  ButtonText="+ Pridėti darbą"
                  onClick={() => setShowLaborForm(true)}
                />
              </div>
            </div>

            <div style={layout.toolbar}>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Ieškoti pagal pavadinimą arba kodą"
                label="Ieškoti dalių"
              />
              <button
                className={`app-chip${chosenType === "parts" ? " is-active" : ""}`}
                onClick={() => setChosenType("parts")}
              >
                <span>Dalys</span>
              </button>
              <button
                className={`app-chip${chosenType === "labors" ? " is-active" : ""}`}
                onClick={() => setChosenType("labors")}
              >
                <span>Darbai</span>
              </button>
            </div>

            <div style={layout.list}>{returnContent()}</div>
          </>
        )}

      {showPartForm && (
        <NewPartFlow
          showPartForm={showPartForm}
          setShowPartForm={setShowPartForm}
          fetchParts={fetchParts}
        />
      )}

      {showLaborForm && (
        <NewLaborFlow
          showLaborForm={showLaborForm}
          setShowLaborForm={setShowLaborForm}
          fetchLabors={fetchLabors}
        />
      )}

      {showEditPartForm && (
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
            handlePartAdding={handlePartEdit}
            setShowPartForm={setShowEditPartForm}
            resetValues={resetValues}
            submitButtonText={"Išsaugoti"}
          />
        </div>
      )}
      {showLaborEditForm && (
        <div style={styles.formWrapper}>
          <LaborForm
            setShowLaborForm={setShowLaborEditForm}
            laborName={laborName}
            setLaborName={setLaborName}
            laborPrice={laborPrice}
            setLaborPrice={setLaborPrice}
            laborType={laborType}
            setLaborType={setLaborType}
            handleLaborAdding={handleLaborEdit}
            resetValues={resetValues}
            submitButtonText={"Išsaugoti"}
          />
        </div>
      )}
    </div>
  );
}

const styles = {
  formWrapper: {
    display: "flex",
    justifyContent: "center",
    width: "100%",
  },
};
