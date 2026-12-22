import API_BASE_URL from '../api';
import React from "react";
import { FaHeart, FaEye, FaShoppingCart, FaStar } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import "./ProductCard.css";

const pickDefaultVariant = (product) => {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return null;

  const baseColorKey = (product.baseColor || "").trim().toLowerCase();
  return (
    (baseColorKey &&
      variants.find(
        (variant) =>
          Number(variant.stock) > 0 &&
          (variant.color || "").trim().toLowerCase() === baseColorKey
      )) ||
    variants.find((variant) => Number(variant.stock) > 0) ||
    null
  );
};

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const productId = product._id || product.id || product.productId;
  const isWishlisted = wishlist.some(
    (p) => (p._id || p.id || p.productId) === productId
  );
  const rating = Number(product.averageRating) || 0;
  const ratingCount = Number(product.ratingCount) || 0;

  const toggleWishlist = (e) => {
    e.stopPropagation();
    if (isWishlisted) {
      removeFromWishlist(productId);
      showToast({
        type: "info",
        title: "Removed from Wishlist",
        message: product.name,
        image: product.image,
      });
    } else {
      addToWishlist(product);
      showToast({
        type: "wishlist",
        title: "Added to Wishlist",
        message: product.name,
        image: product.image,
        actionLabel: location.pathname !== "/wishlist" ? "View Wishlist" : undefined,
        actionPath: "/wishlist",
      });
    }
  };

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    const variants = Array.isArray(product.variants) ? product.variants : [];
    let cartPayload = product;
    let variantLabel = "";

    if (variants.length > 0) {
      const defaultVariant = pickDefaultVariant(product);
      if (!defaultVariant) {
        showToast({
          type: "error",
          title: "Out of Stock",
          message: `${product.name} is currently unavailable`,
          image: product.image,
        });
        return;
      }

      const size = defaultVariant.size || "";
      const color = defaultVariant.color || "";
      const baseColorKey = (product.baseColor || "").trim().toLowerCase();
      const variantImage =
        color && color.trim().toLowerCase() !== baseColorKey
          ? defaultVariant.image || product.image
          : product.image;

      cartPayload = {
        ...product,
        image: variantImage,
        size,
        color,
        variantKey: size || color ? JSON.stringify([size, color]) : "",
        qty: 1,
      };
      variantLabel = [size, color].filter(Boolean).join(" · ");
    }

    try {
      await addToCart(cartPayload);
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to Add to Cart",
        message: error.message || "Unable to add this product to your cart",
        image: product.image,
      });
      return;
    }

    // Automatically remove from wishlist if item is moved to cart
    if (isWishlisted) {
      removeFromWishlist(productId);
    }

    showToast({
      type: "cart",
      title: isWishlisted && location.pathname === "/wishlist" ? "Moved to Cart" : "Added to Cart",
      message: variantLabel ? `${product.name} (${variantLabel})` : product.name,
      image: cartPayload.image,
      actionLabel: location.pathname !== "/cart" ? "View Cart" : undefined,
      actionPath: "/cart",
    });

    if (location.pathname === "/wishlist") {
      setTimeout(() => {
        navigate("/cart");
      }, 1200);
    }
  };

  return (
    <div className="card">
      <div className="image-box">
        <button
          type="button"
          className={`wishlist-btn ${isWishlisted ? "liked" : ""}`}
          onClick={toggleWishlist}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <FaHeart />
        </button>

        <img src={`${API_BASE_URL}${product.image}`} alt={product.name} />

        <div className="overlay-actions">
          <button
            type="button"
            className="quick-view-btn"
            onClick={() => navigate(`/product/${productId}`)}
          >
            <FaEye /> Quick View
          </button>
        </div>
      </div>

      <div className="card-info">
        <h4>{product.name}</h4>
        <div
          className="product-card-rating"
          aria-label={`${rating.toFixed(1)} out of 5 stars, ${ratingCount} ratings`}
        >
          <div className="product-card-stars" aria-hidden="true">
            {[...Array(5)].map((_, i) => (
              <FaStar
                key={i}
                className={i < Math.round(rating) ? "filled" : ""}
              />
            ))}
          </div>
          <span className="product-card-rating-score">
            {ratingCount ? rating.toFixed(1) : "New"}
          </span>
          <span className="product-card-rating-count">
            {ratingCount ? `(${ratingCount})` : "No ratings"}
          </span>
        </div>
        <p>₹{product.price}</p>
        <button type="button" className="add-cart-full" onClick={handleAddToCart}>
          <FaShoppingCart /> {isWishlisted && location.pathname === "/wishlist" ? "Move to Cart" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
};

export default ProductCard;


