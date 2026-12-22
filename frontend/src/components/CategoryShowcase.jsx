import React from "react";
import { Link } from "react-router-dom";
import { getCategoryDisplayImage } from "../utils/categoryImages";
import "./CategoryShowcase.css";

const CategoryShowcase = ({ categories = [] }) => {
  if (!Array.isArray(categories) || categories.length === 0) {
    return null;
  }

  return (
    <section className="category-showcase-section" aria-label="Shop by Category">
      <div className="container category-showcase-container">
        <div className="category-showcase-grid">
          {categories.map((cat) => {
            const name = cat.name || "Category";
            const imgSrc = getCategoryDisplayImage(cat);

            return (
              <Link
                key={cat._id || name}
                to={`/category/${encodeURIComponent(name)}`}
                className="category-showcase-card"
              >
                <div className="category-arch-box">
                  <img
                    src={imgSrc}
                    alt={name}
                    className="category-arch-img"
                    loading="lazy"
                  />
                </div>
                <span className="category-showcase-label">{name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryShowcase;
