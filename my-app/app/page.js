"use client";

import { useState, useEffect } from "react";
import AddButtonsRow from "./components/UI/AddButtonsRow";
import { supabase } from "./supabaseClient"; // Importuojame klientą
import Card from "./components/cards/Card";
import { useRouter } from "next/navigation";
import CarAddForm from "./components/forms/CarAddForm";
import { colors, layout, text } from "./theme";
import NewPartFlow from "./components/forms/NewPartFlow";
import NewCustomerFlow from "./components/forms/NewCustomerFlow";
import OrderCard from "./components/cards/OrderCard";
import DeleteOrderDialog, {
  deleteTargetFromOrder,
} from "./components/DeleteOrderDialog";
// import {calculateOrderTotalPrice} from "./lib/money";

export default function Home() {
  const router = useRouter();
  const [customers, setCustomers] = useState([]);
  const [cars, setCars] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderToDelete, setOrderToDelete] = useState(null);

  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [step, setStep] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [carName, setCarName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [year, setYear] = useState("");
  const [comment, setComment] = useState("");
  const [vin, setVin] = useState("");

  const [showOrderForm, setShowOrderForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [showCarForm, setShowCarForm] = useState(false);

  const [showPartForm, setShowPartForm] = useState(false);

  const resetValues = () => {
    setCustomerName("");
    setCustomerPhone("");
    setCarName("");
    setRegistrationNumber("");
    setYear("");
    setComment("");
    setVin("");
    setSelectedCustomer(null);
    setStep(1);
    setShowCustomerForm(false);
    setShowCarForm(false);
    setShowPartForm(false);
  };

  // Navigacijos funkcijos
  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  async function fetchOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
      *,
      order_items (
        *,
        parts (*)
      ),
      labor_items (*),
      cars (
        *,
        customers (*)
      )
    `,
      )
      .in("status", ["Active", "Waiting for parts", "Finished", "Paid"]);

    if (error) {
      console.error("Error fetching all orders:", error);
      return null;
    }

    setOrders(
      data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    );
  }

  const fetchCustomers = async () => {
    const { data, error } = await supabase.from("customers").select("*");

    if (error) {
      console.error("Klaida gaunant vartotojus:", error.message);
    } else {
      setCustomers(data);
    }
  };

  const fetchCars = async () => {
    const { data, error } = await supabase.from("cars").select("*");

    if (error) {
      console.error("Klaida gaunant automobilius:", error.message);
    } else {
      setCars(data);
    }
  };

  const addCustomer = async () => {
    if (!customerName.trim()) return;

    const { data, error } = await supabase
      .from("customers")
      .insert([
        {
          name: customerName,
          phone_number: customerPhone,
        },
      ])
      .select();

    if (error) {
      console.error("Klaida pridedant vartotoją:", error.message);
    } else {
      return data[0].id;
    }
  };

  const addCar = async (newCustomerId) => {
    if (!carName.trim()) return;

    const { error } = await supabase.from("cars").insert([
      {
        car_name: carName,
        registration_no: registrationNumber,
        year: year,
        user_id: newCustomerId,
        comment: comment,
        vin: vin,
      },
    ]);

    if (error) {
      console.error("Klaida pridedant automobilį:", error.message);
    }
  };

  const addOrder = async (car) => {
    if (!car) return;

    const { data, error } = await supabase
      .from("orders")
      .insert([
        {
          car_id: car.id,
          status: "Active",
          mileage: "0",
        },
      ])
      .select();

    if (error) {
      console.error("Klaida pridedant uzsakyma:", error.message);
    } else {
      return data[0].id;
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchCars();
    fetchOrders();
  }, []);

  const handleAddingCarCustomer = async (e) => {
    e.preventDefault();

    let newCustomerId;
    if (showCarForm) {
      newCustomerId = selectedCustomer.id;
    } else {
      newCustomerId = await addCustomer();
    }

    if (newCustomerId) {
      await addCar(newCustomerId);
      fetchCustomers();
      fetchCars();
      resetValues();
    } else {
      console.log("Nepavyko prideti kliento");
    }
  };

  const returnSelectableCustomerList = () => {
    return (
      <div style={layout.picker}>
        <div style={layout.pickerHeader}>
          <div>
            <h2 style={layout.pickerTitle}>
              {showOrderForm
                ? "Pasirinkite klientą naujam užsakymui"
                : "Pasirinkite klientą, kuriam norite pridėti automobilį"}
            </h2>
            <p style={layout.subtitle}>1 žingsnis iš 2</p>
          </div>
          <button
            type="button"
            className="app-btn app-btn-secondary"
            onClick={() => {
              setShowOrderForm(false);
              resetValues();
            }}
          >
            Atšaukti
          </button>
        </div>
        <div style={layout.list}>
          {customers.map((customer) => (
            <Card
              key={customer.id}
              id={customer.id}
              header={customer.name}
              addionalDetails={customer.phone_number}
              onClick={() => onClickSetSelectedCustomer(customer)}
            />
          ))}
        </div>
      </div>
    );
  };

  const onClickSetSelectedCustomer = (item) => {
    setSelectedCustomer(item);
    nextStep();
  };

  const onClickSetSelectedCar = async (item) => {
    const orderId = await addOrder(item);
    setShowOrderForm(false);
    resetValues();
    router.push(`/screens/orders/${orderId}`);
  };

  const returnCarListForOrder = () => {
    if (!selectedCustomer) return null;
    const customerCars = cars.filter(
      (car) => car.user_id === selectedCustomer.id,
    );
    return (
      <div style={layout.picker}>
        <div>
          <h2 style={layout.pickerTitle}>Pasirinkite automobilį</h2>
          <p style={layout.subtitle}>
            2 žingsnis iš 2 · {selectedCustomer.name}
          </p>
        </div>

        <div style={layout.list}>
          {customerCars.length === 0 ? (
            <p style={layout.emptyState}>
              Šis klientas dar neturi pridėtų automobilių
            </p>
          ) : (
            customerCars.map((car) => (
              <Card
                key={car.id}
                id={car.id}
                header={car.car_name}
                addionalDetails={car.registration_no}
                onClick={() => {
                  onClickSetSelectedCar(car);
                }}
              />
            ))
          )}
        </div>

        <div style={layout.toolbar}>
          <button
            type="button"
            className="app-btn app-btn-secondary"
            onClick={() => {
              prevStep();
            }}
          >
            Grįžti
          </button>
          <button
            type="button"
            className="app-btn app-btn-secondary"
            onClick={() => {
              setShowOrderForm(false);
              resetValues();
            }}
          >
            Atšaukti
          </button>
        </div>
      </div>
    );
  };

  const onClickSetSelectedOrder = async (orderId) => {
    router.push(`/screens/orders/${orderId}?origin=main`);
  };
  const toAmount = (value) => Number(value) || 0;
  const formatPrice = (value) => `${toAmount(value).toFixed(2)} €`;

  const calculateOrderTotalPrice = (order) => {
    return order.order_items.reduce(
      (sum, item) => sum + item.quantity * toAmount(item.price_at_sale),
      0,
    );
  };

  const calculateOrderTotalIncome = (order) => {
    const total = order.order_items.reduce(
      (sum, item) =>
        sum + item.quantity * toAmount(item.retail_price ?? item.price_at_sale),
      0,
    );

    const labor = (order.labor_items || []).reduce(
      (sum, item) => sum + toAmount(item.price),
      0,
    );

    return total + labor;
  };

  const calculateOrderTotalProfit = () => {
    return orders
      .filter((order) => order.status === "Paid")
      .reduce(
        (sum, order) =>
          sum +
          calculateOrderTotalIncome(order) -
          calculateOrderTotalPrice(order),
        0,
      );
  };

  const countByStatus = (status) =>
    orders.filter((order) => order.status === status).length;

  const activeOrders = orders.filter((order) =>
    ["Active", "Waiting for parts", "Finished"].includes(order.status),
  );

  return (
    <div className="app-page" style={layout.page}>
      {!showOrderForm && !showCustomerForm && !showCarForm && !showPartForm && (
        <>
          <div style={layout.header}>
            <div>
              <h1 style={text.pageTitle}>Pagrindinis puslapis</h1>
              <p style={layout.subtitle}>
                Sukurkite užsakymą arba papildykite serviso duomenis
              </p>
            </div>
          </div>

          <div className="app-stats">
            <div
              className="app-stat"
              style={{ "--stat-accent": colors.warning }}
            >
              <span className="app-stat-label">Vykdomi užsakymai</span>
              <span className="app-stat-value">
                {countByStatus("Active") +
                  countByStatus("Finished") +
                  countByStatus("Waiting for parts")}
              </span>
            </div>
            <div
              className="app-stat"
              style={{ "--stat-accent": colors.danger }}
            >
              <span className="app-stat-label">Laukia dalių</span>
              <span className="app-stat-value">
                {countByStatus("Waiting for parts")}
              </span>
            </div>
            <div
              className="app-stat"
              style={{ "--stat-accent": colors.danger }}
            >
              <span className="app-stat-label">Laukia apmokėjimo</span>
              <span className="app-stat-value">
                {countByStatus("Finished")}
              </span>
            </div>
            <div
              className="app-stat"
              style={{ "--stat-accent": colors.success }}
            >
              <span className="app-stat-label">Viso pelnas</span>
              <span className="app-stat-value">
                {formatPrice(calculateOrderTotalProfit())}
              </span>
            </div>
          </div>

          <AddButtonsRow
            setAddCustomerModalOpen={setShowCustomerForm}
            setAddOrderModalOpen={setShowOrderForm}
            setAddCarModalOpen={setShowCarForm}
            setAddPartModalOpen={setShowPartForm}
          />

          <h2 style={style.sectionTitle}>Aktyvūs užsakymai</h2>
        </>
      )}

      <div style={{ ...layout.content, ...style.content }}>
        {!showOrderForm &&
          !showCustomerForm &&
          !showCarForm &&
          !showPartForm &&
          (activeOrders.length === 0 ? (
            <p style={{ ...layout.emptyState, width: "100%" }}>
              Aktyvių užsakymų nėra
            </p>
          ) : (
            activeOrders.map((order) => (
              <OrderCard
                key={order.id}
                id={order.id}
                customerName={order.cars.customers.name}
                carName={order.cars.car_name}
                createdAt={order.created_at}
                status={order.status}
                onClick={() => onClickSetSelectedOrder(order.id)}
                onDelete={() => setOrderToDelete(deleteTargetFromOrder(order))}
                totalPrice={calculateOrderTotalPrice(order)}
                totalRevenue={calculateOrderTotalIncome(order)}
              />
            ))
          ))}

        {showPartForm && (
          <NewPartFlow
            showPartForm={showPartForm}
            setShowPartForm={setShowPartForm}
            fetchParts={() => {}}
          />
        )}

        {showCarForm &&
          ((step === 1 && returnSelectableCustomerList()) ||
            (step === 2 && (
              <CarAddForm
                carName={carName}
                setCarName={setCarName}
                registrationNumber={registrationNumber}
                setRegistrationNumber={setRegistrationNumber}
                year={year}
                setYear={setYear}
                vin={vin}
                setVin={setVin}
                comment={comment}
                setComment={setComment}
                handleAddingCarCustomer={handleAddingCarCustomer}
                prevStep={prevStep}
                submitText={"Pridėti"}
              />
            )))}

        {showOrderForm &&
          ((step === 1 && returnSelectableCustomerList()) ||
            (step === 2 && returnCarListForOrder()))}

        {showCustomerForm && (
          <NewCustomerFlow
            showCustomerForm={showCustomerForm}
            setShowCustomerForm={setShowCustomerForm}
            fetchCustomers={fetchCustomers}
            fetchCars={fetchCars}
          />
        )}
      </div>

      {orderToDelete && (
        <DeleteOrderDialog
          key={orderToDelete.id}
          target={orderToDelete}
          onCancel={() => setOrderToDelete(null)}
          onDeleted={(deletedId) => {
            setOrders((prev) => prev.filter((o) => o.id !== deletedId));
            setOrderToDelete(null);
          }}
        />
      )}
    </div>
  );
}

const style = {
  content: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
  },
  sectionTitle: {
    ...text.sectionTitle,
    marginTop: "8px",
  },
};
