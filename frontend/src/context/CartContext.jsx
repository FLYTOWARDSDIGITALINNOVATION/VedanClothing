import API_BASE_URL from '../api';
// src/context/CartContext.jsx
import { createContext, useContext, useState, useEffect, useRef } from "react";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);

  // Dynamically read userEmail so it updates when user logs in/out
  const getUserEmail = () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      return user?.email || null;
    } catch {
      return null;
    }
  };

  const [userEmail, setUserEmail] = useState(() => getUserEmail());

  // Listen for storage changes (login / logout from any tab or component)
  useEffect(() => {
    const handleStorageChange = () => {
      setUserEmail(getUserEmail());
    };
    window.addEventListener("storage", handleStorageChange);
    // Also poll briefly after mount to catch same-tab login
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Re-fetch cart whenever userEmail changes
  useEffect(() => {
    if (userEmail) {
      fetch(`${API_BASE_URL}/cart/${userEmail}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setCart(data);
          }
        })
        .catch(err => console.error("Failed to fetch cart:", err));
    } else {
      setCart([]); // Clear cart when logged out
    }
  }, [userEmail]);

  // Call this after login so the cart updates immediately without a page reload
  const refreshCart = () => {
    const email = getUserEmail();
    setUserEmail(email);
  };

  const addToCart = async (product) => {
    const email = getUserEmail();
    const pid = product._id || product.id;
    const size = product.size || "";
    const color = product.color || "";
    const variantKey = product.variantKey !== undefined
      ? product.variantKey
      : (size || color ? JSON.stringify([size, color]) : "");
    const quantity = Number(product.qty) || 1;
    const newCartItem = {
      ...product,
      productId: pid,
      price: Number(product.price),
      unitPrice: Number(product.price),
      taxPercentage: Number(product.taxPercentage) || 0,
      size,
      color,
      variantKey,
      qty: quantity
    };

    if (email) {
      try {
        const response = await fetch(`${API_BASE_URL}/cart`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail: email,
            productId: pid,
            name: product.name,
            price: product.price,
            img: product.image || product.img,
            taxPercentage: product.taxPercentage || 0,
            qty: quantity,
            size,
            color,
            variantKey,
          })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to add item to cart");
      } catch (err) {
        console.error("Failed to sync add to cart:", err);
        throw err;
      }
    }

    setCart(prev => {
      const exists = prev.find(p =>
        String(p.productId || p._id || p.id) === String(pid) &&
        (p.variantKey || "") === variantKey
      );
      if (exists) {
        return prev.map(p =>
          String(p.productId || p._id || p.id) === String(pid) &&
          (p.variantKey || "") === variantKey
            ? { ...p, ...newCartItem, qty: Number(p.qty) + quantity }
            : p
        );
      }
      return [...prev, newCartItem];
    });
    return true;
  };

  const removeFromCart = async (item) => {
    const email = getUserEmail();
    const productId = typeof item === "object" ? item.productId : item;
    const variantKey = typeof item === "object" ? (item.variantKey || "") : "";
    setCart(prev => prev.filter(p =>
      !(String(p.productId || p._id || p.id) === String(productId) &&
        (p.variantKey || "") === variantKey)
    ));

    if (email) {
      try {
        await fetch(`${API_BASE_URL}/cart/${email}/${productId}?variantKey=${encodeURIComponent(variantKey)}`, {
          method: "DELETE"
        });
      } catch (err) {
        console.error("Failed to sync remove from cart:", err);
      }
    }
  };

  const updateQty = async (item, newQty) => {
    const email = getUserEmail();
    const productId = typeof item === "object" ? item.productId : item;
    const variantKey = typeof item === "object" ? (item.variantKey || "") : "";
    if (newQty < 1) {
      removeFromCart(item);
      return;
    }

    if (email) {
      try {
        const response = await fetch(`${API_BASE_URL}/cart/update-qty`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail: email,
            productId,
            qty: newQty,
            variantKey,
          })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to update quantity");
      } catch (err) {
        console.error("Failed to sync update qty:", err);
        alert(err.message || "Unable to update quantity");
        return;
      }
    }

    setCart(prev =>
      prev.map(p =>
        String(p.productId) === String(productId) && (p.variantKey || "") === variantKey
          ? { ...p, qty: Number(newQty) }
          : p
      )
    );
  };

  const clearCart = async () => {
    const email = getUserEmail();
    setCart([]);
    if (email) {
      try {
        await fetch(`${API_BASE_URL}/cart/${email}`, {
          method: "DELETE"
        });
      } catch (err) {
        console.error("Failed to clear cart:", err);
      }
    }
  };

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, refreshCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
