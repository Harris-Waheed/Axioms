import React, { useState, useEffect } from "react";
import "./styles.css";

const initialFrames = [
  {
    id: 4,
    title: "Vintage Minimalist Layout",
    category: "Pictorial",
    price: 2000,
    img: ["https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=600"],
    description: "Sleek pictorial frame for a modern home aesthetic.",
  },
];

const pakistanCities = [
  "Abbottabad", "Ahmadpur East", "Bahawalnagar", "Bahawalpur", "Burewala",
  "Chakwal", "Charsadda", "Chiniot", "Chishtian", "Dadu", "Daska",
  "Dera Ghazi Khan", "Dera Ismail Khan", "Faisalabad", "Gojra", "Gujranwala",
  "Gujrat", "Hafizabad", "Islamabad", "Jacobabad", "Jaranwala", "Jhang",
  "Kamalia", "Kamoke", "Karachi", "Kasur", "Khairpur", "Khanpur", "Khushab",
  "Khuzdar", "Kohat", "Kot Adu", "Kotri", "Lahore", "Larkana", "Mandi Bahauddin",
  "Mianwali", "Mingora", "Mirpur Khas", "Multan", "Muridke", "Muzaffargarh",
  "Nawabshah", "Nowshera", "Okara", "Pakpattan", "Peshawar", "Quetta",
  "Rahim Yar Khan", "Rawalpindi", "Sadiqabad", "Sahiwal", "Sargodha",
  "Sheikhupura", "Shikarpur", "Sialkot", "Sukkur", "Swabi", "Tando Adam",
  "Tando Allahyar", "Turbat", "Vehari", "Wah Cantonment", "Wazirabad",
];

const faqData = [
  {
    q: "How will I know my order is confirmed?",
    a: "Once your order is successfully placed, we will send you a confirmation message directly on WhatsApp with your order details.",
  },
  {
    q: "How long will it take to receive my order?",
    a: "You can expect your order to be delivered within 3 to 5 working days.",
  },
  {
    q: "How do I hang the frames on the wall?",
    a: "For your convenience, we provide high-quality double-sided tape with every frame so you can easily attach them to your wall without needing nails.",
  },
  {
    q: "What is your return policy?",
    a: "In the unlikely event that you receive a damaged or defective product, you can easily return it by reaching out to us via email or WhatsApp. Please make sure to record a parcel opening video and continue recording until testing is complete.",
  },
  {
    q: "How can I contact customer support?",
    a: (
      <>
        We are always here to help! You can reach out to us via WhatsApp at{" "}
        <a href="https://wa.me/923219254418" target="_blank" rel="noreferrer" className="contact-link">
          +92 321 9254418
        </a>{" "}
        or email{" "}
        <a href="mailto:axioms.pk@gmail.com" className="contact-link">
          axioms.pk@gmail.com
        </a>.
      </>
    ),
  },
];

// Helper for Cart (Persists forever so users don't lose items)
const getLocalState = (key, defaultValue) => {
  const saved = localStorage.getItem(key);
  if (!saved) return defaultValue;
  try {
    return JSON.parse(saved);
  } catch (e) {
    return defaultValue;
  }
};

