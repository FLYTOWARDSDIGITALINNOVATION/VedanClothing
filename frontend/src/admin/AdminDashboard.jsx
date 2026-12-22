import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBoxOpen, FaStore, FaRupeeSign } from "react-icons/fa";
import API_BASE_URL from "../api";
import "./AdminDashboard.css";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState({ productCount: 0, revenue: 0 });
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!token || !user || !user.isAdmin) {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!token || !user?.isAdmin) return;

    const fetchOverview = async () => {
      try {
        const [productsResponse, ordersResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/products`),
          fetch(`${API_BASE_URL}/admin/orders`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!productsResponse.ok || !ordersResponse.ok) {
          throw new Error("Unable to load dashboard overview.");
        }

        const [products, ordersData] = await Promise.all([
          productsResponse.json(),
          ordersResponse.json(),
        ]);
        if (!Array.isArray(products) || !Array.isArray(ordersData.orders)) {
          throw new Error("Dashboard overview data is invalid.");
        }

        const revenue = ordersData.orders.reduce((total, order) => {
          if ((order.status || "").toLowerCase() === "cancelled") return total;
          return total + (Number(order.price) || 0);
        }, 0);

        setOverview({ productCount: products.length, revenue });
      } catch (error) {
        console.error("Failed to load dashboard overview:", error);
        setOverviewError(error.message);
      } finally {
        setOverviewLoading(false);
      }
    };

    fetchOverview();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/");
  };

  const formattedRevenue = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(overview.revenue);

  return (
    <div className="admin-page">
      <div className="admin-card">
        <div className="admin-header">
          <h2 className="admin-title">Admin Dashboard</h2>
          <div className="admin-header-btns">
            <button className="view-store-btn" onClick={() => navigate("/home")}>
              <FaStore /> View Store
            </button>
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
          </div>
        </div>

        <section className="admin-overview" aria-labelledby="admin-overview-title">
          <h3 id="admin-overview-title">Overview</h3>
          <div className="admin-overview-cards">
            <div className="admin-overview-card">
              <span className="admin-overview-icon products-icon"><FaBoxOpen /></span>
              <div>
                <p>Total Products</p>
                <strong>{overviewLoading ? "Loading..." : overview.productCount}</strong>
              </div>
            </div>
            <div className="admin-overview-card">
              <span className="admin-overview-icon revenue-icon"><FaRupeeSign /></span>
              <div>
                <p>Total Revenue</p>
                <strong>{overviewLoading ? "Loading..." : formattedRevenue}</strong>
              </div>
            </div>
          </div>
          {overviewError && <p className="admin-overview-error">{overviewError}</p>}
        </section>

        <div className="admin-actions">
          <button onClick={() => navigate("/admin/add-category")}>
            Add Category
          </button>
          <button onClick={() => navigate("/admin/add-product")}>
            Add Product
          </button>
          <button onClick={() => navigate("/admin/remove-product")} style={{ background: "#f59e0b" }}>
            Manage Products
          </button>
          <button onClick={() => navigate("/admin/orders")} style={{ background: "#3b82f6" }}>
            Placed Orders
          </button>
          <button onClick={() => navigate("/admin/customers")} style={{ background: "#0f766e" }}>
            Registered Customers
          </button>
          <button onClick={() => navigate("/admin/support")} style={{ background: "#8b5cf6" }}>
            Customer Support
          </button>
          <button onClick={() => navigate("/admin/settings")} style={{ background: "#10b981" }}>
            Store Settings
          </button>
        </div>


      </div>
    </div>
  );
};

export default AdminDashboard;
