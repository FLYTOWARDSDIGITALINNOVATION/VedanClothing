import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaEnvelope, FaLock } from "react-icons/fa";
import API_BASE_URL from "../api";
import "./AuthPage.css";
import "./PasswordRecovery.css";

const PasswordRecovery = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  const isReset = location.pathname === "/reset-password";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(isReset && !token ? "This reset link is invalid or missing." : "");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (isReset && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/password/${isReset ? "reset" : "forgot"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isReset ? { token, newPassword: password } : { email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Unable to process your request");
        return;
      }

      setSuccess(data.message);
      if (isReset) {
        setPassword("");
        setConfirmPassword("");
        setTimeout(() => navigate("/auth", { replace: true }), 1800);
      }
    } catch (requestError) {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-container password-recovery">
      <section className="auth-form-side recovery-form-side">
        <div className="auth-form-card recovery-card">
          <div className="form-container">
            <h2>{isReset ? "Choose a new password" : "Forgot your password?"}</h2>
            <p className="form-subtitle">
              {isReset
                ? "Enter and confirm a new password for your account."
                : "Enter your account email and we’ll send you a secure reset link."}
            </p>

            <form onSubmit={handleSubmit}>
              {isReset ? (
                <>
                  <div className="input-group">
                    <label htmlFor="new-password">New password</label>
                    <div className="input-wrapper">
                      <FaLock className="input-icon" />
                      <input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="input-group">
                    <label htmlFor="confirm-password">Confirm new password</label>
                    <div className="input-wrapper">
                      <FaLock className="input-icon" />
                      <input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="input-group">
                  <label htmlFor="recovery-email">Email address</label>
                  <div className="input-wrapper">
                    <FaEnvelope className="input-icon" />
                    <input
                      id="recovery-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {error && <p className="error-text" role="alert">{error}</p>}
              {success && <p className="success-text" role="status">{success}</p>}
              <button type="submit" className="submit-btn" disabled={isSubmitting || (isReset && !token)}>
                {isSubmitting
                  ? "Please wait..."
                  : isReset
                    ? "Update password"
                    : "Send reset link"}
              </button>
            </form>

            <Link to="/auth" className="recovery-back-link">
              <FaArrowLeft /> Back to login
            </Link>
            {isReset && !token && (
              <Link to="/forgot-password" className="recovery-back-link">
                Request a new reset link
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default PasswordRecovery;