export default function App() {
  // Navigation State
  const [activeCategory, setActiveCategory] = useState("Home");
  const [isCheckout, setIsCheckout] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Cart State uses Local Storage
  const [cart, setCart] = useState(() => getLocalState("ax_cart", []));

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [frames, setFrames] = useState(initialFrames);
  const [isLoading, setIsLoading] = useState(true);

  const [productReviews, setProductReviews] = useState([]);
  const [reviewOffset, setReviewOffset] = useState(0);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);
  const [isFetchingReviews, setIsFetchingReviews] = useState(false);
  
  const [formData, setFormData] = useState({
    fullName: "", phone: "", city: "", customCity: "", address: "",
  });

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [visibleProductsCount, setVisibleProductsCount] = useState(12);

  // Scroll to top effect when view changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [isCheckout, activeCategory, selectedProduct]);

  // Sync Cart to Local Storage
  useEffect(() => {
    localStorage.setItem("ax_cart", JSON.stringify(cart));
  }, [cart]);

  // --- BULLETPROOF HASH ROUTER FOR MOBILE/FACEBOOK ADS ---
  useEffect(() => {
    // Set initial URL hash smoothly if it's missing
    if (!window.location.hash || window.location.hash === "#") {
      window.history.replaceState(null, "", "#home");
    }

    const syncStateWithHash = () => {
      const hash = window.location.hash;
      
      if (hash === "#checkout") {
        setIsCheckout(true);
      } else if (hash === "#product") {
        setIsCheckout(false);
      } else if (hash.startsWith("#category-")) {
        setIsCheckout(false);
        setSelectedProduct(null);
        setActiveCategory(hash.replace("#category-", ""));
      } else {
        // Fallback to Home
        setIsCheckout(false);
        setSelectedProduct(null);
        setActiveCategory("Home");
      }
      
      setOrderSuccess(null);
    };

    // Run immediately on component mount
    syncStateWithHash();

    // Listen natively to the phone's back button modifying the URL hash
    window.addEventListener("hashchange", syncStateWithHash);
    
    return () => window.removeEventListener("hashchange", syncStateWithHash);
  }, []);

  // Fetch Inventory
  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory`);
        if (!response.ok) throw new Error("Failed to fetch inventory");
        const realData = await response.json();

        const mappedFrames = realData.map((item) => {
          const rawImg = item.product_image || item.img || "https://images.unsplash.com/photo-1585032767222-7711d95393ce?w=600";
          const imageArray = rawImg.includes(",") ? rawImg.split(",").map((url) => url.trim()) : [rawImg.trim()];
          return {
            id: item.product_id || item.id,
            title: item.product_name || item.title,
            price: item.product_retail || item.price,
            category: item.product_category || item.category,
            img: imageArray,
            description: item.product_description || item.description || "Premium Axioms Wood Art",
          };
        });
        setFrames(mappedFrames);
      } catch (error) {
        console.error("Inventory Fetch Error:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchInventory();
  }, []);

  // Fetch Reviews
  const fetchReviews = async (currentOffset) => {
    setIsFetchingReviews(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/reviews/?limit=6&offset=${currentOffset}`);
      if (!response.ok) throw new Error("Failed to fetch reviews");
      const realReviews = await response.json();
      if (realReviews.length < 6) setHasMoreReviews(false);
      
      const mappedReviews = realReviews.map((item, index) => ({
        id: currentOffset + index,
        author: item.name || "Customer",
        rating: item.stars || 5,
        date: item.review_date || "Recent",
        text: item.description || "",
      }));

      if (currentOffset === 0) {
        setProductReviews(mappedReviews);
      } else {
        setProductReviews((prev) => [...prev, ...mappedReviews]);
      }
    } catch (error) {
      console.error("Reviews Fetch Error:", error);
    } finally {
      setIsFetchingReviews(false);
    }
  };

  useEffect(() => { fetchReviews(0); }, []);

  const handleLoadMoreReviews = () => {
    const nextOffset = reviewOffset + 6;
    setReviewOffset(nextOffset);
    fetchReviews(nextOffset);
  };

  const avgRating = productReviews.length > 0
    ? (productReviews.reduce((acc, curr) => acc + curr.rating, 0) / productReviews.length).toFixed(1)
    : "5.0";

  const filteredFrames = frames.filter((frame) => {
    if (activeCategory === "Home") return true;
    const dbCategory = (frame.category || "").trim().toLowerCase();
    const menuCategory = activeCategory.trim().toLowerCase();
    return dbCategory === menuCategory;
  });

  const displayedFrames = filteredFrames.slice(0, visibleProductsCount);

  const addToCart = (frame, qty = 1) => {
    setCart([...cart, ...Array(qty).fill(frame)]);
  };

  const cartTotal = cart.reduce((total, item) => total + item.price, 0);
  
  const removeFromCart = (indexToRemove) => setCart(cart.filter((_, index) => index !== indexToRemove));
  
  const clearCart = () => { setCart([]); localStorage.removeItem("ax_cart"); };

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const isFormComplete =
    formData.fullName.trim() !== "" && formData.phone.trim() !== "" && formData.city !== "" &&
    (formData.city !== "Other" || formData.customCity.trim() !== "") && formData.address.trim() !== "";

  const goHome = () => {
    window.location.hash = "home";
  };

  const handleViewDetails = (frame) => {
    setSelectedProduct(frame); 
    setQuantity(1); 
    setActiveImageIndex(0); 
    // Updating hash guarantees history pushes properly on mobile
    window.location.hash = "product";
  };

  const handleUIBack = () => {
    if (window.location.hash !== "#home" && window.location.hash !== "") {
      window.history.back(); // Trust the browser to trace the hash backwards
    } else {
      window.location.hash = "home";
    }
  };

  const toggleFaq = (index) => setOpenFaqIndex(openFaqIndex === index ? null : index);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const itemCounts = {};
      cart.forEach((item) => { itemCounts[item.id] = (itemCounts[item.id] || 0) + 1; });
      
      const formattedCartItems = Object.keys(itemCounts).map((id) => ({
        product_id: parseInt(id), quantity: itemCounts[id],
      }));
      
      const payload = {
        customer_name: formData.fullName,
        customer_number: formData.phone,
        customer_city: formData.city === "Other" ? formData.customCity : formData.city,
        customer_address: formData.address,
        customer_bill: cartTotal,
        cart_items: formattedCartItems,
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/checkout/`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("FastAPI rejected the request");
      const responseData = await response.json();

      // META PIXEL PURCHASE TRACKING
      if (window.fbq) {
        window.fbq('track', 'Purchase', {
          currency: 'PKR',
          value: cartTotal
        });
      }

      setOrderSuccess({ name: responseData.customer_name, orderId: "AXIOMS-" + responseData.order_id, total: responseData.customer_bill });
      clearCart();
    } catch (error) {
      console.error("Checkout Error:", error);
      alert("Failed to connect to the server. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeSuccessModal = () => {
    setOrderSuccess(null);
    setFormData({ fullName: "", phone: "", city: "", customCity: "", address: "" });
    goHome();
  };

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="logo-group" onClick={goHome}>
            <span className="brand-axioms">Axioms</span>
            <span className="brand-pk">pk</span>
          </div>

          {!isCheckout && (
            <div className="nav-links-centered">
              {["Home", "Motivational", "Pictorial", "Islamic", "Help"].map((item) => (
                <button
                  key={item}
                  className={`nav-btn ${activeCategory === item && item !== "Help" ? "active" : ""}`}
                  onClick={() => {
                    if (item === "Help") {
                      window.location.hash = "home";
                      setTimeout(() => document.getElementById("faq-section")?.scrollIntoView({ behavior: "smooth" }), 100);
                    } else {
                      setQuantity(1); 
                      setVisibleProductsCount(12);
                      window.location.hash = item === "Home" ? "home" : `category-${item}`;
                    }
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          <div className="nav-actions">
            <button
              className="cart-btn"
              onClick={() => { 
                if (isCheckout) {
                  handleUIBack();
                } else {
                  window.location.hash = "checkout";
                }
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              {isCheckout ? "BACK" : `CART (${cart.length})`}
            </button>
          </div>
        </div>
      </nav>

      <div className="main-content-wrapper">
        {isCheckout ? (
          <main className="checkout-container fade-in">
            {cart.length === 0 ? (
              <div className="empty-cart-view">
                <div className="empty-cart-icon">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                    <circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    <line x1="9" y1="10" x2="15" y2="10"></line>
                  </svg>
                </div>
                <h2>Your cart is empty</h2>
                <p>Looks like you haven't added any artwork to your cart yet.</p>
                <button className="return-shop-btn" onClick={handleUIBack}>Continue Shopping</button>
              </div>
            ) : (
              <div className="checkout-layout">
                <div className="checkout-form-section">
                  <h2>Secure Checkout</h2>
                  <p className="checkout-subtitle">Please enter your shipping details.</p>
                  <form className="modern-form" onSubmit={handleCheckout}>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Full Name</label>
                        <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} placeholder="Ali Raza" required />
                      </div>
                      <div className="form-group">
                        <label>Phone / WhatsApp Number</label>
                        <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="0300 1234567" required />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>City</label>
                        <div className="custom-dropdown-container">
                          <div className={`custom-dropdown-header ${isDropdownOpen ? "active-border" : ""}`} onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                            <span style={{ color: formData.city ? "var(--text-main)" : "#999" }}>{formData.city || "Select your city"}</span>
                            <svg className={`dropdown-arrow ${isDropdownOpen ? "open" : ""}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                          </div>
                          {isDropdownOpen && (
                            <ul className="custom-dropdown-list">
                              {pakistanCities.map((city) => (
                                <li key={city} className={`custom-dropdown-item ${formData.city === city ? "selected" : ""}`} onClick={() => { setFormData({ ...formData, city: city }); setIsDropdownOpen(false); }}>{city}</li>
                              ))}
                              <li className={`custom-dropdown-item ${formData.city === "Other" ? "selected" : ""}`} onClick={() => { setFormData({ ...formData, city: "Other" }); setIsDropdownOpen(false); }}>Other (Specify below)</li>
                            </ul>
                          )}
                        </div>
                        <span className="city-helper-text">If you don't find your city name, click on "Other" to type it.</span>
                      </div>
                      {formData.city === "Other" && (
                        <div className="form-group fade-in">
                          <label>Enter City Name</label>
                          <input type="text" name="customCity" value={formData.customCity} onChange={handleInputChange} placeholder="Type your city here" required />
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label>Shipping Address</label>
                      <textarea rows="2" name="address" value={formData.address} onChange={handleInputChange} placeholder="House No, Street, Area" required></textarea>
                    </div>
                    <button type="submit" className={`place-order-btn ${!isFormComplete || isSubmitting ? "btn-disabled" : ""}`} disabled={!isFormComplete || isSubmitting}>
                      {isSubmitting ? "Processing Order..." : isFormComplete ? "Complete Order (COD)" : "Please fill all fields"}
                    </button>
                  </form>
                </div>
                <div className="order-summary-section">
                  <h3>Order Summary</h3>
                  <div className="summary-items">
                    {cart.map((item, index) => (
                      <div key={index} className="summary-item">
                        <div className="summary-item-info">
                          <img src={Array.isArray(item.img) ? item.img[0] : item.img} alt={item.title} className="cart-thumbnail" />
                          <div className="summary-item-text">
                            <span className="summary-item-title">{item.title}</span>
                            <span className="summary-item-category">{item.category}</span>
                          </div>
                        </div>
                        <div className="summary-item-actions">
                          <span className="summary-item-price">Rs. {item.price}</span>
                          <button className="remove-item-btn" onClick={() => removeFromCart(index)}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="summary-totals">
                      <div className="total-row"><span>Subtotal</span><span>Rs. {cartTotal}</span></div>
                      <div className="total-row free-shipping-row"><span>Shipping</span><span className="free-text">FREE</span></div>
                      <div className="total-row payment-method-row"><span>Payment Method</span><span className="cod-text">Cash on Delivery (COD)</span></div>
                      <div className="total-row grand-total"><span>Total</span><span>Rs. {cartTotal}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        ) : selectedProduct ? (
          <main className="pdp-container fade-in">
            <button className="pdp-back-btn" onClick={handleUIBack}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> Back to Collection
            </button>
            <div className="pdp-layout">
              <div className="pdp-image-studio">
                <img src={selectedProduct.img[activeImageIndex]} alt={selectedProduct.title} className="pdp-main-image" />
                <div style={{ display: "flex", gap: "0.8rem", marginTop: "1rem", overflowX: "auto", paddingBottom: "0.5rem", scrollbarWidth: "thin" }}>
                  {selectedProduct.img.map((imageStr, index) => (
                    <img key={index} src={imageStr} alt={`Thumbnail ${index + 1}`} onClick={() => setActiveImageIndex(index)} style={{ width: "75px", height: "75px", objectFit: "cover", borderRadius: "8px", cursor: "pointer", flexShrink: 0, transition: "all 0.2s ease", border: activeImageIndex === index ? "2px solid #d4af37" : "1px solid #cbd5e1", opacity: activeImageIndex === index ? 1 : 0.6 }} />
                  ))}
                </div>
              </div>

              <div className="pdp-info-section">
                <div className="pdp-badge">{selectedProduct.category} Collection</div>
                <h1 className="pdp-title">{selectedProduct.title}</h1>
                <div className="pdp-rating-preview" onClick={() => document.getElementById("pdp-reviews-section")?.scrollIntoView({ behavior: "smooth" })} style={{ cursor: "pointer", display: "inline-block" }} title="View Reviews">
                  {"★★★★★"} <span style={{ textDecoration: "underline" }}>({productReviews.length} Reviews)</span>
                </div>

                <p className="pdp-price">Rs. {selectedProduct.price}</p>
                <p className="pdp-description">{selectedProduct.description}</p>
                <div className="pdp-features-grid">
                  <div className="feature-item"><div className="feature-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg></div><div className="feature-text">Premium Wood</div></div>
                  {selectedProduct.category.toLowerCase() === "islamic" || selectedProduct.category.toLowerCase() === "motivational" || selectedProduct.category.toLowerCase() === "pictorial" ? (
                    <>
                      <div className="feature-item"><div className="feature-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg></div><div className="feature-text">Digital Printing</div></div>
                      <div className="feature-item"><div className="feature-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="8" y1="3" x2="8" y2="21"></line><line x1="16" y1="3" x2="16" y2="21"></line></svg></div><div className="feature-text">Double Tape Included</div></div>
                    </>
                  ) : (
                    <>
                      <div className="feature-item"><div className="feature-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></div><div className="feature-text">EFFORTLESS USE </div></div>
                      <div className="feature-item"><div className="feature-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg></div><div className="feature-text">Durable Build</div></div>
                    </>
                  )}
                </div>

                <div className="pdp-action-column">
                  <div className="pdp-action-row">
                    <div className="quantity-selector">
                      <button className="qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"></line></svg></button>
                      <span className="qty-display">{quantity}</span>
                      <button className="qty-btn" onClick={() => setQuantity(quantity + 1)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></button>
                    </div>
                    <button className={`pdp-add-btn ${isAdded ? "added-success" : ""}`} onClick={() => { addToCart(selectedProduct, quantity); setIsAdded(true); setTimeout(() => setIsAdded(false), 2000); }}>
                      {isAdded ? <>Added!</> : <>Add to Cart</>}
                    </button>
                  </div>
                  <button className="pdp-order-now-btn" onClick={() => { 
                    addToCart(selectedProduct, quantity);
                    window.location.hash = "checkout";
                  }}>Order Now — Rs. {selectedProduct.price * quantity}</button>
                </div>
                <div className="pdp-guarantee">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                  <span>Free shipping across Pakistan. Delivery in 3-5 days.</span>
                </div>
              </div>
            </div>

            <div id="pdp-reviews-section" className="pdp-reviews-section fade-in-up">
              <div className="reviews-header">
                <h2>Customer Feedback</h2>
                <div className="overall-rating">
                  <span className="rating-score">{avgRating}</span>
                  <div className="rating-stars">★★★★★</div>
                  <span className="rating-count">Based on {productReviews.length} verified purchases</span>
                </div>
              </div>
              <div className="reviews-grid">
                {productReviews.map((review) => (
                  <div key={review.id} className="review-card">
                    <div className="review-card-header">
                      <div className="review-author-info">
                        <div className="review-avatar">{review.author.charAt(0)}</div>
                        <div>
                          <span className="review-author">{review.author}</span>
                          <span className="verified-badge">✔ Verified Buyer</span>
                        </div>
                      </div>
                      <span className="review-date">{review.date}</span>
                    </div>
                    <div className="review-stars-individual">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                    {review.text && <p className="review-text">"{review.text}"</p>}
                  </div>
                ))}
              </div>
              {hasMoreReviews && (
                <div style={{ textAlign: "center", marginTop: "2.5rem" }}>
                  <button onClick={handleLoadMoreReviews} disabled={isFetchingReviews} style={{ padding: "12px 32px", background: "#0f172a", color: "white", border: "none", borderRadius: "50px", fontWeight: "600", cursor: isFetchingReviews ? "wait" : "pointer", opacity: isFetchingReviews ? 0.7 : 1, transition: "all 0.3s ease" }}>
                    {isFetchingReviews ? "Loading Reviews..." : "View More Reviews"}
                  </button>
                </div>
              )}
            </div>
          </main>
        ) : (
          <>
            {activeCategory === "Home" && (
              <header className="hero-section">
                <img src="https://images.pexels.com/photos/1090638/pexels-photo-1090638.jpeg?auto=compress&cs=tinysrgb&w=1920&q=80" alt="Wood Art" className="hero-bg-image-element" />
                <div className="hero-glass-panel fade-in-up">
                  <h1>Artistry in Wood</h1>
                  <p>Handcrafted, premium wooden frames designed to elevate your living space.</p>
                  <button className="hero-cta" onClick={() => document.getElementById("products-grid").scrollIntoView({ behavior: "smooth" })}>Explore Collection</button>
                </div>
              </header>
            )}

            <main className="main-content" id="products-grid">
              {isLoading ? (
                <div className="loading-state">Loading latest collection...</div>
              ) : (
                <>
                  <div className="frames-grid fade-in">
                    {displayedFrames.map((frame) => (
                      <div key={frame.id} className="frame-card" onClick={() => handleViewDetails(frame)}>
                        <div className="frame-image-wrapper">
                          <img src={Array.isArray(frame.img) ? frame.img[0] : frame.img} alt={frame.title} className="frame-image" />
                          <div className="category-badge">
                            <span className="badge-full">{frame.category}</span>
                            <span className="badge-short">{frame.category ? frame.category.charAt(0).toUpperCase() : ""}</span>
                          </div>
                        </div>
                        <div className="frame-details">
                          <h3>{frame.title}</h3>
                          <div className="card-bottom-row">
                            <span className="price">Rs. {frame.price}</span>
                            <button className="card-quick-add-btn" onClick={(e) => { e.stopPropagation(); addToCart(frame, 1); }}>
                              <svg className="add-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {filteredFrames.length === 0 && (
                      <div className="out-of-stock-container fade-in">
                        <div className="out-of-stock-icon">
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="16" y1="8" x2="8" y2="16"></line><line x1="8" y1="8" x2="16" y2="16"></line><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect></svg>
                        </div>
                        <h2>Out of Stock</h2>
                        <p>We are currently updating our collection for the <strong>{activeCategory}</strong> category. Please check back later!</p>
                      </div>
                    )}
                  </div>

                  {filteredFrames.length > visibleProductsCount && (
                    <div style={{ textAlign: "center", marginTop: "3.5rem" }} className="fade-in">
                      <button
                        onClick={() => setVisibleProductsCount((prev) => prev + 12)}
                        style={{ padding: "14px 40px", background: "var(--text-main)", color: "white", border: "none", borderRadius: "50px", fontWeight: "700", fontSize: "0.95rem", letterSpacing: "1px", textTransform: "uppercase", cursor: "pointer", transition: "all 0.3s ease", boxShadow: "0 10px 20px rgba(0, 0, 0, 0.1)" }}
                        onMouseEnter={(e) => { e.target.style.backgroundColor = "var(--accent-gold)"; e.target.style.transform = "translateY(-3px)"; e.target.style.boxShadow = "0 15px 25px rgba(197, 160, 89, 0.3)"; }}
                        onMouseLeave={(e) => { e.target.style.backgroundColor = "var(--text-main)"; e.target.style.transform = "translateY(0)"; e.target.style.boxShadow = "0 10px 20px rgba(0, 0, 0, 0.1)"; }}
                      >
                        View More Products
                      </button>
                    </div>
                  )}
                </>
              )}
            </main>

            {activeCategory === "Home" && (
              <section className="faq-section fade-in" id="faq-section">
                <div className="faq-header">
                  <h2>Frequently Asked Questions</h2>
                  <p>Find answers to our most commonly asked questions below.</p>
                </div>
                <div className="faq-accordion">
                  {faqData.map((faq, index) => (
                    <div className={`faq-accordion-item ${openFaqIndex === index ? "open" : ""}`} key={index}>
                      <div className="faq-accordion-header" onClick={() => toggleFaq(index)} style={{ cursor: "pointer" }}>
                        <h3>{faq.q}</h3>
                        <svg className="faq-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </div>
                      <div className="faq-accordion-content"><p>{faq.a}</p></div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <footer className="axioms-footer">
        <div className="footer-content">
          <div className="footer-brand">Axioms<span>pk</span></div>
          <p>&copy; {new Date().getFullYear()} Axioms Store. All rights reserved.</p>
        </div>
      </footer>

      {orderSuccess && (
        <div className="success-modal-overlay fade-in">
          <div className="success-modal-card fade-in-up">
            <div className="success-icon-wrapper">
              <svg className="success-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            </div>
            <h2 className="success-title">Order Confirmed!</h2>
            <p className="success-message">Thank you for your order, <strong>{orderSuccess.name}</strong>.</p>
            <div className="order-details-box">
              <div className="order-detail-row"><span className="order-label">Order ID</span><span className="order-id-value">{orderSuccess.orderId}</span></div>
              <div className="order-detail-divider"></div>
              <div className="order-detail-row"><span className="order-label">Total to Pay (COD)</span><span className="order-total-value">Rs. {orderSuccess.total}</span></div>
            </div>
            <p className="whatsapp-notice">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg> 
              A confirmation message will be sent to you on WhatsApp shortly.
            </p>
            <button className="continue-shopping-btn" onClick={closeSuccessModal}>Continue Shopping</button>
          </div>
        </div>
      )}
    </div>
  );
}
