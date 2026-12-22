import React, { useLayoutEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './TermsPage.css';

const sections = [
    ['Products & Custom Orders', 'All product descriptions, images, and prices are subject to change without prior notice. We make every effort to display fabric colors and sublimation/DTF print details accurately, though slight variations may occur between digital screens and final printed garments.'],
    ['Artwork Approval', 'For customized jerseys and corporate T-shirts, production begins only after design mockup, size list, and spelling/number confirmation from the customer.'],
    ['Orders & Payments', 'Orders are confirmed only upon successful payment verification. We reserve the right to cancel or refuse any order in the event of pricing errors, fabric stock unavailability, or suspected fraudulent activity.'],
    ['Intellectual Property', 'All website content, mockups, and branding are the property of Vedan Clothing and may not be reproduced without written permission.'],
    ['Limitation of Liability', 'Vedan Clothing is not liable for any indirect or consequential damages arising from the use of our website or products, to the extent permitted by applicable law.'],
    ['Governing Law', 'These terms are governed by the laws of India, and any disputes will be subject to the jurisdiction of the courts in Tiruppur, Tamil Nadu.'],
];

const policyHeadings = [
    'Privacy Policy',
    'Terms & Conditions',
    'Refund & Cancellation Policy',
    'Shipping & Delivery Policy',
    'Product Details with Pricing',
];

const policyIds = ['privacy-policy', 'terms-and-conditions', 'refund-policy', 'shipping-policy', 'product-pricing'];

const productPricing = [
    ['Custom Sublimation Sports Jersey', 'Full-print cricket, football, or team jersey; breathable Mars/NJS fabric (200–220 GSM); custom name & number', 'S to 10XL (Half / Full Sleeve)', '₹300', 'Made to Order'],
    ['Corporate Polo T-Shirt', 'Collared polo T-shirt with custom logo (DTF / Sublimation / Embroidery); ideal for teams and offices', 'S to 5XL (Multiple colors)', '₹300', 'In Stock / Made to Order'],
    ['Round-Neck T-Shirt', 'Comfortable everyday or event round-neck T-shirt; plain or custom printed', 'S to 5XL (Multiple colors)', '₹250', 'In Stock / Made to Order'],
    ['Oversized T-Shirt', 'Trendy drop-shoulder oversized fit; ideal for casual wear and custom streetwear prints', 'S to XXL (Multiple colors)', '₹299', 'In Stock'],
];

const TermsPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    useLayoutEffect(() => {
        const id = location.state?.policyId;
        if (!policyIds.includes(id)) return;
        const target = document.getElementById(id);
        if (!target) return;
        const headerHeight = document.querySelector('.sh-header')?.getBoundingClientRect().height || 0;
        const headingTop = target.getBoundingClientRect().top + window.scrollY;
        const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
        const smooth = location.state?.smoothPolicy && !isReload && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: Math.max(0, headingTop - headerHeight - 16), behavior: smooth ? 'smooth' : 'instant' });
        target.focus({ preventScroll: true });
    }, [location.key, location.state]);

    return (
    <>
        <Header />
        <main className="terms-page">
            <div className="terms-content">
                <Link className="terms-back" to="/home">← Back to shop</Link>
                <div className="policy-headings" aria-label="Policy headings">
                    {policyHeadings.map((heading, index) => (
                        <button key={heading} type="button" className="policy-heading" onClick={() => navigate('/terms', {
                            replace: true,
                            state: { policyId: policyIds[index], smoothPolicy: true },
                        })}>{heading}</button>
                    ))}
                </div>
                <div className="privacy-section">
                    <h1 id="privacy-policy" tabIndex={-1}>Privacy Policy</h1>
                    <p className="terms-date"><strong>Last Updated:</strong> December 17, 2026</p>
                    <p>At <strong>Vedan Clothing</strong>, we value your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, and safeguard your data when you visit <a href={window.location.origin}>{window.location.origin}</a> or place an order with us.</p>
                    <section>
                        <h2>Information We Collect</h2>
                        <p>We may collect your name, email address, phone number, billing/shipping address, and custom design files (logos, team rosters, names/numbers) when you place an order. We also collect basic technical data (such as IP address and browser type) through cookies to improve your browsing experience.</p>
                    </section>
                    <section>
                        <h2>How We Use Your Information</h2>
                        <p>Your information is used strictly to manufacture and fulfill orders, share order updates, respond to customer support inquiries, prevent fraud, and improve our website and services.</p>
                    </section>
                    <section>
                        <h2>Data Sharing & Security</h2>
                        <p>We do not sell, rent, or trade your personal information. We only share necessary details with trusted third-party partners (such as payment gateways and courier services) to complete your order. Payment transactions are processed securely through encrypted gateways.</p>
                    </section>
                    <section>
                        <h2>Your Rights</h2>
                        <p>You may request access to, correction of, or deletion of your personal data by contacting us at <a href="mailto:kganesh420kumar@gmail.com">kganesh420kumar@gmail.com</a>.</p>
                    </section>
                </div>
            </div>
            <div className="terms-content">
                <h1 id="terms-and-conditions" tabIndex={-1} className="terms-title">Terms & Conditions</h1>
                <p className="terms-date"><strong>Last Updated:</strong> December 17, 2026</p>
                <p>By accessing or placing an order on <a href={window.location.origin}>{window.location.origin}</a>, you agree to be bound by the following Terms & Conditions:</p>
                {sections.map(([title, content]) => (
                    <section key={title}>
                        <h2>{title}</h2>
                        <p>{content}</p>
                    </section>
                ))}
            </div>
            <div className="terms-content">
                <h1 id="refund-policy" tabIndex={-1}>Refund & Cancellation Policy</h1>
                <p className="terms-date"><strong>Last Updated:</strong> December 17, 2026</p>
                <section>
                    <h2>Order Cancellations</h2>
                    <p>Ready-stock orders can be cancelled within <strong>[e.g., 12 / 24 hours]</strong> of placing the order, provided they have not been dispatched. Customized and bulk orders cannot be cancelled once fabric printing or cutting has started.</p>
                </section>
                <section>
                    <h2>Returns & Replacements</h2>
                    <p>We accept returns or replacements within <strong>[e.g., 7 days]</strong> of delivery only if the product is damaged, defective, or has a printing/size error from our side. Items must be unused, unwashed, and in original packaging. An unboxing video is typically required to verify transit damage or missing pieces.</p>
                </section>
                <section>
                    <h2>Non-Returnable Items</h2>
                    <p>Custom-printed sportswear, team jerseys with names/numbers, corporate logos, and clearance items are not eligible for return or refund unless received damaged or misprinted.</p>
                </section>
                <section>
                    <h2>Refund Process</h2>
                    <p>Once we receive and inspect the returned item, we will notify you of the approval status. Approved refunds are usually credited to your original payment method within <strong>[e.g., 5–7 business days]</strong>.</p>
                </section>
                <p className="refund-contact">To request a cancellation or replacement, email us at <a href="mailto:kganesh420kumar@gmail.com">kganesh420kumar@gmail.com</a> or WhatsApp/call <a href="tel:+918248518238">8248518238</a> with your Order ID.</p>
            </div>
            <div className="terms-content">
                <h1 id="shipping-policy" tabIndex={-1}>Shipping & Delivery Policy</h1>
                <p className="terms-date"><strong>Last Updated:</strong> December 17, 2026</p>
                <section>
                    <h2>Order Processing</h2>
                    <p><strong>Ready-Stock Orders:</strong> Processed and dispatched within <strong>1–2 business days</strong>.</p>
                    <p><strong>Customized / Bulk Orders:</strong> Typically processed and dispatched within <strong>[e.g., 5–10 business days]</strong> after design approval and payment confirmation, depending on order quantity.</p>
                </section>
                <section>
                    <h2>Estimated Delivery Time</h2>
                    <p><strong>Tamil Nadu:</strong> Typically <strong>2–4 business days</strong> after dispatch.</p>
                    <p><strong>Rest of India:</strong> Typically <strong>4–7 business days</strong> after dispatch, depending on the destination.</p>
                </section>
                <section>
                    <h2>Shipping Charges</h2>
                    <p>Standard shipping is <strong>[e.g., ₹50rs]</strong> (or free on orders above <strong>[e.g., ₹999]</strong>). Bulk orders may be shipped via parcel service/transport as agreed. Exact shipping charges are displayed at checkout.</p>
                </section>
                <section>
                    <h2>Order Tracking</h2>
                    <p>Once dispatched, tracking details and courier/LR information will be sent to your registered email or WhatsApp/phone number.</p>
                </section>
                <section>
                    <h2>Delays</h2>
                    <p>Unexpected delays caused by weather, courier disruptions, or remote locations are outside our control.</p>
                </section>
            </div>
            <div className="terms-content">
                <h1 id="product-pricing" tabIndex={-1}>Product Details with Pricing</h1>
                <p className="pricing-note"><em>Prices below are sample placeholders — update with your actual rates before publishing.</em></p>
                <div className="pricing-table-wrap" role="region" aria-label="Product pricing" tabIndex={0}>
                    <table className="pricing-table">
                        <thead>
                            <tr>
                                {['Product Name', 'Description / Key Features', 'Available Sizes / Variants', 'Price (INR)', 'Availability'].map(label => (
                                    <th key={label} scope="col">{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {productPricing.map(([name, description, sizes, price, availability]) => (
                                <tr key={name}>
                                    <th scope="row">{name}</th>
                                    <td>{description}</td>
                                    <td>{sizes}</td>
                                    <td><strong>{price}</strong></td>
                                    <td>{availability}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
        <Footer />
    </>
    );
};

export default TermsPage;
