import API_BASE_URL from '../api';
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { FaStar, FaShoppingCart, FaArrowLeft } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import "./ProductDetailPage.css";

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch product from API
  useEffect(() => {
    fetch(`${API_BASE_URL}/products/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Product not found");
        return res.json();
      })
      .then((data) => {
        setProduct(data);
        const availableVariants = Array.isArray(data.variants) ? data.variants : [];
        const baseColorKey = (data.baseColor || "").trim().toLowerCase();
        const initialVariant =
          (baseColorKey && availableVariants.find((variant) =>
            variant.stock > 0 && (variant.color || "").trim().toLowerCase() === baseColorKey
          )) ||
          availableVariants.find((variant) => variant.stock > 0) ||
          availableVariants[0];
        const initialSize = initialVariant?.size || "";
        const initialSizeVariants = availableVariants.filter((variant) =>
          !initialSize || variant.size === initialSize
        );
        const initialColors = [
          ...new Set(initialSizeVariants.map((variant) => variant.color).filter(Boolean)),
        ];
        const initialColor =
          (baseColorKey && initialColors.find((color) => color.trim().toLowerCase() === baseColorKey)) ||
          initialColors[0] ||
          "";
        setSelectedSize(initialSize);
        setSelectedColor(initialColor);
        setColorSelectedByCustomer(false);
        setQuantity(1);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch product:", err);
        setLoading(false);
      });
  }, [id]);

  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [colorSelectedByCustomer, setColorSelectedByCustomer] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Review State
  const [reviews, setReviews] = useState([]);
  const [userRating, setUserRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [uploadImages, setUploadImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // User info for reviews
  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    fetchReviews();
  }, [id]);

  const fetchReviews = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/reviews/${id}`);
      const data = await res.json();
      if (Array.isArray(data)) setReviews(data);
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
    }
  };

  const handleImageChange = (e) => {
    setUploadImages(Array.from(e.target.files));
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      alert("Please login to leave a review");
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("productId", id);
    formData.append("userEmail", user.email);
    formData.append("userName", user.name);
    formData.append("rating", userRating);
    formData.append("comment", newComment);
    uploadImages.forEach((image) => {
      formData.append("images", image);
    });

    try {
      const res = await fetch(`${API_BASE_URL}/reviews`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setNewComment("");
        setUserRating(5);
        setUploadImages([]);
        fetchReviews();
        fetch(`${API_BASE_URL}/products/${id}`)
          .then(res => res.json())
          .then(data => setProduct(data));
      }
    } catch (err) {
      console.error("Failed to submit review:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const sizes = [...new Set(variants.map((variant) => variant.size).filter(Boolean))];
  const sizeVariants = variants.filter((variant) =>
    !selectedSize || variant.size === selectedSize
  );
  const colors = [...new Set(sizeVariants.map((variant) => variant.color).filter(Boolean))];
  const baseColorKey = (product?.baseColor || "").trim().toLowerCase();
  const colorImageOptions = colors.reduce((options, color) => {
    const colorKey = color.trim().toLowerCase();
    const image = colorKey === baseColorKey
      ? product?.image
      : variants.find((variant) =>
        (variant.color || "").trim().toLowerCase() === colorKey && variant.image
      )?.image;
    if (image) options.push({ color, image });
    return options;
  }, []);
  const selectedVariant = variants.find((variant) =>
    (variant.size || "") === selectedSize && (variant.color || "") === selectedColor
  );
  const selectedColorVariant = variants.find((variant) =>
    selectedColor &&
    (variant.color || "").toLowerCase() !== (product?.baseColor || "").trim().toLowerCase() &&
    (variant.color || "").toLowerCase() === selectedColor.toLowerCase() &&
    variant.image
  );
  const selectedVariantImage = colorSelectedByCustomer
    && selectedColor.toLowerCase() !== (product?.baseColor || "").trim().toLowerCase()
    ? selectedVariant?.image || selectedColorVariant?.image
    : "";
  const selectedImage = selectedVariantImage || product?.image || "";
  const selectedImageSrc = selectedImage.startsWith("/")
    ? `${API_BASE_URL}${selectedImage}`
    : selectedImage || "https://via.placeholder.com/600";
  const selectColorImage = (color) => {
    setSelectedColor(color);
    setColorSelectedByCustomer(true);
    setQuantity(1);
  };
  const selectedStock = selectedVariant ? Number(selectedVariant.stock) : Infinity;
  const optionsRequired = sizes.length > 0 || variants.some((variant) => variant.color);
  const chooseSize = (size) => {
    setSelectedSize(size);
    const availableColors = variants
      .filter((variant) => variant.size === size)
      .map((variant) => variant.color)
      .filter(Boolean);
    if (selectedColor && !availableColors.includes(selectedColor)) {
      setSelectedColor("");
      setColorSelectedByCustomer(false);
    }
    setQuantity(1);
  };
  const chooseColor = (color) => {
    if (selectedColor === color) {
      setSelectedColor("");
      setColorSelectedByCustomer(false);
    } else {
      setSelectedColor(color);
      setColorSelectedByCustomer(true);
    }
    setQuantity(1);
  };

  const handleAddToCart = async () => {
    if (product) {
      const image = selectedVariantImage || product.image;
      const variantLabel = [selectedSize, selectedColor].filter(Boolean).join(" · ");
      try {
        await addToCart({
          ...product,
          image,
          qty: quantity,
          size: selectedSize,
          color: selectedColor,
          variantKey: selectedSize || selectedColor
            ? JSON.stringify([selectedSize, selectedColor])
            : "",
        });
        showToast({
          type: "cart",
          title: "Added to Cart",
          message: variantLabel ? `${product.name} (${variantLabel})` : product.name,
          image,
          actionLabel: "View Cart",
          actionPath: "/cart",
        });
      } catch (error) {
        showToast({
          type: "error",
          title: "Unable to Add to Cart",
          message: error.message || "Unable to add this variant to your cart",
          image,
        });
      }
    }
  };

  const handleBuyNow = () => {
    if (product) {
      navigate("/checkout", {
        state: {
          checkoutItems: [{
            ...product,
            image: selectedVariantImage || product.image,
            qty: quantity,
            size: selectedSize,
            color: selectedColor,
            variantKey: selectedSize || selectedColor
              ? JSON.stringify([selectedSize, selectedColor])
              : "",
          }],
        },
      });
    }
  };

  if (loading) return <div className="container" style={{ marginTop: '100px' }}>Loading...</div>;
  if (!product) return <div className="container" style={{ marginTop: '100px' }}>Product not found</div>;

  return (
    <div className="product-detail-page">
      <Header />

      <div className="container detail-container">
        {/* Updated Modern Back Button */}
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft size={14} /> Back to Shop
        </button>

        <div className="detail-grid">
          <div className="product-image-section">
            <img
              src={selectedImageSrc}
              alt={product.name}
              className="main-detail-img"
            />
            {colorImageOptions.length > 0 && (
              <div className="detail-color-thumbnails" aria-label="Available color images">
                {colorImageOptions.map((option) => (
                  <button
                    key={option.color.toLowerCase()}
                    type="button"
                    className={`detail-color-thumbnail ${
                      selectedColor === option.color && colorSelectedByCustomer ? "selected" : ""
                    }`}
                    onClick={() => selectColorImage(option.color)}
                    aria-label={`View ${option.color} color`}
                    aria-pressed={selectedColor === option.color && colorSelectedByCustomer}
                    title={option.color}
                  >
                    <img
                      src={option.image.startsWith("/")
                        ? `${API_BASE_URL}${option.image}`
                        : option.image}
                      alt=""
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info-section">
            <span className="detail-tag">{product.tag || "New"}</span>
            <h1 className="detail-title">{product.name}</h1>

            <div className="detail-rating">
              <div className="stars">
                {[...Array(5)].map((_, i) => (
                  <FaStar
                    key={i}
                    className={i < Math.round(product.averageRating || 0) ? "star-filled" : "star-empty"}
                  />
                ))}
              </div>
              <span className="reviews">
                ({product.ratingCount || 0} ratings)
              </span>
            </div>

            <div className="detail-price">
              <span className="price">₹{product.price}</span>
            </div>

            <p className="detail-description">
              {product.description || `Elevate your style with this premium quality ${product.name.toLowerCase()}.`}
            </p>

            {product.materialComposition && (
              <p className="detail-material">
                <strong>Material Composition:</strong> {product.materialComposition}
              </p>
            )}

            {sizes.length > 0 && (
              <div className="selection-group">
                <h4>Select Size</h4>
                <div className="size-options">
                  {sizes.map((size) => {
                    const inStock = variants.some((variant) =>
                      variant.size === size && variant.stock > 0
                    );
                    return (
                      <button
                        key={size}
                        className={`size-btn ${selectedSize === size ? "active" : ""} ${inStock ? "" : "out-of-stock"}`}
                        aria-label={inStock ? size : `${size}, out of stock`}
                        title={inStock ? size : "Out of stock"}
                        onClick={() => chooseSize(size)}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {colors.length > 0 && (
              <div className="selection-group">
                <h4>Select Color</h4>
                <div className="size-options">
                  {colors.map((color) => {
                    const inStock = sizeVariants.some((variant) =>
                      variant.color === color && variant.stock > 0
                    );
                    return (
                      <button
                        key={color}
                        className={`size-btn color-btn ${selectedColor === color ? "active" : ""} ${inStock ? "" : "out-of-stock"}`}
                        aria-label={inStock ? color : `${color}, out of stock`}
                        title={inStock ? color : "Out of stock"}
                        onClick={() => chooseColor(color)}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedVariant && (
              <p className={`stock-status ${selectedStock < 1 ? "out-of-stock" : ""}`}>
                {selectedStock > 0 ? `${selectedStock} in stock` : "Out of stock"}
              </p>
            )}

            <div className="selection-group">
              <h4>Quantity</h4>
              <div className="quantity-control">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                <span>{quantity}</span>
                <button
                  disabled={quantity >= selectedStock}
                  onClick={() => setQuantity(Math.min(selectedStock, quantity + 1))}
                >
                  +
                </button>
              </div>
            </div>

            <div className="action-buttons">
              <button
                className="add-to-cart-outline"
                onClick={handleAddToCart}
                disabled={(optionsRequired && !selectedVariant) || selectedStock < 1}
              >
                <FaShoppingCart /> Add to Cart
              </button>
              <button
                className="buy-now-btn"
                onClick={handleBuyNow}
                disabled={(optionsRequired && !selectedVariant) || selectedStock < 1}
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>

        <div className="review-section">
          <h2>Customer Reviews</h2>
          <div className="reviews-layout">
            <div className="review-form-card">
              <h3>Write a Review</h3>
              <form onSubmit={handleSubmitReview}>
                <div className="rating-input">
                  <label>Rating:</label>
                  <div className="star-selector">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <FaStar
                        key={star}
                        className={star <= userRating ? "star-filled" : "star-empty"}
                        onClick={() => setUserRating(star)}
                      />
                    ))}
                  </div>
                </div>

                <div className="comment-input">
                  <label>Comment:</label>
                  <textarea
                    placeholder="Share your experience..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    required
                  ></textarea>
                </div>

                <div className="image-input">
                  <label>Upload Images:</label>
                  <input type="file" multiple accept="image/*" onChange={handleImageChange} />
                  <div className="image-previews">
                    {uploadImages.map((img, i) => (
                      <img
                        key={i}
                        src={URL.createObjectURL(img)}
                        alt="preview"
                        className="preview-thumb"
                      />
                    ))}
                  </div>
                </div>

                <button type="submit" className="submit-review-btn" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Post Review"}
                </button>
              </form>
            </div>

            <div className="reviews-list">
              {reviews.length === 0 ? (
                <p className="no-reviews">No reviews yet. Be the first to rate this product!</p>
              ) : (
                reviews.map((rev, index) => (
                  <div key={index} className="review-item">
                    <div className="review-header">
                      <div className="user-info">
                        <strong>{rev.userName}</strong>
                        <span className="review-date">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="review-rating">
                        {[...Array(5)].map((_, i) => (
                          <FaStar key={i} className={i < rev.rating ? "star-filled" : "star-empty"} />
                        ))}
                      </div>
                    </div>
                    <p className="review-comment">{rev.comment}</p>
                    {rev.images && rev.images.length > 0 && (
                      <div className="review-images">
                        {rev.images.map((img, i) => (
                          <img
                            key={i}
                            src={`${API_BASE_URL}${img}`}
                            alt="review"
                            onClick={() => window.open(`${API_BASE_URL}${img}`, "_blank")}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProductDetailPage;


