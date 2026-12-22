import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Search, Users } from "lucide-react";
import API_BASE_URL from "../api";
import "./AdminCustomersPage.css";

const AdminCustomersPage = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!token || !user?.isAdmin) {
      navigate("/login");
      return;
    }

    const fetchCustomers = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/admin/customers`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          throw new Error(`Failed to load registered customers (${response.status}).`);
        }

        const data = await response.json();
        if (!Array.isArray(data.customers)) {
          throw new Error("Registered customer data is invalid.");
        }
        setCustomers(data.customers);
      } catch (fetchError) {
        console.error("Failed to load registered customers:", fetchError);
        setError(fetchError.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, [navigate]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredCustomers = customers.filter((customer) =>
    [customer.name, customer.email].some((value) =>
      String(value || "").toLowerCase().includes(normalizedSearch)
    )
  );

  return (
    <div className="admin-customers-page">
      <main className="ac-container">
        <header className="ac-header">
          <button className="ac-back-btn" onClick={() => navigate("/admin")}>
            <ArrowLeft size={20} /> Back
          </button>
          <h2>Registered Customers</h2>
        </header>

        {!loading && !error && (
          <div className="ac-count">
            <Users size={20} aria-hidden="true" />
            <span>{customers.length} registered {customers.length === 1 ? "customer" : "customers"}</span>
          </div>
        )}

        {loading && (
          <div className="ac-state">
            <Clock size={36} className="ac-spin" />
            <p>Loading customers...</p>
          </div>
        )}

        {!loading && error && <p className="ac-error">{error}</p>}

        {!loading && !error && customers.length > 0 && (
          <>
            <label className="ac-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by name or email"
                aria-label="Search registered customers"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            {filteredCustomers.length > 0 ? (
              <div className="ac-table-wrapper">
                <table className="ac-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <tr key={customer.email}>
                        <td>{customer.name || "—"}</td>
                        <td>{customer.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="ac-empty">No customers match your search.</p>
            )}
          </>
        )}

        {!loading && !error && customers.length === 0 && (
          <div className="ac-state">
            <Users size={42} />
            <p>No registered customers yet.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminCustomersPage;
