import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, Sparkles, Star, X } from "lucide-react";
import API_BASE_URL from "../api";
import Header from "../components/Header";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import { getCategoryMeta } from "../utils/categoryMeta";
import "./ShopPage.css";

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCategories, setSelectedCategories] = useState(
    initialCategory ? [initialCategory] : []
  );
  const [maxPrice, setMaxPrice] = useState(5000);
  const [minPriceFilter, setMinPriceFilter] = useState(0);
  const [priceLimit, setPriceLimit] = useState(5000);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState("featured");
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);

  useEffect(() => {
    setSearchTerm(searchParams.get("search") || "");
    const catParam = searchParams.get("category") || "";
    if (catParam) {
      setSelectedCategories([catParam]);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      fetch(`${API_BASE_URL}/products`).then((res) => res.json()),
      fetch(`${API_BASE_URL}/categories`).then((res) => res.json()),
    ])
      .then(([productsData, categoriesData]) => {
        if (!active) return;
        const safeProducts = Array.isArray(productsData) ? productsData : [];
        const safeCategories = Array.isArray(categoriesData) ? categoriesData : [];

        setProducts(safeProducts);
        setCategories(safeCategories);

        const highestPrice = safeProducts.reduce(
          (max, item) => Math.max(max, Number(item.price) || 0),
          0
        );
        const computedMax = Math.max(2000, Math.ceil(highestPrice / 500) * 500);
        setMaxPrice(computedMax);
        setPriceLimit(computedMax);
      })
      .catch((err) => {
        console.error("Failed to load shop data:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCategoryToggle = (categoryName) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryName)
        ? prev.filter((item) => item !== categoryName)
        : [...prev, categoryName]
    );
  };

  const handleSizeToggle = (size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((item) => item !== size) : [...prev, size]
    );
  };

  const handleColorToggle = (color) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((item) => item !== color) : [...prev, color]
    );
  };

  const handleClearFilters = () => {
    setSelectedCategories([]);
    setMinPriceFilter(0);
    setPriceLimit(maxPrice);
    setMinRating(0);
    setSearchTerm("");
    setSortBy("featured");
    setSelectedSizes([]);
    setSelectedColors([]);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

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
      const baseColor = String(product.baseColor || "").trim();
      if (baseColor) colors.set(baseColor.toLowerCase(), baseColor);
      const productColor = String(product.color || "").trim();
      if (productColor) colors.set(productColor.toLowerCase(), productColor);
      (Array.isArray(product.variants) ? product.variants : []).forEach((variant) => {
        const color = String(variant.color || "").trim();
        if (color) colors.set(color.toLowerCase(), color);
      });
    });
    return [...colors.values()].sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const effectiveMin = Math.max(0, Number(minPriceFilter) || 0);

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.some(
          (cat) => cat.toLowerCase() === (product.category || "").toLowerCase()
        );
      const matchesSearch =
        !query ||
        (product.name || "").toLowerCase().includes(query) ||
        (product.category || "").toLowerCase().includes(query);
      const price = Number(product.price) || 0;
      const matchesPrice = price >= effectiveMin && price <= priceLimit;
      const matchesRating = (Number(product.averageRating) || 0) >= minRating;
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const productSize = String(product.size || "").trim();
      const matchesSize =
        selectedSizes.length === 0 ||
        selectedSizes.some(
          (size) => size.toLowerCase() === productSize.toLowerCase()
        ) ||
        variants.some((variant) =>
          selectedSizes.some(
            (size) => size.toLowerCase() === String(variant.size || "").trim().toLowerCase()
          )
        );
      const productColor = String(product.color || "").trim();
      const matchesColor =
        selectedColors.length === 0 ||
        selectedColors.some((selectedColor) => {
          const selected = selectedColor.toLowerCase();
          if (String(product.baseColor || "").trim().toLowerCase() === selected) return true;
          if (productColor.toLowerCase() === selected) return true;
          return variants.some(
            (variant) => String(variant.color || "").trim().toLowerCase() === selected
          );
        });
      const matchesSizeColor =
        selectedSizes.length === 0 ||
        selectedColors.length === 0 ||
        (variants.length === 0
          ? selectedSizes.some(
              (size) => size.toLowerCase() === productSize.toLowerCase()
            ) &&
            selectedColors.some(
              (color) =>
                color.toLowerCase() ===
                (productColor || String(product.baseColor || "").trim()).toLowerCase()
            )
          : variants.some((variant) =>
              selectedSizes.some(
                (size) => size.toLowerCase() === String(variant.size || "").trim().toLowerCase()
              ) &&
              selectedColors.some(
                (color) => color.toLowerCase() === String(variant.color || "").trim().toLowerCase()
              )
            ));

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

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    if (sortBy === "rating") {
      return [...filtered].sort(
        (a, b) => (Number(b.averageRating) || 0) - (Number(a.averageRating) || 0)
      );
    }
    if (sortBy === "newest") {
      return [...filtered].reverse();
    }

    return filtered;
  }, [
    products,
    selectedCategories,
    selectedSizes,
    selectedColors,
    searchTerm,
    minPriceFilter,
    priceLimit,
    minRating,
    sortBy,
  ]);

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    minPriceFilter > 0 ||
    priceLimit < maxPrice ||
    minRating > 0 ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    searchTerm.trim().length > 0;

  return (
    <div className="shop-page">
      <Header onSearch={setSearchTerm} searchValue={searchTerm} />

      <section className="shop-banner">
        <div className="container shop-banner-inner">
          <div className="shop-banner-copy">
            <div className="shop-breadcrumb">
              <Link to="/home">Home</Link>
              <span>/</span>
              <span>Shop</span>
            </div>
            <span className="shop-pill">
              <Sparkles size={14} /> Curated Collection
            </span>
            <h1>Shop All Products</h1>
            <p>
              Browse our latest arrivals, everyday essentials, and top-rated styles across every category.
            </p>
          </div>
          <div className="shop-banner-stats">
            <div className="shop-stat-box">
              <strong>{products.length}</strong>
              <span>Total Items</span>
            </div>
            <div className="shop-stat-box">
              <strong>{categories.length}</strong>
              <span>Categories</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container shop-layout">
        <aside className="shop-sidebar">
          <div className="shop-filter-card">
            <div className="shop-filter-header">
              <h3>
                <SlidersHorizontal size={17} /> Filters
              </h3>
              {hasActiveFilters && (
                <button type="button" className="shop-reset-link" onClick={handleClearFilters}>
                  <X size={14} /> Reset
                </button>
              )}
            </div>

            <div className="shop-filter-group">
              <h4>Categories</h4>
              <div className="shop-checkbox-list">
                {categories.length > 0 ? (
                  categories.map((cat) => {
                    const { Icon, tone } = getCategoryMeta(cat.name || "");
                    return (
                      <label key={cat._id} className="shop-checkbox-item">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(cat.name)}
                          onChange={() => handleCategoryToggle(cat.name)}
                        />
                        <span className={`cat-icon-wrapper ${tone}`} aria-hidden="true">
                          <Icon size={15} />
                        </span>
                        <span>{cat.name}</span>
                      </label>
                    );
                  })
                ) : (
                  <p className="shop-muted">No categories available</p>
                )}
              </div>
            </div>

            <div className="shop-filter-group">
              <h4>Size</h4>
              <div className="shop-option-list">
                {availableSizes.length > 0 ? (
                  availableSizes.map((size) => (
                    <label key={size.toLowerCase()} className="shop-option-item">
                      <input
                        type="checkbox"
                        checked={selectedSizes.includes(size)}
                        onChange={() => handleSizeToggle(size)}
                      />
                      <span>{size}</span>
                    </label>
                  ))
                ) : (
                  <p className="shop-muted">No sizes available</p>
                )}
              </div>
            </div>

            <div className="shop-filter-group">
              <h4>Colour</h4>
              <div className="shop-option-list shop-color-list">
                {availableColors.length > 0 ? (
                  availableColors.map((color) => (
                    <label key={color.toLowerCase()} className="shop-option-item">
                      <input
                        type="checkbox"
                        checked={selectedColors.includes(color)}
                        onChange={() => handleColorToggle(color)}
                      />
                      <span>{color}</span>
                    </label>
                  ))
                ) : (
                  <p className="shop-muted">No colours available</p>
                )}
              </div>
            </div>

            <div className="shop-filter-group">
              <h4>Price Range: ₹{minPriceFilter} - ₹{priceLimit}</h4>
              <input
                type="range"
                min="0"
                max={maxPrice}
                step="10"
                value={priceLimit}
                onChange={(e) => {
                  const nextMax = Number(e.target.value);
                  setPriceLimit(nextMax);
                  if (minPriceFilter > nextMax) setMinPriceFilter(nextMax);
                }}
                className="shop-price-slider"
              />
              <div className="shop-price-bounds">
                <span>₹{minPriceFilter}</span>
                <span>₹{priceLimit}</span>
              </div>
              <div className="shop-price-inputs">
                <label>
                  <span>Min</span>
                  <input
                    type="number"
                    min="0"
                    max={priceLimit}
                    value={minPriceFilter}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setMinPriceFilter(Math.min(val, priceLimit));
                    }}
                  />
                </label>
                <label>
                  <span>Max</span>
                  <input
                    type="number"
                    min={minPriceFilter}
                    max={maxPrice}
                    value={priceLimit}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setPriceLimit(maxPrice);
                        return;
                      }
                      const val = Math.min(maxPrice, Math.max(0, Number(raw) || 0));
                      setPriceLimit(val);
                      if (val < minPriceFilter) setMinPriceFilter(val);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="shop-filter-group">
              <h4>Minimum Rating</h4>
              <div className="shop-rating-list">
                {[4, 3, 2, 0].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    className={`shop-rating-btn ${minRating === stars ? "active" : ""}`}
                    onClick={() => setMinRating(stars)}
                  >
                    {stars === 0 ? (
                      <span>All Ratings</span>
                    ) : (
                      <>
                        <span className="shop-stars">
                          {[...Array(5)].map((_, idx) => (
                            <Star
                              key={idx}
                              size={13}
                              fill={idx < stars ? "#f59e0b" : "none"}
                              color={idx < stars ? "#f59e0b" : "#cbd5e1"}
                            />
                          ))}
                        </span>
                        <span>{stars}+ Stars</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <main className="shop-main">
          <div className="shop-toolbar">
            <div>
              <h2>Catalog</h2>
              <p className="shop-count">
                Showing {filteredProducts.length} of {products.length} products
              </p>
            </div>
            <div className="shop-sort">
              <label htmlFor="shop-sort-select">Sort by</label>
              <select
                id="shop-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="shop-empty-state">
              <p>Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="shop-empty-state">
              <h3>No products found</h3>
              <p>Try adjusting your search or filter selections.</p>
              <button type="button" className="shop-clear-btn" onClick={handleClearFilters}>
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="shop-products-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default ShopPage;
