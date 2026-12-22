import API_BASE_URL from "../api";
import Header from "../components/Header";
import Hero from "../components/Hero";
import CategoryShowcase from "../components/CategoryShowcase";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import { getCategoryMeta } from "../utils/categoryMeta";
import { FaStar } from "react-icons/fa";
import "./HomePage.css";
import React, { useState, useEffect, useMemo } from "react";

const HomePage = () => {
  const [maxCatalogPrice, setMaxCatalogPrice] = useState(2000);
  const [minPrice, setMinPrice] = useState(0);
  const [priceRange, setPriceRange] = useState(2000);
  const [minRating, setMinRating] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const handleCategoryChange = (category) => {
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category);
      }
      return [...prev, category];
    });
  };

  const handleSizeChange = (size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((item) => item !== size) : [...prev, size]
    );
  };

  const handleColorChange = (color) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((item) => item !== color) : [...prev, color]
    );
  };

  const handleClearFilters = () => {
    setSelectedCategories([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setMinPrice(0);
    setPriceRange(maxCatalogPrice);
    setMinRating(0);
    setSearchTerm("");
  };

  useEffect(() => {
    // Fetch Products
    fetch(`${API_BASE_URL}/products`)
      .then((res) => res.json())
      .then((data) => {
        const safeProducts = Array.isArray(data) ? data : [];
        setProducts(safeProducts);
        const highestPrice = safeProducts.reduce(
          (max, item) => Math.max(max, Number(item.price) || 0),
          0
        );
        const computedMax = Math.max(2000, Math.ceil(highestPrice / 500) * 500);
        setMaxCatalogPrice(computedMax);
        setPriceRange(computedMax);
      })
      .catch((err) => console.error("Failed to fetch products:", err));

    // Fetch Categories
    fetch(`${API_BASE_URL}/categories`)
      .then((res) => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data);
        } else {
          console.error("Categories data is not an array:", data);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch categories:", err);
      });
  }, []);

  const availableSizes = useMemo(() => {
    const sizes = new Map();
    products.forEach((product) => {
      const productSize = String(product.size || "").trim();
      if (productSize) sizes.set(productSize.toLowerCase(), productSize);
      (Array.isArray(product.variants) ? product.variants : []).forEach((variant) => {
        const size = String(variant.size || "").trim();
        if (size) sizes.set(size.toLowerCase(), size);
      });
    });
    return [...sizes.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [products]);

  const availableColors = useMemo(() => {
    const colors = new Map();
    products.forEach((product) => {
      [product.baseColor, product.color].forEach((value) => {
        const color = String(value || "").trim();
        if (color) colors.set(color.toLowerCase(), color);
      });
      (Array.isArray(product.variants) ? product.variants : []).forEach((variant) => {
        const color = String(variant.color || "").trim();
        if (color) colors.set(color.toLowerCase(), color);
      });
    });
    return [...colors.values()].sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const effectiveMin = Math.max(0, Number(minPrice) || 0);
    const effectiveMax = Number(priceRange);

    const filtered = products.filter((product) => {
      const productCategory = (product.category || "").trim().toLowerCase();
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.some(
          (cat) => cat.trim().toLowerCase() === productCategory
        );

      const matchesSearch =
        !query ||
        (product.name || "").toLowerCase().includes(query) ||
        productCategory.includes(query);

      const price = Number(product.price) || 0;
      const matchesPrice =
        price >= effectiveMin &&
        (Number.isNaN(effectiveMax) ? true : price <= effectiveMax);

      const rating = Number(product.averageRating) || 0;
      const matchesRating = rating >= minRating;

      const variants = Array.isArray(product.variants) ? product.variants : [];
      const productSize = String(product.size || "").trim().toLowerCase();
      const productColor = String(product.color || product.baseColor || "").trim().toLowerCase();
      const matchesSize =
        selectedSizes.length === 0 ||
        selectedSizes.some((size) => size.toLowerCase() === productSize) ||
        variants.some((variant) =>
          selectedSizes.some(
            (size) => size.toLowerCase() === String(variant.size || "").trim().toLowerCase()
          )
        );
      const matchesColor =
        selectedColors.length === 0 ||
        selectedColors.some((color) => color.toLowerCase() === productColor) ||
        variants.some((variant) =>
          selectedColors.some(
            (color) => color.toLowerCase() === String(variant.color || "").trim().toLowerCase()
          )
        );
      const matchesSizeColor =
        selectedSizes.length === 0 ||
        selectedColors.length === 0 ||
        (variants.length > 0
          ? variants.some((variant) =>
              selectedSizes.some(
                (size) => size.toLowerCase() === String(variant.size || "").trim().toLowerCase()
              ) &&
              selectedColors.some(
                (color) => color.toLowerCase() === String(variant.color || "").trim().toLowerCase()
              )
            )
          : selectedSizes.some((size) => size.toLowerCase() === productSize) &&
            selectedColors.some((color) => color.toLowerCase() === productColor));

      return (
        matchesCategory &&
        matchesSearch &&
        matchesPrice &&
        matchesRating &&
        matchesSize &&
        matchesColor &&
        matchesSizeColor
      );
    });

    return filtered;
  }, [
    products,
    selectedCategories,
    selectedSizes,
    selectedColors,
    searchTerm,
    minPrice,
    priceRange,
    minRating,
  ]);

  return (
    <div className="homepage">
      <Header onSearch={setSearchTerm} searchValue={searchTerm} />
      <Hero categories={categories} />
      <CategoryShowcase categories={categories} />

      <div className="home-container container">
        {/* Sidebar Filters */}
        <aside className="sidebar">
          <div className="filter-section">
            <h3 className="filter-title">Filters</h3>

            <div className="filter-group">
              <h4>Categories</h4>
              <div className="checkbox-list">
                {categories.length > 0 ? (
                  categories.map((cat) => {
                      const { Icon, tone } = getCategoryMeta(cat.name || "");
                    return (
                      <label key={cat._id} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(cat.name)}
                          onChange={() => handleCategoryChange(cat.name)}
                        />
                        <span className="checkmark"></span>
                        <span className={`cat-icon-wrapper ${tone} cat-filter-icon`} aria-hidden="true">
                          <Icon size={15} />
                        </span>
                        {cat.name}
                      </label>
                    );
                  })
                ) : (
                  <p className="no-cat-text">No categories found</p>
                )}
              </div>
            </div>

            <div className="filter-group">
              <h4>Size</h4>
              <div className="variant-filter-list">
                {availableSizes.length > 0 ? (
                  availableSizes.map((size) => (
                    <label className="variant-filter-option" key={size.toLowerCase()}>
                      <input
                        type="checkbox"
                        checked={selectedSizes.includes(size)}
                        onChange={() => handleSizeChange(size)}
                      />
                      <span>{size}</span>
                    </label>
                  ))
                ) : (
                  <p className="no-cat-text">No sizes available</p>
                )}
              </div>
            </div>

            <div className="filter-group">
              <h4>Colour</h4>
              <div className="variant-filter-list">
                {availableColors.length > 0 ? (
                  availableColors.map((color) => (
                    <label className="variant-filter-option" key={color.toLowerCase()}>
                      <input
                        type="checkbox"
                        checked={selectedColors.includes(color)}
                        onChange={() => handleColorChange(color)}
                      />
                      <span>{color}</span>
                    </label>
                  ))
                ) : (
                  <p className="no-cat-text">No colours available</p>
                )}
              </div>
            </div>

            <div className="filter-group">
              <h4>Price Range</h4>
              <div className="price-slider-container">
                <input
                  type="range"
                  min="0"
                  max={maxCatalogPrice}
                  step="10"
                  value={priceRange}
                  onChange={(e) => {
                    const nextMax = Number(e.target.value);
                    setPriceRange(nextMax);
                    if (minPrice > nextMax) setMinPrice(nextMax);
                  }}
                  className="price-slider"
                />
                <div className="price-values">
                  <span>₹{minPrice}</span>
                  <span>Up to ₹{priceRange}</span>
                </div>
                <div className="price-inputs-row">
                  <label className="price-input-box">
                    <span>Min</span>
                    <input
                      type="number"
                      min="0"
                      max={priceRange}
                      value={minPrice}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setMinPrice(Math.min(val, priceRange));
                      }}
                    />
                  </label>
                  <label className="price-input-box">
                    <span>Max</span>
                    <input
                      type="number"
                      min={minPrice}
                      max={maxCatalogPrice}
                      value={priceRange}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setPriceRange(maxCatalogPrice);
                          return;
                        }
                        const val = Math.min(maxCatalogPrice, Math.max(0, Number(raw) || 0));
                        setPriceRange(val);
                        if (val < minPrice) setMinPrice(val);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="filter-group">
              <h4>Minimum Rating</h4>
              <div className="rating-filters">
                {[4, 3, 2, 1].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`rating-option ${minRating === star ? "active" : ""}`}
                    onClick={() => setMinRating((prev) => (prev === star ? 0 : star))}
                  >
                    <span className="stars">
                      {[...Array(5)].map((_, i) => (
                        <FaStar
                          key={i}
                          className={i < star ? "star-filled" : "star-empty"}
                        />
                      ))}
                    </span>
                    <span className="rating-label">{star}+ Stars</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`filter-btn ${minRating === 0 ? "active" : ""}`}
                onClick={() => setMinRating(0)}
              >
                All Ratings
              </button>
            </div>

            <button type="button" className="clear-btn" onClick={handleClearFilters}>
              Clear All Filters
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <div className="content-header">
            <div>
              <h2>All Products</h2>
              <p className="result-count">{filteredProducts.length} products found</p>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="empty-products-state">
              <h3>No products match your filters</h3>
              <p>Try widening your price range or clearing selected filters.</p>
              <button type="button" className="clear-btn" onClick={handleClearFilters}>
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="products-grid">
              {filteredProducts.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default HomePage;
