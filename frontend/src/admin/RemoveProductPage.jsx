import API_BASE_URL from '../api';
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, Edit, ArrowLeft, Search } from "lucide-react";
import "./RemoveProductPage.css";

const RemoveProductPage = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    const user = JSON.parse(localStorage.getItem("user"));

    useEffect(() => {
        if (!user || !user.isAdmin) {
            navigate("/login");
            return;
        }
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/products`);
            const data = await res.json();
            setProducts(data);
            setLoading(false);
        } catch (err) {
            console.error("Failed to fetch products", err);
            setLoading(false);
        }
    };

    const handleDelete = async (productId) => {
        if (!window.confirm("Are you sure you want to delete this product?")) return;

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE_URL}/admin/product/${productId}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                    "user-email": user.email // Keeping for backward compatibility
                },
                body: JSON.stringify({ email: user.email })
            });

            if (res.ok) {
                setProducts(products.filter((p) => p._id !== productId));
                alert("Product deleted successfully");
            } else {
                alert("Failed to delete product");
            }
        } catch (err) {
            console.error("Error deleting product:", err);
        }
    };

    const normalizedSearch = searchTerm.trim().toLowerCase();
    const filteredProducts = products.filter((product) => {
        const categoryName =
            typeof product.category === "string" ? product.category : product.category?.name;
        return [product.name, categoryName, product.price].some((value) =>
            String(value ?? "").toLowerCase().includes(normalizedSearch)
        );
    });

    return (
        <div className="remove-product-page">
            <div className="rp-container">
                <div className="rp-header">
                    <button className="back-btn" onClick={() => navigate("/admin")}>
                        <ArrowLeft size={20} /> Back to Dashboard
                    </button>
                    <h2>Manage Inventory</h2>
                </div>

                <div className="rp-search-bar">
                    <Search size={20} className="search-icon" />
                    <input
                        type="text"
                        aria-label="Search products"
                        placeholder="Search by product, category, or price..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {loading ? (
                    <p>Loading products...</p>
                ) : (
                    <div className="rp-list">
                        {filteredProducts.length === 0 ? (
                            <p className="no-results">No products found.</p>
                        ) : (
                            filteredProducts.map((product) => (
                                <div key={product._id} className="rp-item">
                                    <div className="rp-item-info">
                                        <img
                                            src={`${API_BASE_URL}${product.image}`}
                                            alt={product.name}
                                            onError={(e) => (e.target.src = "https://via.placeholder.com/50")}
                                        />
                                        <div>
                                            <h3>{product.name}</h3>
                                            <p>₹{product.price}</p>
                                        </div>
                                    </div>
                                    <div className="rp-actions">
                                        <button
                                            className="rp-edit-btn"
                                            onClick={() => navigate(`/admin/edit-product/${product._id}`)}
                                        >
                                            <Edit size={18} /> Edit
                                        </button>
                                        <button
                                            className="rp-delete-btn"
                                            onClick={() => handleDelete(product._id)}
                                        >
                                            <Trash2 size={18} /> Remove
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default RemoveProductPage;



