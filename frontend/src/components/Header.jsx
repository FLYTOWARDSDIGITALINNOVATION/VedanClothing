import API_BASE_URL from '../api';
import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaSearch,
  FaUser,
  FaHeart,
  FaShoppingCart,
  FaBars,
  FaSignOutAlt,
  FaSignInAlt,
  FaBoxOpen,
  FaTimes,
  FaChevronDown
} from "react-icons/fa";
import {
  LayoutGrid,
  ShoppingBag,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight
} from "lucide-react";
import "./Header.css";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { resolveCategoryImageUrl } from "../utils/categoryImages";
import { getCategoryMeta } from "../utils/categoryMeta";

import logo from "../assets/logo.png";

const Header = ({ onSearch, searchValue }) => {
  const [showCategories, setShowCategories] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchValue || "");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const dropdownRef = useRef(null);
  const categoriesDropdownRef = useRef(null);
  const catLinksRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (searchValue !== undefined) {
      setSearchQuery(searchValue);
    }
  }, [searchValue]);

  const user = (() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  })();

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    window.dispatchEvent(new Event("storage")); // Notify CartContext
    setUserDropdownOpen(false);
    navigate("/");
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
      if (categoriesDropdownRef.current && !categoriesDropdownRef.current.contains(e.target)) {
        setShowCategories(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setUserDropdownOpen(false);
        setShowCategories(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [categories, setCategories] = useState([]);

  const { wishlist } = useWishlist();
  const { cart } = useCart();
  useEffect(() => {
    fetch(`${API_BASE_URL}/categories`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data);
        }
      })
      .catch((err) => console.error("Error fetching categories:", err));
  }, []);

  const updateScrollArrows = () => {
    const el = catLinksRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener("resize", updateScrollArrows);
    return () => window.removeEventListener("resize", updateScrollArrows);
  }, [categories]);

  const scrollCategories = (direction) => {
    const el = catLinksRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 220, behavior: "smooth" });
  };

  const handleSearchInput = (value) => {
    setSearchQuery(value);
    if (onSearch) {
      onSearch(value);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    } else {
      const trimmed = searchQuery.trim();
      navigate(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : "/shop");
    }
  };

  const currentCategory = location.pathname.startsWith("/category/")
    ? decodeURIComponent(location.pathname.replace("/category/", "")).toLowerCase().trim()
    : "";
  const isShopPage = location.pathname === "/shop";

  return (
    <header className="sh-header">
      {/* Top Banner */}
      <div className="top-banner">
        <div className="container banner-flex">
          <div className="delivery-loc">
            {/* Delivery info removed */}
          </div>
          <div className="top-links">
            <Link to="/customer-service">Customer Service</Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="main-nav container">
        <Link to="/home" className="logo-brand">
          <img src={logo} alt="VEDAN Logo" className="brand-logo-img" />
          VEDAN
        </Link>

        {/* Search Bar - Moved outside nav-content for mobile visibility */}
        <form className="search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            value={searchQuery}
            placeholder="Search for products..."
            onChange={(e) => handleSearchInput(e.target.value)}
          />
          <button type="submit" className="search-btn" aria-label="Search">
            <FaSearch />
          </button>
        </form>

        <div className="mobile-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
        </div>

        <div className={`nav-content ${isMobileMenuOpen ? "open" : ""}`}>

          <div className="nav-icons">

            {/* ❤️ Wishlist */}
            <Link to="/wishlist" className="icon-link" onClick={() => setIsMobileMenuOpen(false)}>
              <FaHeart />
              {wishlist.length > 0 && (
                <span className="cart-badge">{wishlist.length}</span>
              )}
              <span className="mobile-label">Wishlist</span>
            </Link>

            <Link
              to="/orders"
              className="icon-link"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="My Orders"
              title="My Orders"
            >
              <FaBoxOpen />
              <span className="mobile-label">My Orders</span>
            </Link>

            {/* 🛒 Cart */}
            <Link to="/cart" className="icon-link" onClick={() => setIsMobileMenuOpen(false)}>
              <FaShoppingCart />
              {cart.length > 0 && (
                <span className="cart-badge">
                  {cart.reduce((sum, i) => sum + i.qty, 0)}
                </span>
              )}
              <span className="mobile-label">Cart</span>
            </Link>

            {/* 👤 User Avatar / Login */}
            {user ? (
              <div className="user-avatar-wrap" ref={dropdownRef}>
                <button
                  className="user-avatar-btn"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-label="User menu"
                >
                  <div className="avatar-circle">
                    {user.name ? user.name.charAt(0).toUpperCase() : <FaUser />}
                  </div>
                  <FaChevronDown className={`avatar-chevron ${userDropdownOpen ? "open" : ""}`} />
                </button>

                {userDropdownOpen && (
                  <div className="user-dropdown">
                    <div className="dropdown-header">
                      <div className="dropdown-avatar">
                        {user.name ? user.name.charAt(0).toUpperCase() : <FaUser />}
                      </div>
                      <div>
                        <p className="dropdown-name">{user.name || "User"}</p>
                        <p className="dropdown-email">{user.email || ""}</p>
                      </div>
                    </div>
                    <div className="dropdown-divider" />
                    <Link
                      to="/profile"
                      className="dropdown-item"
                      onClick={() => { setUserDropdownOpen(false); setIsMobileMenuOpen(false); }}
                    >
                      <FaUser /> My Profile
                    </Link>
                    <Link
                      to="/orders"
                      className="dropdown-item"
                      onClick={() => { setUserDropdownOpen(false); setIsMobileMenuOpen(false); }}
                    >
                      <FaBoxOpen /> My Orders
                    </Link>
                    <div className="dropdown-divider" />
                    <button
                      className="dropdown-item dropdown-logout"
                      onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                    >
                      <FaSignOutAlt /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="nav-login-btn"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <FaSignInAlt />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Categories */}
      <nav className="categories-bar" aria-label="Product categories">
        <div className="container categories-flex">
          <div className="all-categories-wrap" ref={categoriesDropdownRef}>
            <button
              type="button"
              className={`all-categories ${showCategories ? "open" : ""}`}
              onClick={() => setShowCategories((prev) => !prev)}
              aria-expanded={showCategories}
              aria-haspopup="true"
            >
              <LayoutGrid size={16} />
              <span>All Categories</span>
              <ChevronDown size={15} className={`all-cat-chevron ${showCategories ? "rotated" : ""}`} />
            </button>

            {showCategories && (
              <div className="categories-dropdown" role="menu">
                <Link
                  to="/shop"
                  className={`dropdown-shop-all ${isShopPage ? "active" : ""}`}
                  onClick={() => setShowCategories(false)}
                >
                  <span className="dropdown-shop-all-left">
                    <ShoppingBag size={16} />
                    <span>Explore All Products</span>
                  </span>
                  <ArrowRight size={15} />
                </Link>

                {categories && categories.length > 0 && (
                  <div className="categories-dropdown-grid">
                    {categories.map((cat) => {
                      const rawName = cat.name || "Category";
                      const { Icon, tone } = getCategoryMeta(rawName);
                      const isActive = currentCategory === rawName.toLowerCase().trim();
                      const catImg = resolveCategoryImageUrl(cat.image);
                      return (
                        <Link
                          key={cat._id}
                          to={`/category/${encodeURIComponent(rawName)}`}
                          className={`dropdown-cat-link ${isActive ? "active" : ""}`}
                          onClick={() => setShowCategories(false)}
                        >
                          <span className={`cat-icon-wrapper ${tone}`}>
                            {catImg ? (
                              <img src={catImg} alt={rawName} className="cat-nav-thumb" />
                            ) : (
                              <Icon size={15} />
                            )}
                          </span>
                          <span className="dropdown-cat-name">{rawName}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="cat-strip-wrap">
            {canScrollLeft && (
              <button
                type="button"
                className="cat-scroll-btn prev"
                onClick={() => scrollCategories(-1)}
                aria-label="Scroll categories left"
              >
                <ChevronLeft size={16} />
              </button>
            )}

            <div
              className="cat-links"
              ref={catLinksRef}
              onScroll={updateScrollArrows}
            >
              {categories && categories.map((cat) => {
                const rawName = cat.name || "Category";
                const { Icon, tone } = getCategoryMeta(rawName);
                const isActive = currentCategory === rawName.toLowerCase().trim();
                const catImg = resolveCategoryImageUrl(cat.image);

                return (
                  <Link
                    key={cat._id}
                    to={`/category/${encodeURIComponent(rawName)}`}
                    className={`cat-item ${isActive ? "active" : ""}`}
                  >
                    <span className={`cat-icon-wrapper ${tone}`}>
                      {catImg ? (
                        <img src={catImg} alt={rawName} className="cat-nav-thumb" />
                      ) : (
                        <Icon size={15} />
                      )}
                    </span>
                    <span>{rawName}</span>
                  </Link>
                );
              })}
            </div>

            {canScrollRight && (
              <button
                type="button"
                className="cat-scroll-btn next"
                onClick={() => scrollCategories(1)}
                aria-label="Scroll categories right"
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
