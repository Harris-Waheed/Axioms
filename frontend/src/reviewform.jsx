import React, { useState } from "react";
import "./reviewform.css";

export default function ReviewForm() {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  // --- NEW: State for expired/used links ---
  const [isExpired, setIsExpired] = useState(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (rating === 0) {
      alert("Please select a star rating!");
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const currentToken = urlParams.get("token");

    if (!currentToken) {
      setIsExpired(true); // Treat missing token as expired/invalid too
      return;
    }

    setIsSubmitting(true);

    const reviewPayload = {
      name: formData.name,
      stars: parseInt(rating),
      description: formData.description,
    };

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/reviews/${currentToken}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reviewPayload),
        }
      );

      if (response.ok) {
        setIsSubmitted(true);
      } else if (response.status === 400) {
        // --- NEW: Catch FastAPI's 400 Bad Request ---
        setIsExpired(true);
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      alert("Network error. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- NEW: Premium Expired/Invalid Screen ---
  if (isExpired) {
    return (
      <div className="premium-light-wrapper">
        <div className="premium-light-card success-card fade-in">
          <div className="expired-icon-rose">
            <svg
              width="72"
              height="72"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          </div>
          <h2>Link Expired</h2>
          <p>
            This review form has already been submitted or is no longer valid.
          </p>
        </div>
      </div>
    );
  }

  // --- EXISTING: Premium Success Screen ---
  if (isSubmitted) {
    return (
      <div className="premium-light-wrapper">
        <div className="premium-light-card success-card fade-in">
          <div className="success-icon-gold">
            <svg
              width="72"
              height="72"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <h2>Thank You!</h2>
          <p>Your feedback means the world to us.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="premium-light-wrapper">
      <div className="premium-light-card slide-down">
        {/* Exact Axioms PK Branding Header */}
        <div className="premium-brand-header">
          <h1 className="brand-name">
            Axioms<span className="brand-pk">PK</span>
          </h1>
        </div>

        <div className="review-titles">
          <h2>Share Your Experience</h2>
          <p>
            We hope you love your new frames. Please let us know how we did!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="premium-review-form">
          <div className="premium-rating-section">
            <div className="stars-container">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={`premium-star-btn ${
                    (hoverRating || rating) >= star ? "active" : ""
                  }`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                >
                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                </button>
              ))}
            </div>
            <span className="rating-helper">
              {rating === 0
                ? "Tap a star to rate"
                : rating === 5
                ? "Excellent!"
                : rating >= 3
                ? "Good"
                : "Needs Improvement"}
            </span>
          </div>

          <div className="premium-input-group">
            <label>
              Full Name{" "}
              <span
                style={{
                  color: "#dc2626",
                  fontSize: "1.1em",
                  marginLeft: "2px",
                }}
              >
                *
              </span>
            </label>
            <input
              type="text"
              name="name"
              placeholder="e.g. Haris Waheed"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="premium-input-group">
            <label>Your Feedback</label>
            <textarea
              name="description"
              placeholder="Tell us what you loved about your order..."
              value={formData.description}
              onChange={handleInputChange}
              rows="4"
            ></textarea>
          </div>

          <button
            type="submit"
            className={`premium-submit-btn ${isSubmitting ? "loading" : ""}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Sending..." : "Submit Review"}
          </button>
        </form>
      </div>
    </div>
  );
}
