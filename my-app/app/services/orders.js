import { supabase } from "../supabaseClient";

// Deletes an order. Its order_items and labor_items go with it through the
// ON DELETE CASCADE foreign keys in the database.
//
// Supabase does not return an error when RLS or a wrong id stops a delete; it
// just deletes 0 rows. Asking for the deleted row back lets us tell those
// cases apart from a real success.
export async function deleteOrder(orderId) {
  const { data, error } = await supabase
    .from("orders")
    .delete()
    .eq("id", orderId)
    .select("id");

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("užsakymas nerastas arba neturite teisės jo ištrinti.");
  }
}
