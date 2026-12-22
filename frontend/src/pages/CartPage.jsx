import API_BASE_URL from '../api';
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getCartSubtotal, getCartTax, getItemUnitPrice } from "../utils/cartPricing";
import { Trash2, ChevronLeft, MessageCircle } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "./CartPage.css";

const CartPage = () => {
  const { cart, removeFromCart, updateQty } = useCart();
  const navigate = useNavigate();
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const subtotal = getCartSubtotal(cart);
  const tax = getCartTax(cart);
  const total = subtotal + tax;

  useEffect(() => {
    fetch(`${API_BASE_URL}/settings`)
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load store settings");
        return response.json();
      })
      .then((settings) => setWhatsappNumber(settings.whatsappNumber || ''))
      .catch((error) => console.error("Failed to load WhatsApp ordering settings:", error));
  }, []);

  const handleWhatsAppOrder = () => {
    const items = cart.map((item, index) => {
      const quantity = Number(item.qty);
      const image = item.img || item.image || "";
      const imageUrl = image
        ? (/^https?:\/\//i.test(image)
          ? image
          : `${API_BASE_URL}${image.startsWith("/") ? "" : "/"}${image}`)
        : "";
      const variant = [
        item.size && `Size: ${item.size}`,
        item.color && `Color: ${item.color}`,
      ].filter(Boolean);

      return [
        `${index + 1}. ${item.name}`,
        ...variant.map((detail) => `   ${detail}`),
        `   Quantity: ${quantity}`,
        `   Price: ₹${(getItemUnitPrice(item) * quantity).toFixed(2)}`,
        ...(imageUrl ? [`   Image: ${imageUrl}`] : []),
      ];
    }).flat();

    const message = [
      "Hello, I'd like to place this order:",
      "",
      ...items,
      "",
      `Subtotal: ₹${subtotal.toFixed(2)}`,
      `Tax: ₹${tax.toFixed(2)}`,
      `Total: ₹${total.toFixed(2)}`,
    ].join("\n");
    const number = whatsappNumber.replace(/\D/g, "");
    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="cart-page-wrapper">
      <Header />

      <div className={`container cart-container ${cart.length === 0 ? "is-empty" : ""}`}>
        {cart.length > 0 && (
          <>
            <div className="continue-link" onClick={() => navigate("/home")}>
              <ChevronLeft size={16} /> Continue Shopping
            </div>
            <h1 className="cart-title">
              Shopping Cart ({cart.length} items)
            </h1>
          </>
        )}

        {cart.length === 0 ? (
          <div className="empty-cart-card">
            <div className="cart-icon-wrapper">🛒</div>
            <h2 className="empty-title">Your bag is light as a feather!</h2>
            <p className="empty-subtitle">
              Fill it with things that make you smile.
            </p>
            <button
              className="classic-shop-btn"
              onClick={() => navigate("/home")}
            >
              Fill Your Bag
            </button>
          </div>
        ) : (
          <div className="cart-grid">
            {/* LEFT COLUMN */}
            <div className="cart-items-column">
              {cart.map((item) => {
                // ✅ IMAGE FIX (NO other file touched)
                // ✅ IMAGE FIX: Handle relative paths from backend
                let imageSrc = item.img || item.image || "https://via.placeholder.com/120";
                if (imageSrc.startsWith("/")) {
                  imageSrc = `${API_BASE_URL}${imageSrc}`;
                }

                return (
                  <div key={`${item.productId}-${item.variantKey || ""}`} className="cart-product-card">
                    <img
                      src={imageSrc}
                      alt={item.name}
                      className="product-img"
                    />

                    <div className="product-details">
                      <div className="product-header">
                        <h3>{item.name}</h3>
                        <button
                          className="delete-btn"
                          onClick={() => removeFromCart(item)}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="product-footer">
                        {(item.size || item.color) && (
                          <p className="cart-variant">
                            {[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`]
                              .filter(Boolean).join(" · ")}
                          </p>
                        )}
                        <div className="qty-controls">
                          <button onClick={() => updateQty(item, item.qty - 1)}>
                            -
                          </button>
                          <span>{item.qty}</span>
                          <button onClick={() => updateQty(item, item.qty + 1)}>
                            +
                          </button>
                        </div>

                        <span className="current-price">
                          ₹{(getItemUnitPrice(item) * Number(item.qty)).toFixed(2)}
                        </span>


                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* RIGHT COLUMN */}
            <div className="summary-column">
              <div className="summary-card">
                <h3>Order Summary</h3>

                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>

                <div className="summary-row">
                  <span>Tax</span>
                  <span>₹{tax.toFixed(2)}</span>
                </div>

                <hr />

                <div className="summary-row total">
                  <span>Total</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>

                <button
                  className="checkout-full-btn"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout
                </button>
                {whatsappNumber ? (
                  <>
                    <button
                      className="whatsapp-order-btn"
                      onClick={handleWhatsAppOrder}
                      type="button"
                    >
                      <MessageCircle size={19} />
                      Order via WhatsApp
                    </button>
                    <p className="whatsapp-order-note">
                      Review the message in WhatsApp and tap Send to place your order.
                    </p>
                  </>
                ) : (
                  <p className="whatsapp-order-unavailable">
                    WhatsApp ordering is not set up yet. Add the store number in Admin Settings.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default CartPage;



