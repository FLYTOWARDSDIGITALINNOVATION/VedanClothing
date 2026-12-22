import API_BASE_URL from '../api';
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaStar, FaBoxOpen, FaArrowLeft, FaCheck } from "react-icons/fa";
import Footer from "../components/Footer";
import { sortOrdersNewestFirst } from "../utils/orderSort";
import "./OrdersPage.css";

const OrdersPage = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null); 
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [hover, setHover] = useState(null);

    const user = (() => {
        try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
    })();
    const userEmail = user?.email;

    useEffect(() => {
        if (!userEmail) {
            setLoading(false);
            return;
        }
        fetch(`${API_BASE_URL}/orders/${userEmail}`)
            .then((res) => res.json())
            .then((data) => {
                setOrders(sortOrdersNewestFirst(data));
                setLoading(false);
            })
            .catch((err) => {
                console.error("Error fetching orders:", err);
                setLoading(false);
            });
    }, [userEmail]);

    const handleOpenModal = (order) => {
        setSelectedOrder(order);
        setRating(0);
        setComment("");
    };

    const handleCloseModal = () => {
        setSelectedOrder(null);
    };

    const handleSubmitReview = async () => {
        if (rating === 0) {
            alert("Please select a star rating");
            return;
        }

        const formData = new FormData();
        formData.append("productId", selectedOrder.productId);
        formData.append("userEmail", user.email);
        formData.append("userName", user.name);
        formData.append("rating", rating);
        formData.append("comment", comment);

        try {
            const res = await fetch(`${API_BASE_URL}/reviews`, {
                method: "POST",
                body: formData, 
            });

            if (res.ok) {
                alert("Review submitted successfully!");
                handleCloseModal();
            } else {
                const data = await res.json();
                alert(data.message || "Failed to submit review");
            }
        } catch (err) {
            console.error(err);
            alert("Error submitting review");
        }
    };


    if (loading) return <div className="loading">Loading orders...</div>;

    if (!user) {
        return (
            <div className="orders-page-wrapper">
                <div className="orders-container" style={{ textAlign: "center", marginTop: "120px", minHeight: "50vh" }}>
                    <h2>Please login to view your orders</h2>
                    <button className="back-home-btn" style={{ marginTop: "20px", display: "inline-block" }} onClick={() => navigate("/auth")}>
                        Go to Login
                    </button>
                </div>
                <Footer />
            </div>
        );
    }

    const stages = ["Ordered", "Shipped", "Delivered"];

    return (
        <div className="orders-page-wrapper">
            <div className="orders-container">
                {/* BACK BUTTON */}
                <button className="back-home-btn" onClick={() => navigate("/home")}>
                    <FaArrowLeft /> Back to Shop
                </button>

                <h2 className="orders-heading">My Orders</h2>

                {orders.length === 0 ? (
                    <div className="empty-state">
                        <FaBoxOpen size={50} />
                        <h3>No orders found</h3>
                        <p>You haven't purchased anything yet.</p>
                    </div>
                ) : (
                    <div className="orders-list">
                        {orders.map((order) => {
                            const currentStageIndex = stages.indexOf(order.status || "Ordered");
                            return (
                                <div key={order._id} className="order-card">
                                    <div className="order-header">
                                        <span>Ordered on {new Date(order.createdAt).toLocaleDateString()}</span>
                                        <span>Order ID: {order._id.slice(-6).toUpperCase()}</span>
                                    </div>

                                    {/* Visual Stepper */}
                                    <div className="order-stepper">
                                        {stages.map((stage, index) => (
                                            <div key={stage} className={`step ${index <= currentStageIndex ? "active completed" : ""}`}>
                                                <div className="step-circle">
                                                    {index < currentStageIndex ? <FaCheck size={12}/> : index + 1}
                                                </div>
                                                <div className="step-label">{stage}</div>
                                                {index < stages.length - 1 && <div className="step-line"></div>}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="order-details">
                                        <div className="product-info">
                                            <span className="product-name">{order.productName}</span>
                                            <span className="product-qty">Quantity: {order.quantity}</span>
                                            {(order.size || order.color) && (
                                                <span className="product-qty">
                                                    {[order.size && `Size: ${order.size}`, order.color && `Color: ${order.color}`]
                                                        .filter(Boolean).join(" · ")}
                                                </span>
                                            )}
                                            <div className="order-dates">
                                                {order.shippedAt && (
                                                    <span className="date-info shipped">
                                                        Shipped: {new Date(order.shippedAt).toLocaleDateString()}
                                                    </span>
                                                )}
                                                {order.deliveredAt && (
                                                    <span className="date-info delivered">
                                                        Delivered: {new Date(order.deliveredAt).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="order-meta">
                                            <div className="order-price">₹{order.price}</div>
                                            <span className={`order-status status-${order.status?.toLowerCase() || 'ordered'}`}>
                                                {order.status || "Ordered"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="order-actions">
                                        <button className="rate-btn" onClick={() => handleOpenModal(order)}>
                                            <FaStar /> Rate & Review
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Review Modal */}
                {selectedOrder && (
                    <div className="modal-overlay" onClick={handleCloseModal}>
                        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                            <h3 className="modal-title">Rate {selectedOrder.productName}</h3>
                            <div className="star-rating">
                                {[...Array(5)].map((_, index) => {
                                    const val = index + 1;
                                    return (
                                        <FaStar
                                            key={index}
                                            className={`star-icon ${val <= (hover || rating) ? "filled" : ""}`}
                                            onClick={() => setRating(val)}
                                            onMouseEnter={() => setHover(val)}
                                            onMouseLeave={() => setHover(null)}
                                        />
                                    );
                                })}
                            </div>
                            <textarea
                                className="review-input"
                                placeholder="How was your experience with this product?"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                            <div className="modal-actions">
                                <button className="cancel-btn" onClick={handleCloseModal}>Cancel</button>
                                <button className="submit-btn" onClick={handleSubmitReview}>Submit</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            <Footer />
        </div>
    );
};

export default OrdersPage;


