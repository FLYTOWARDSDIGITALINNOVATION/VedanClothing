import API_BASE_URL from "../api";
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import "./CategoryProducts.css";

const CategoryProducts = () => {
  const { category } = useParams();
  const decodedCategory = decodeURIComponent(category || "");
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [maxCatalogPrice, setMaxCatalogPrice] = useState(2000);
  const [minPrice, setMinPrice] = useState(0);
  const [priceLimit, setPriceLimit] = useState(2000);
  const [sortBy, setSortBy] = useState("featured");

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [decodedCategory]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE_URL}/products/category/${encodeURIComponent(decodedCategory)}`)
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
        setMinPrice(0);
        setPriceLimit(computedMax);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setProducts([]);
        setLoading(false);
      });
  }, [decodedCategory]);

  const filteredProducts = useMemo(() => {
    const effectiveMin = Math.max(0, Number(minPrice) || 0);
    const filtered = products.filter((product) => {
      const price = Number(product.price) || 0;
      return price >= effectiveMin && price <= priceLimit;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    if (sortBy === "newest") {
      return [...filtered].reverse();
    }
    return filtered;
  }, [products, minPrice, priceLimit, sortBy]);

  return (
    <div className="category-page-wrapper">
      <Header />
      <div className="category-page container">
        <div className="category-page-topbar">
          <button className="back-btn" onClick={() => navigate(-1)}>
            ← Back
          </button>

          <h2 className="category-title">
            {decodedCategory.toUpperCase()} PRODUCTS
          </h2>
        </div>

        {!loading && products.length > 0 && (
          <div className="category-filter-bar">
            <div className="category-price-filter">
              <span className="category-filter-label">
                Price: ₹{minPrice} - ₹{priceLimit}
              </span>
              <input
                type="range"
                min="0"
                max={maxCatalogPrice}
                step="10"
                value={priceLimit}
                onChange={(e) => {
                  const nextMax = Number(e.target.value);
                  setPriceLimit(nextMax);
                  if (minPrice > nextMax) setMinPrice(nextMax);
                }}
                className="category-price-slider"
              />
              <div className="category-price-inputs">
                <input
                  type="number"
                  min="0"
                  max={priceLimit}
                  aria-label="Minimum price"
                  value={minPrice}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setMinPrice(Math.min(val, priceLimit));
                  }}
                />
                <span>to</span>
                <input
                  type="number"
                  min={minPrice}
                  max={maxCatalogPrice}
                  aria-label="Maximum price"
                  value={priceLimit}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      setPriceLimit(maxCatalogPrice);
                      return;
                    }
                    const val = Math.min(maxCatalogPrice, Math.max(0, Number(raw) || 0));
                    setPriceLimit(val);
                    if (val < minPrice) setMinPrice(val);
                  }}
                />
              </div>
            </div>

            <div className="category-sort-wrap">
              <span className="category-result-count">
                {filteredProducts.length} of {products.length} products
              </span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        )}

        <div className="product-grid">
          {loading ? (
            <p>Loading products...</p>
          ) : filteredProducts.length === 0 ? (
            <p>No products found</p>
          ) : (
            filteredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default CategoryProducts;
