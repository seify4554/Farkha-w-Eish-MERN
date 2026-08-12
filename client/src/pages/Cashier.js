import React, { useEffect, useState } from "react";
import { apiError, create, getAll } from "../api";
import { useLanguage } from "../context/LanguageContext";

export default function Cashier() {
  const { t, pick } = useLanguage();
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [menuQuantities, setMenuQuantities] = useState({});
  const [pay, setPay] = useState("Cash");
  const [error, setError] = useState("");

  useEffect(() => {
    getAll("/menu")
      .then((data) => setItems(data.filter((item) => item.active !== false)))
      .catch((err) => setError(apiError(err)));
  }, []);

  const selectedQuantity = (id) => Number(menuQuantities[id] || 1);

  const setSelectedQuantity = (id, value) => {
    const next = Math.min(99, Math.max(1, Number(value) || 1));
    setMenuQuantities((current) => ({ ...current, [id]: next }));
  };

  const addSelected = (item) => {
    const quantity = selectedQuantity(item._id);
    setCart((current) => {
      const found = current.find((line) => line.menuItem === item._id);
      if (found) {
        return current.map((line) => line.menuItem === item._id
          ? { ...line, quantity: Math.min(99, line.quantity + quantity) }
          : line);
      }
      return [...current, {
        menuItem: item._id,
        name: item.name,
        nameAr: item.nameAr || "",
        quantity,
        price: item.price,
      }];
    });
    setSelectedQuantity(item._id, 1);
  };

  const setCartQuantity = (menuItem, value) => {
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) {
      setCart((current) => current.filter((line) => line.menuItem !== menuItem));
      return;
    }
    setCart((current) => current.map((line) => line.menuItem === menuItem
      ? { ...line, quantity: Math.min(99, Math.max(1, Math.floor(next))) }
      : line));
  };

  const total = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  const place = async () => {
    if (!cart.length) {
      setError("Add at least one item first.");
      return;
    }
    try {
      await create("/orders", {
        items: cart.map(({ menuItem, quantity }) => ({ menuItem, quantity })),
        paymentMethod: pay,
      });
      setCart([]);
      setError("");
      alert(t("Order sent to kitchen."));
    } catch (err) {
      setError(apiError(err));
    }
  };

  return <>
    <div className="pageHeader">
      <div>
        <h1>{t("Cashier")}</h1>
        <p className="muted">{t("Choose a quantity, then add the item once. You can still adjust quantities in the current order.")}</p>
      </div>
    </div>

    {error && <div className="errorBox">{t(error)}</div>}

    <div className="cash">
      <section>
        <h2>{t("Menu Items")}</h2>
        <div className="menuGrid">
          {items.map((item) => {
            const quantity = selectedQuantity(item._id);
            return <div key={item._id} className="menuItem menuItemCard">
              <b>{pick(item.name, item.nameAr)}</b>
              <span className="secondaryName">{pick(item.nameAr, item.name)}</span>
              <strong>{item.price} EGP</strong>
              <div className="quantityPicker" aria-label={t("Quantity selector")}>
                <button type="button" onClick={() => setSelectedQuantity(item._id, quantity - 1)}>-</button>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={quantity}
                  onChange={(event) => setSelectedQuantity(item._id, event.target.value)}
                  aria-label={t("Quantity")}
                />
                <button type="button" onClick={() => setSelectedQuantity(item._id, quantity + 1)}>+</button>
              </div>
              <button type="button" className="primary wide addToOrderBtn" onClick={() => addSelected(item)}>
                {t("Add to Order")}
              </button>
            </div>;
          })}
        </div>
      </section>

      <section className="panel">
        <h2>{t("Current Order")}</h2>
        {!cart.length && <p className="muted">{t("No items added yet.")}</p>}
        {cart.map((item) => <div className="cartLine" key={item.menuItem}>
          <div>
            <b>{pick(item.name, item.nameAr)}</b>
            <small>{Number(item.price).toFixed(2)} EGP × {item.quantity}</small>
          </div>
          <div className="cartControls">
            <button type="button" onClick={() => setCartQuantity(item.menuItem, item.quantity - 1)}>-</button>
            <input
              type="number"
              min="1"
              max="99"
              value={item.quantity}
              onChange={(event) => setCartQuantity(item.menuItem, event.target.value)}
              aria-label={t("Quantity")}
            />
            <button type="button" onClick={() => setCartQuantity(item.menuItem, item.quantity + 1)}>+</button>
          </div>
          <strong>{(Number(item.price) * Number(item.quantity)).toFixed(2)} EGP</strong>
        </div>)}
        <hr />
        <h2>{t("Total")}: {total.toFixed(2)} EGP</h2>
        <label>
          {t("Payment")}
          <select value={pay} onChange={(event) => setPay(event.target.value)}>
            <option value="Cash">{t("Cash")}</option>
            <option value="Card">{t("Card")}</option>
          </select>
        </label>
        <button className="primary" type="button" onClick={place}>{t("Place Order")}</button>
      </section>
    </div>
  </>;
}
