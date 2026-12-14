import React, { useState, useEffect } from "react";
import "./admin.css";

const getSavedAdminState = (key, defaultValue) => {
  const saved = localStorage.getItem(key);
  if (!saved) return defaultValue;
  try {
    return JSON.parse(saved);
  } catch (e) {
    return defaultValue;
  }
};

const getAuthHeader = () => ({
  "Authorization": `Bearer ${localStorage.getItem("ax_admin_token")}`
});

const getJsonAuthHeader = () => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${localStorage.getItem("ax_admin_token")}`
});

// Clean, reusable Eye Toggle Icon Component
const EyeToggle = ({ isVisible, toggleFunc }) => (
  <button
    type="button"
    className="eye-toggle-btn"
    onClick={() => toggleFunc(!isVisible)}
    title={isVisible ? "Hide" : "Show"}
  >
    {isVisible ? (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    ) : (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
        <line x1="1" y1="1" x2="23" y2="23"></line>
      </svg>
    )}
  </button>
);

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    getSavedAdminState("ax_admin_auth", false)
  );

  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  
  // Visibility States for Inputs
  const [showUsername, setShowUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState(() =>
    getSavedAdminState("ax_admin_tab", "inventory")
  );

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [notification, setNotification] = useState({
    message: "", type: "", visible: false,
  });

  // --- TRUE BACKEND PAGINATION STATES ---
  const [inventory, setInventory] = useState([]);
  const [inventoryOffset, setInventoryOffset] = useState(0);
  const [hasMoreInventory, setHasMoreInventory] = useState(true);
  const [isFetchingInventory, setIsFetchingInventory] = useState(false);

  const [orders, setOrders] = useState([]);
  const [orderOffset, setOrderOffset] = useState(0);
  const [hasMoreOrders, setHasMoreOrders] = useState(true);
  const [isFetchingOrders, setIsFetchingOrders] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [reviewOffset, setReviewOffset] = useState(0);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);
  const [isFetchingReviews, setIsFetchingReviews] = useState(false);

  // Silent fetch on mount to immediately populate the pending orders badge
  useEffect(() => {
    if (isAuthenticated && orders.length === 0) {
      fetchAdminOrders(0);
    }
  }, [isAuthenticated]);

  // Handle Mobile Screen Resizing
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    if (window.innerWidth <= 768) {
      setIsSidebarOpen(false);
    }
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    localStorage.setItem("ax_admin_auth", JSON.stringify(isAuthenticated));
    localStorage.setItem("ax_admin_tab", JSON.stringify(activeTab));
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("ax_admin_token");
      if (!token) {
        setIsAuthenticated(false);
        setIsCheckingSession(false);
        return;
      }
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/login/verify`, {
          method: "GET", headers: getAuthHeader()
        });
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem("ax_admin_token");
          localStorage.removeItem("ax_admin_auth");
          setIsAuthenticated(false);
        }
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setIsCheckingSession(false);
      }
    };
    verifyToken();
  }, []);

  const [formData, setFormData] = useState({
    product_name: "", product_link: "", product_image: "", category: "Islamic",
    customCategory: "", product_wholesale: "", product_retail: "", product_description: "",
  });

  const [openMenuId, setOpenMenuId] = useState(null);
  const [openInventoryMenuId, setOpenInventoryMenuId] = useState(null);
  const [openStatusMenuId, setOpenStatusMenuId] = useState(null);
  const [openOrderStatusMenuId, setOpenOrderStatusMenuId] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const [productToDrop, setProductToDrop] = useState(null);
  const [orderToDrop, setOrderToDrop] = useState(null);
  const [reviewToDrop, setReviewToDrop] = useState(null);

  const [editingProduct, setEditingProduct] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordStep, setPasswordStep] = useState(1);
  const [authLoading, setAuthLoading] = useState(false);

  const [authData, setAuthData] = useState({
    username: "", oldPassword: "", newPassword: "", confirmPassword: "",
  });

  const showNotification = (message, type = "success") => {
    setNotification({ message, type, visible: true });
    setTimeout(() => setNotification((prev) => ({ ...prev, visible: false })), 3000);
  };

  const fetchAdminInventory = async (currentOffset) => {
    setIsFetchingInventory(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory/admin?limit=10&offset=${currentOffset}`, { headers: getAuthHeader() });
      if (response.ok) {
        const data = await response.json();
        if (data.length < 10) setHasMoreInventory(false);
        const formattedData = data.map((item) => ({
          id: item.product_id, title: item.product_name, category: item.product_category,
          price: item.product_retail, wholesale: item.product_wholesale, link: item.product_link,
          description: item.product_description, img: item.product_image, status: item.product_status,
        }));
        if (currentOffset === 0) setInventory(formattedData);
        else setInventory((prev) => [...prev, ...formattedData]);
      }
    } catch (error) {
      console.error("Failed to fetch admin inventory:", error);
    } finally {
      setIsFetchingInventory(false);
    }
  };

  const fetchAdminOrders = async (currentOffset) => {
    setIsFetchingOrders(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/checkout/admin?limit=10&offset=${currentOffset}`, { headers: getAuthHeader() });
      if (response.ok) {
        const data = await response.json();
        if (data.length < 10) setHasMoreOrders(false);
        const formattedOrders = data.map((order) => ({
          id: order.order_id, customer: order.customer_name, phone: order.customer_number,
          city: order.customer_city, address: order.customer_address, date: order.order_date,
          total: order.customer_bill, status: order.order_status, items: order.items || [],
          review_status: order.review_status || "Not Generated",
          review_link: order.review_token ? `${window.location.origin}/review?token=${order.review_token}` : null,
        }));
        if (currentOffset === 0) setOrders(formattedOrders);
        else setOrders((prev) => [...prev, ...formattedOrders]);
      }
    } catch (error) {
      console.error("Failed to fetch admin orders:", error);
    } finally {
      setIsFetchingOrders(false);
    }
  };

  const fetchAdminReviews = async (currentOffset) => {
    setIsFetchingReviews(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/reviews/admin?limit=6&offset=${currentOffset}`, { headers: getAuthHeader() });
      if (response.ok) {
        const data = await response.json();
        if (data.length < 6) setHasMoreReviews(false);
        const formattedReviews = data.map((r) => {
          const rawStatus = r.status || r.review_status || "Visible";
          const dbStatus = rawStatus.toString().trim().toUpperCase();
          return {
            id: r.review_id || r.id, name: r.name, stars: r.stars,
            description: r.description, status: dbStatus === "HIDDEN" || dbStatus === "HIDE" ? "Hidden" : "Visible", date: r.review_date || r.date,
          };
        });
        if (currentOffset === 0) setReviews(formattedReviews);
        else setReviews((prev) => [...prev, ...formattedReviews]);
      }
    } catch (error) {
      console.error("Failed to fetch admin reviews:", error);
    } finally {
      setIsFetchingReviews(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && activeTab === "inventory") {
      setInventoryOffset(0);
      setHasMoreInventory(true);
      fetchAdminInventory(0);
    }
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    if (isAuthenticated && activeTab === "orders") {
      setOrderOffset(0);
      setHasMoreOrders(true);
      fetchAdminOrders(0);
    }
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    if (isAuthenticated && activeTab === "reviews") {
      setReviewOffset(0);
      setHasMoreReviews(true);
      fetchAdminReviews(0);
    }
  }, [isAuthenticated, activeTab]);

  const handleLoadMoreInventory = () => {
    const nextOffset = inventoryOffset + 10;
    setInventoryOffset(nextOffset);
    fetchAdminInventory(nextOffset);
  };

  const handleLoadMoreOrders = () => {
    const nextOffset = orderOffset + 10;
    setOrderOffset(nextOffset);
    fetchAdminOrders(nextOffset);
  };

  const handleLoadMoreReviews = () => {
    const nextOffset = reviewOffset + 6;
    setReviewOffset(nextOffset);
    fetchAdminReviews(nextOffset);
  };

  const pendingOrdersCount = orders.filter((order) => order.status && order.status.toLowerCase() === "pending").length;

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");
    try {
      const loginFormData = new URLSearchParams();
      loginFormData.append("username", loginData.username);
      loginFormData.append("password", loginData.password);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/login/`, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: loginFormData,
      });
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem("ax_admin_token", data.access_token);
        showNotification("Login Successful!", "success");
        setIsAuthenticated(true);
      } else {
        setLoginError("Invalid Username or Password.");
      }
    } catch (error) {
      console.error("Login Error:", error);
      setLoginError("Server offline or connection error.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem("ax_admin_auth");
    localStorage.removeItem("ax_admin_token");
  };

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleAuthChange = (e) => setAuthData({ ...authData, [e.target.name]: e.target.value });

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const finalCategory = formData.category === "Other" ? formData.customCategory : formData.category;

    const newProductPayload = {
      product_name: formData.product_name, product_description: formData.product_description,
      product_wholesale: Number(formData.product_wholesale), product_retail: Number(formData.product_retail),
      product_image: formData.product_image, product_category: finalCategory, product_link: formData.product_link || null,
    };

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory/`, {
        method: "POST", headers: getJsonAuthHeader(), body: JSON.stringify(newProductPayload),
      });
      if (!response.ok) throw new Error("Failed to add product");
      const savedProduct = await response.json();
      showNotification("Product published successfully!");
      setInventory([
        {
          id: savedProduct.product_id || Math.floor(Math.random() * 1000), title: formData.product_name,
          category: finalCategory, price: formData.product_retail, wholesale: formData.product_wholesale,
          link: formData.product_link, description: formData.product_description, img: formData.product_image, status: "Active",
        },
        ...inventory,
      ]);
      setFormData({ product_name: "", product_link: "", product_image: "", category: "Islamic", customCategory: "", product_wholesale: "", product_retail: "", product_description: "" });
      setIsAddingProduct(false);
    } catch (error) {
      console.error("Error adding product:", error);
      showNotification("Database error. Please check your FastAPI connection.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDropProduct = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory/${productToDrop.id}`, { method: "DELETE", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to drop product");

      setInventory(inventory.filter((item) => item.id !== productToDrop.id));
      showNotification("Product deleted successfully!");
      setProductToDrop(null);
    } catch (error) {
      console.error("Delete Error:", error);
      showNotification("Failed to delete product from database.", "error");
    }
  };

  const handleEditProductSubmit = async (e) => {
    e.preventDefault();
    const updatePayload = {
      product_name: editingProduct.title, product_link: editingProduct.link || null, product_image: editingProduct.img,
      product_category: editingProduct.category, product_wholesale: Number(editingProduct.wholesale),
      product_retail: Number(editingProduct.price), product_description: editingProduct.description,
    };
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory/${editingProduct.id}`, {
        method: "PUT", headers: getJsonAuthHeader(), body: JSON.stringify(updatePayload),
      });
      if (!response.ok) throw new Error("Failed to update product");

      setInventory(inventory.map((p) => (p.id === editingProduct.id ? editingProduct : p)));
      showNotification("Product updated successfully!");
      setEditingProduct(null);
    } catch (error) {
      console.error("Edit Update Error:", error);
      showNotification("Failed to update product in database.", "error");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    const previousInventory = [...inventory];
    setInventory(inventory.map((item) => item.id === id ? { ...item, status: newStatus } : item));
    setOpenStatusMenuId(null);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/inventory/${id}/status?new_status=${newStatus}`, { method: "PATCH", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to update status in the database");
      showNotification(`Status updated to ${newStatus}`);
    } catch (error) {
      console.error("Status Update Error:", error);
      showNotification("Network error: Could not update the database. Reverting change.", "error");
      setInventory(previousInventory);
    }
  };

  const handleEditOrderSubmit = async (e) => {
    e.preventDefault();
    const updatePayload = {
      customer_name: editingOrder.customer, customer_number: editingOrder.phone,
      customer_city: editingOrder.city, customer_address: editingOrder.address,
    };
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/checkout/${editingOrder.id}`, {
        method: "PUT", headers: getJsonAuthHeader(), body: JSON.stringify(updatePayload),
      });
      if (!response.ok) throw new Error("Failed to update order");

      setOrders(orders.map((o) => (o.id === editingOrder.id ? editingOrder : o)));
      showNotification("Order updated successfully!");
      setEditingOrder(null);
    } catch (error) {
      console.error("Edit Order Error:", error);
      showNotification("Failed to update order in database.", "error");
    }
  };

  const confirmDropOrder = async () => {
    if (!orderToDrop) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/checkout/${orderToDrop.id}`, { method: "DELETE", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to delete order");

      setOrders(orders.filter((order) => order.id !== orderToDrop.id));
      showNotification("Order permanently deleted!");
      setOrderToDrop(null);
    } catch (error) {
      console.error("Delete Order Error:", error);
      showNotification("Failed to delete order from database.", "error");
    }
  };

  const handleOrderStatusChange = async (id, newStatus) => {
    const previousOrders = [...orders];
    setOpenOrderStatusMenuId(null);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/checkout/${id}/status?new_status=${newStatus}`, { method: "PATCH", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to update order status in the database");

      const responseData = await response.json();
      const newReviewLink = responseData.review_token ? `${window.location.origin}/review?token=${responseData.review_token}` : orders.find((o) => o.id === id)?.review_link;
      setOrders(orders.map((order) => order.id === id ? { ...order, status: newStatus, review_link: newReviewLink, review_status: newStatus === "Delivered" ? "PENDING" : order.review_status } : order));
      showNotification(`Order #${id} marked as ${newStatus}`);
    } catch (error) {
      console.error("Order Status Update Error:", error);
      showNotification("Database error: Could not update status. Reverting.", "error");
      setOrders(previousOrders);
    }
  };

  const handleReviewStatusToggle = async (id, currentStatus) => {
    const newStatus = currentStatus === "Visible" ? "Hidden" : "Visible";
    const previousReviews = [...reviews];

    setReviews(reviews.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/reviews/${id}/status?new_status=${newStatus}`, { method: "PATCH", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to update review status");
      showNotification(`Review #${id} is now ${newStatus}`);
    } catch (error) {
      console.error("Status Update Error:", error);
      showNotification("Failed to update database. Reverting.", "error");
      setReviews(previousReviews);
    }
  };

  const confirmDropReview = async () => {
    if (!reviewToDrop) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/reviews/${reviewToDrop.id}`, { method: "DELETE", headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to delete review");

      setReviews(reviews.filter((r) => r.id !== reviewToDrop.id));
      showNotification("Review permanently deleted.");
      setReviewToDrop(null);
    } catch (error) {
      console.error("Delete Error:", error);
      showNotification("Failed to delete review from database.", "error");
    }
  };

  const saveNewPassword = async (e) => {
    e.preventDefault();
    if (authData.newPassword !== authData.confirmPassword) {
      showNotification("New passwords do not match!", "error");
      return;
    }
    setAuthLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/login/change-password`, {
        method: "PUT", headers: getJsonAuthHeader(), body: JSON.stringify({ old_password: authData.oldPassword, new_password: authData.newPassword })
      });
      if (!response.ok) throw new Error("Update Failed");

      showNotification("Credentials updated successfully!", "success");
      setIsPasswordModalOpen(false);
      setPasswordStep(1);
      setAuthData({ username: "", oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      console.error("Password Update Error:", error);
      showNotification("Failed to update password. Check old credentials.", "error");
    } finally {
      setAuthLoading(false);
    }
  };

  const closeAllMenus = () => {
    if (openMenuId) setOpenMenuId(null);
    if (openInventoryMenuId) setOpenInventoryMenuId(null);
    if (openStatusMenuId) setOpenStatusMenuId(null);
    if (openOrderStatusMenuId) setOpenOrderStatusMenuId(null);
  };

  const sendWhatsAppInvoice = (order) => {
    const itemsList = order.items.map((i) => `▪ ${i.qty || 1}x ${i.product_name} - Rs. ${i.product_retail}`).join("\n");
    const text = `*AXIOMS STORE - ORDER INVOICE* 🧾\n\n*Order ID:* #${order.id}\n*Customer:* ${order.customer}\n*Phone:* ${order.phone}\n*Address:* ${order.city}, ${order.address}\n\n*ITEMS ORDERED:*\n${itemsList}\n\n*TOTAL BILL:* Rs. ${order.total} (Cash on Delivery)\n\nThank you for shopping with us! ✨`;
    const cleanPhone = order.phone.replace(/\D/g, "");
    const finalPhone = cleanPhone.startsWith("0") ? "92" + cleanPhone.slice(1) : cleanPhone;
    window.open(`https://wa.me/${finalPhone}?text=${encodeURIComponent(text)}`, "_blank");
  };

  if (isCheckingSession) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center", background: "#0f172a", color: "white", flexDirection: "column", gap: "1rem" }}>
         <div className="brand-logo" style={{ animation: "pulse 1.5s infinite" }}>A</div>
         <h3 style={{color: '#94a3b8', letterSpacing: '1px'}}>Verifying Secure Session...</h3>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="login-gateway fade-in">
        <div className="login-box slide-down">
          <div className="login-header">
            <div className="brand-logo" style={{ margin: "0 auto 1rem auto" }}>A</div>
            <h2>Axioms Admin Portal</h2>
            <p>Please log in to manage your store.</p>
          </div>
          <form onSubmit={handleLoginSubmit} className="modern-admin-form">
            <div className="form-group">
              <label>Admin Username</label>
              <div className="password-input-wrapper">
                <input 
                  type={showUsername ? "text" : "password"} 
                  value={loginData.username} 
                  onChange={(e) => setLoginData({ ...loginData, username: e.target.value })} 
                  required 
                  autoFocus 
                />
                <EyeToggle isVisible={showUsername} toggleFunc={setShowUsername} />
              </div>
            </div>
            <div className="form-group">
              <label>Password</label>
              <div className="password-input-wrapper">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={loginData.password} 
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} 
                  required 
                />
                <EyeToggle isVisible={showPassword} toggleFunc={setShowPassword} />
              </div>
            </div>
            {loginError && <div style={{ color: "#dc2626", fontSize: "0.85rem", marginTop: "-0.5rem", fontWeight: "600", textAlign: "center" }}>{loginError}</div>}
            <button type="submit" className={`premium-publish-btn ${isLoggingIn ? "loading" : ""}`} style={{ width: "100%", marginTop: "0.5rem", justifyContent: "center" }}>
              {isLoggingIn ? "Authenticating..." : "Secure Login"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout" onClick={closeAllMenus}>
      {notification.visible && (
        <div className={`toast-notification notification-${notification.type}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            {notification.type === "error" ? <circle cx="12" cy="12" r="10"></circle> : <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>}
            {notification.type === "error" ? <line x1="15" y1="9" x2="9" y2="15"></line> : <polyline points="22 4 12 14.01 9 11.01"></polyline>}
            {notification.type === "error" && <line x1="9" y1="9" x2="15" y2="15"></line>}
          </svg>
          {notification.message}
        </div>
      )}

      {/* MOBILE OVERLAY FOR SIDEBAR */}
      {isMobile && isSidebarOpen && (
        <div 
          className="sidebar-overlay fade-in" 
          onClick={(e) => { e.stopPropagation(); setIsSidebarOpen(false); }}
          style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(15, 23, 42, 0.6)", zIndex: 999, backdropFilter: "blur(4px)" }}
        ></div>
      )}

      <aside className={`admin-sidebar ${!isSidebarOpen ? "collapsed" : ""}`}>
        <div>
          <div className="admin-brand"><div className="brand-logo">A</div><h2>Axioms <span>Admin</span></h2></div>
          <nav className="admin-nav">
            <button className={`nav-item ${activeTab === "inventory" ? "active" : ""}`} onClick={() => handleTabClick("inventory")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>Inventory</button>
<button className={`nav-item ${activeTab === "orders" ? "active" : ""}`} onClick={() => handleTabClick("orders")}>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="21" r="1"></circle>
    <circle cx="20" cy="21" r="1"></circle>
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
  </svg>
  Orders
  {pendingOrdersCount > 0 && (
    <span className="sidebar-badge">{pendingOrdersCount}</span>
  )}
</button>
            <button className={`nav-item ${activeTab === "reviews" ? "active" : ""}`} onClick={() => handleTabClick("reviews")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>Reviews</button>
          </nav>
        </div>
        <div className="admin-footer-nav">
          <button className="nav-item security-btn" onClick={() => setIsPasswordModalOpen(true)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>Change Password</button>
          <button className="nav-item logout-btn" onClick={handleLogout}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>Log Out</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button className="hamburger-btn" onClick={(e) => { e.stopPropagation(); setIsSidebarOpen(!isSidebarOpen); }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <div className="header-search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input type="text" placeholder="Search products or order IDs..." />
            </div>
          </div>
          <div className="admin-user-profile"><div className="avatar-admin">HW</div></div>
        </header>

        <div className="admin-content-area fade-in-up">
          {activeTab === "inventory" && (
            <>
              <div className="page-header">
                <div><h1 className="page-title">Inventory Management</h1><p className="page-subtitle">Manage your products and pricing.</p></div>
                <button className="premium-add-btn" onClick={() => setIsAddingProduct(!isAddingProduct)}>{isAddingProduct ? "Cancel" : "+ Add New Product"}</button>
              </div>
              {isAddingProduct && (
                <div className="admin-card form-card slide-down">
                  <h3>Import Product to Database</h3>
                  <form onSubmit={handleAddProduct} className="modern-admin-form">
                    <div className="form-row">
                      <div className="form-group"><label>Product Name</label><input type="text" name="product_name" value={formData.product_name} onChange={handleInputChange} required /></div>
                      <div className="form-group"><label>Supplier Link</label><input type="url" name="product_link" value={formData.product_link} onChange={handleInputChange} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>Product Images (Paste ImgBB links separated by commas)</label><textarea name="product_image" value={formData.product_image} onChange={handleInputChange} rows="3" placeholder="https://i.ibb.co/img1.jpg, https://i.ibb.co/img2.jpg" required></textarea></div>
                      <div className="form-group">
                        <label>Category</label>
                        <div className="custom-select-wrapper">
                          <select name="category" value={formData.category} onChange={handleInputChange} className="custom-select">
                            <option value="Islamic">Islamic</option><option value="Motivational">Motivational</option><option value="Pictorial">Pictorial</option><option value="Other">Other (Create New)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    {formData.category === "Other" && (
                      <div className="form-group fade-in-up"><label className="text-primary">Specify New Category</label><input type="text" name="customCategory" value={formData.customCategory} onChange={handleInputChange} required autoFocus /></div>
                    )}
                    <div className="form-row">
                      <div className="form-group"><label>Wholesale Cost (Rs.)</label><input type="number" name="product_wholesale" value={formData.product_wholesale} onChange={handleInputChange} required /></div>
                      <div className="form-group"><label>Retail Price (Rs.)</label><input type="number" name="product_retail" value={formData.product_retail} onChange={handleInputChange} required /></div>
                    </div>
                    <div className="form-group"><label>Product Description</label><textarea name="product_description" value={formData.product_description} onChange={handleInputChange} rows="3" required></textarea></div>
                    <div className="form-actions">
                      <button type="submit" className={`premium-publish-btn ${isSubmitting ? "loading" : ""}`} disabled={isSubmitting}>{isSubmitting ? "Publishing..." : "Publish Product"}</button>
                    </div>
                  </form>
                </div>
              )}

              <div className="admin-card table-card">
                <table className="premium-table">
                  <thead><tr><th>Product</th><th>Category</th><th>Retail Price</th><th>Status</th><th style={{ textAlign: "right", paddingRight: "2rem" }}>Actions</th></tr></thead>
                  <tbody>
                    {inventory.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="product-cell">
                            <img src={item.img.split(",")[0]} alt={item.title} className="product-thumbnail" />
                            <div className="product-info"><span className="product-name">{item.title}</span><span className="product-id">ID: #{item.id}</span></div>
                          </div>
                        </td>
                        <td><span className={`cat-pill cat-${item.category.toLowerCase()}`}>{item.category}</span></td>
                        <td className="bold-text">Rs. {item.price}</td>
                        <td>
                          <div className="custom-status-wrapper" style={{ position: "relative", width: "120px" }}>
                            <button className={`status-select ${item.status === "Active" ? "status-active" : "status-inactive"}`} onClick={(e) => { e.stopPropagation(); closeAllMenus(); setOpenStatusMenuId(openStatusMenuId === item.id ? null : item.id); }}>{item.status}</button>
                            {openStatusMenuId === item.id && (
                              <div className="status-custom-menu fade-in-up">
                                <div className="status-option opt-active" onClick={(e) => { e.stopPropagation(); handleStatusChange(item.id, "Active"); }}>Active</div>
                                <div className="status-option opt-inactive" onClick={(e) => { e.stopPropagation(); handleStatusChange(item.id, "Inactive"); }}>Inactive</div>
                              </div>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: "right", position: "relative" }}>
                          <button className="solid-action-btn" onClick={(e) => { e.stopPropagation(); closeAllMenus(); setOpenInventoryMenuId(openInventoryMenuId === item.id ? null : item.id); }}>Manage<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></button>
                          {openInventoryMenuId === item.id && (
                            <div className="action-dropdown fade-in-up">
                              <button onClick={() => { setSelectedProduct(item); setOpenInventoryMenuId(null); }}>Complete Details</button>
                              <button onClick={() => { setEditingProduct({ ...item }); setOpenInventoryMenuId(null); }}>Edit Product</button>
                              <div className="dropdown-divider"></div>
                              <button className="text-danger" onClick={() => { setProductToDrop(item); setOpenInventoryMenuId(null); }}>Drop</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasMoreInventory && inventory.length > 0 && (
                <div style={{ textAlign: "center", margin: "2rem 0" }}>
                  <button onClick={handleLoadMoreInventory} disabled={isFetchingInventory} className="outline-btn" style={{ padding: "10px 24px", fontWeight: "700" }}>
                    {isFetchingInventory ? "Loading..." : "Load More Products"}
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === "orders" && (
            <>
              <div className="page-header"><div><h1 className="page-title">Order Processing</h1><p className="page-subtitle">Manage fulfillment and customer orders.</p></div></div>
              <div className="admin-card table-card">
                <table className="premium-table">
                  <thead><tr><th>Order ID</th><th>Customer Name</th><th>Total Bill</th><th>Status</th><th style={{ textAlign: "right", paddingRight: "2rem" }}>Actions</th></tr></thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="bold-text">{order.id}</td>
                        <td><div className="customer-cell"><span className="cust-name">{order.customer}</span><span className="product-id" style={{ display: "block", fontSize: "0.75rem" }}>{order.date}</span></div></td>
                        <td className="bold-text text-green">Rs. {order.total}</td>
                        <td>
                          {order.status === "Delivered" ? (
                            <button className="solid-action-btn" style={{ backgroundColor: "#16a34a", fontSize: "0.75rem", width: "140px", justifyContent: "center" }} onClick={(e) => { e.stopPropagation(); if (order.review_link) { navigator.clipboard.writeText(order.review_link); showNotification("Review link copied to clipboard!", "success"); } else { showNotification("Link not found for this order.", "error"); } }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: "6px" }}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>Copy Form Link
                            </button>
                          ) : (
                            <div className="custom-status-wrapper" style={{ position: "relative", width: "140px" }}>
                              <button className={`status-select order-status-${order.status.toLowerCase()}`} onClick={(e) => { e.stopPropagation(); closeAllMenus(); setOpenOrderStatusMenuId(openOrderStatusMenuId === order.id ? null : order.id); }}>{order.status}</button>
                              {openOrderStatusMenuId === order.id && (
                                <div className="status-custom-menu fade-in-up">
                                  <div className="status-option opt-pending" onClick={(e) => { e.stopPropagation(); handleOrderStatusChange(order.id, "Pending"); }}>Pending</div>
                                  <div className="status-option opt-confirmed" onClick={(e) => { e.stopPropagation(); handleOrderStatusChange(order.id, "Confirmed"); }}>Confirmed</div>
                                  <div className="status-option opt-shipped" onClick={(e) => { e.stopPropagation(); handleOrderStatusChange(order.id, "Shipped"); }}>Shipped</div>
                                  <div className="status-option opt-delivered" onClick={(e) => { e.stopPropagation(); handleOrderStatusChange(order.id, "Delivered"); }}>Delivered</div>
                                  <div className="status-option opt-cancelled" onClick={(e) => { e.stopPropagation(); handleOrderStatusChange(order.id, "Cancelled"); }}>Cancelled</div>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: "right", position: "relative" }}>
                          <button className="solid-action-btn" onClick={(e) => { e.stopPropagation(); closeAllMenus(); setOpenMenuId(openMenuId === order.id ? null : order.id); }}>Manage<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></button>
                          {openMenuId === order.id && (
                            <div className="action-dropdown fade-in-up">
                              <button onClick={() => { setSelectedOrder(order); setOpenMenuId(null); }}>Complete Details</button>
                              <button onClick={() => { setEditingOrder({ ...order }); setOpenMenuId(null); }}>Edit Order</button>
                              <div className="dropdown-divider"></div>
                              <button className="text-danger" onClick={() => { setOrderToDrop(order); setOpenMenuId(null); }}>Delete</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasMoreOrders && orders.length > 0 && (
                <div style={{ textAlign: "center", margin: "2rem 0" }}>
                  <button onClick={handleLoadMoreOrders} disabled={isFetchingOrders} className="outline-btn" style={{ padding: "10px 24px", fontWeight: "700" }}>
                    {isFetchingOrders ? "Loading..." : "Load More Orders"}
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === "reviews" && (
            <>
              <div className="page-header"><div><h1 className="page-title">Review Moderation</h1><p className="page-subtitle">Manage customer feedback and storefront testimonials.</p></div></div>
              <div className="admin-reviews-grid fade-in-up">
                {reviews.map((review) => (
                  <div key={review.id} className={`admin-review-card ${review.status === "Hidden" ? "review-hidden" : ""}`}>
                    <div className="review-card-header"><span className="review-id-badge">ID: #{review.id}</span><span className={`review-status-pill ${review.status === "Hidden" ? "pill-hidden" : "pill-visible"}`}>{review.status}</span></div>
                    <h3 className="review-customer-name">{review.name}</h3>
                    <div className="review-stars">{"★".repeat(review.stars)}{"☆".repeat(5 - review.stars)}</div>
                    <p className="review-text-content">"{review.description}"</p>
                    <span className="review-date-admin">{review.date}</span>
                    <div className="review-actions-row">
                      <button className="outline-btn" onClick={() => handleReviewStatusToggle(review.id, review.status)}>{review.status === "Hidden" ? "👁 Publish" : "🚫 Hide"}</button>
                      <button className="solid-action-btn bg-danger" onClick={() => setReviewToDrop(review)}>Delete</button>
                    </div>
                  </div>
                ))}
                {reviews.length === 0 && !isFetchingReviews && <p style={{ color: "#64748b" }}>No reviews found in the database.</p>}
              </div>
              {hasMoreReviews && reviews.length > 0 && (
                <div style={{ textAlign: "center", marginTop: "2rem", marginBottom: "2rem" }}><button onClick={handleLoadMoreReviews} disabled={isFetchingReviews} className="outline-btn" style={{ padding: "10px 24px", fontWeight: "700" }}>{isFetchingReviews ? "Loading..." : "Load More Reviews"}</button></div>
              )}
            </>
          )}
        </div>
      </main>

      {invoiceOrder && (
        <div className="modal-overlay fade-in print-area" style={{ zIndex: 100000, overflowY: "auto", display: "block", paddingTop: "2rem" }}>
          <div className="modal-content invoice-modal slide-down" style={{ width: "95%", maxWidth: "750px", background: "#ffffff", padding: "0", borderRadius: "12px", margin: "0 auto 2rem auto", boxShadow: "0 10px 30px rgba(0,0,0,0.2)", position: "relative" }}>
            
            <div className="invoice-inner" style={{ padding: "1.5rem 2rem" }}>
              <div className="invoice-header-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #e2e8f0", paddingBottom: "1rem", marginBottom: "1rem" }}>
                <div className="invoice-brand" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div className="invoice-logo-box" style={{ background: "#0f172a", color: "#d4af37", width: "45px", height: "45px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: "900", borderRadius: "8px" }}>A</div>
                  <div className="invoice-brand-details">
                    <h2 style={{ margin: "0", fontSize: "1.25rem", color: "#0f172a" }}>Axioms Store</h2>
                    <p style={{ margin: "0", color: "#64748b", fontSize: "0.75rem", fontWeight: "700", textTransform: "uppercase" }}>Premium Wall Art</p>
                  </div>
                </div>
                <div className="invoice-meta" style={{ textAlign: "right" }}>
                  <h1 style={{ margin: "0 0 0.25rem 0", color: "#e2e8f0", fontSize: "2rem", textTransform: "uppercase", fontWeight: "900" }}>RECEIPT</h1>
                  <p style={{ margin: "0", color: "#0f172a", fontWeight: "600", fontSize: "0.9rem" }}>Order ID: #{invoiceOrder.id}</p>
                  <p style={{ margin: "0", color: "#64748b", fontSize: "0.85rem" }}>Date: {invoiceOrder.date}</p>
                </div>
              </div>

              <div className="invoice-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
                <div className="invoice-info-block" style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <label style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "#94a3b8", fontWeight: "700", display: "block", marginBottom: "0.5rem" }}>Billed To</label>
                  <p style={{ margin: "0", fontWeight: "600", color: "#1e293b", fontSize: "1rem" }}>{invoiceOrder.customer}</p>
                  <p style={{ margin: "0", color: "#64748b", fontSize: "0.85rem" }}>{invoiceOrder.phone}</p>
                </div>
                <div className="invoice-info-block" style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <label style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "#94a3b8", fontWeight: "700", display: "block", marginBottom: "0.5rem" }}>Destination City</label>
                  <p style={{ margin: "0", fontWeight: "600", color: "#1e293b", fontSize: "1rem" }}>{invoiceOrder.city}</p>
                  <p style={{ margin: "0", color: "#64748b", fontSize: "0.85rem" }}>Pakistan</p>
                </div>
              </div>

              <div className="invoice-table-wrapper" style={{ marginBottom: "1.5rem", borderRadius: "8px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                <table className="invoice-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      <th style={{ textAlign: "left", padding: "0.75rem 1rem", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase" }}>Item</th>
                      <th style={{ textAlign: "center", padding: "0.75rem 1rem", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase" }}>Qty</th>
                      <th style={{ textAlign: "right", padding: "0.75rem 1rem", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase" }}>Price</th>
                      <th style={{ textAlign: "right", padding: "0.75rem 1rem", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase" }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceOrder.items.map((item, idx) => (
                      <tr key={idx} style={{ borderTop: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "0.75rem 1rem", fontWeight: "600", color: "#0f172a", fontSize: "0.85rem" }}>
                          {item.product_name}
                          <span style={{ display: "block", fontWeight: "500", color: "#64748b", fontSize: "0.75rem", marginTop: "0.15rem" }}>ID: #{item.product_id}</span>
                        </td>
                        <td style={{ textAlign: "center", padding: "0.75rem 1rem", fontWeight: "600", color: "#0f172a", fontSize: "0.85rem" }}>{item.qty || 1}</td>
                        <td style={{ textAlign: "right", padding: "0.75rem 1rem", color: "#64748b", fontSize: "0.85rem" }}>Rs. {item.product_retail}</td>
                        <td style={{ textAlign: "right", padding: "0.75rem 1rem", fontWeight: "600", color: "#0f172a", fontSize: "0.85rem" }}>Rs. {(item.qty || 1) * item.product_retail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="invoice-totals-wrapper" style={{ display: "flex", justifyContent: "flex-end" }}>
                <div className="totals-box" style={{ width: "300px", background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", fontSize: "0.85rem", color: "#475569" }}>
                    <span>Subtotal</span><span style={{ fontWeight: "600", color: "#1e293b" }}>Rs. {invoiceOrder.total}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", fontSize: "0.85rem", color: "#475569" }}>
                    <span>Shipping</span><span style={{ fontWeight: "600", color: "#1e293b" }}>Rs. 0</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.25rem", color: "#0f172a", borderTop: "1px dashed #cbd5e1", paddingTop: "0.75rem", marginTop: "0.5rem", fontWeight: "800" }}>
                    <span>Total Due</span><span style={{ color: "#16a34a" }}>Rs. {invoiceOrder.total}</span>
                  </div>
                  <div style={{ textAlign: "right", marginTop: "0.5rem" }}>
                    <span style={{ display: "inline-block", padding: "0.2rem 0.5rem", background: "#e2e8f0", color: "#475569", borderRadius: "4px", fontSize: "0.65rem", fontWeight: "700", textTransform: "uppercase" }}>Cash on Delivery</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="invoice-actions-bar no-print" style={{ background: '#f8fafc', padding: '1rem 2rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', borderBottomLeftRadius: "12px", borderBottomRightRadius: "12px" }}>
              <button className="outline-btn" onClick={() => setInvoiceOrder(null)}>Close</button>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button className="solid-action-btn" style={{ background: "#475569" }} onClick={() => window.print()}>Save PDF</button>
                <button className="premium-publish-btn" style={{ background: "#16a34a", borderColor: "#16a34a" }} onClick={() => sendWhatsAppInvoice(invoiceOrder)}>Send on WhatsApp</button>
              </div>
            </div>

          </div>
        </div>
      )}
      
      {editingProduct && (
        <div className="modal-overlay fade-in" onClick={() => setEditingProduct(null)}>
          <div className="modal-content slide-down form-card" style={{ padding: "2rem", maxWidth: "700px", margin: "2rem", maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ padding: "0 0 1.5rem 0", background: "transparent", borderBottom: "1px solid var(--border-color)", marginBottom: "1.5rem" }}>
              <h2>Edit Product: #{editingProduct.id}</h2><button className="close-modal-btn" onClick={() => setEditingProduct(null)}>✕</button>
            </div>
            <form onSubmit={handleEditProductSubmit} className="modern-admin-form" style={{ overflowY: "auto", paddingRight: "0.5rem" }}>
              <div className="form-row">
                <div className="form-group"><label>Product Name</label><input type="text" value={editingProduct.title} onChange={(e) => setEditingProduct({ ...editingProduct, title: e.target.value }) } required /></div>
                <div className="form-group"><label>Supplier Link</label><input type="url" value={editingProduct.link} onChange={(e) => setEditingProduct({ ...editingProduct, link: e.target.value }) } /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Image URLs (Comma separated)</label><textarea value={editingProduct.img} onChange={(e) => setEditingProduct({ ...editingProduct, img: e.target.value }) } rows="2" required></textarea></div>
                <div className="form-group"><label>Category</label><div className="custom-select-wrapper"><select value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value }) } className="custom-select"><option value="Islamic">Islamic</option><option value="Motivational">Motivational</option><option value="Pictorial">Pictorial</option></select></div></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Wholesale (Rs.)</label><input type="number" value={editingProduct.wholesale} onChange={(e) => setEditingProduct({ ...editingProduct, wholesale: e.target.value }) } required /></div>
                <div className="form-group"><label>Retail Price (Rs.)</label><input type="number" value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value }) } required /></div>
              </div>
              <div className="form-group"><label>Description</label><textarea value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value }) } rows="3" required></textarea></div>
              <div className="form-actions" style={{ paddingTop: "1rem" }}><button className="outline-btn" type="button" onClick={() => setEditingProduct(null)}>Cancel</button><button type="submit" className="premium-publish-btn">Save Changes</button></div>
            </form>
          </div>
        </div>
      )}

      {editingOrder && (
        <div className="modal-overlay fade-in" onClick={() => setEditingOrder(null)}>
          <div className="modal-content slide-down form-card" style={{ padding: "2rem", maxWidth: "600px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ padding: "0 0 1.5rem 0", background: "transparent", borderBottom: "1px solid var(--border-color)", marginBottom: "1.5rem" }}>
              <h2>Edit Order: {editingOrder.id}</h2><button className="close-modal-btn" onClick={() => setEditingOrder(null)}>✕</button>
            </div>
            <form onSubmit={handleEditOrderSubmit} className="modern-admin-form">
              <div className="form-row">
                <div className="form-group"><label>Customer Name</label><input type="text" value={editingOrder.customer} onChange={(e) => setEditingOrder({ ...editingOrder, customer: e.target.value }) } required /></div>
                <div className="form-group"><label>Phone Number</label><input type="text" value={editingOrder.phone} onChange={(e) => setEditingOrder({ ...editingOrder, phone: e.target.value }) } required /></div>
              </div>
              <div className="form-group"><label>City</label><input type="text" value={editingOrder.city} onChange={(e) => setEditingOrder({ ...editingOrder, city: e.target.value }) } required /></div>
              <div className="form-group"><label>Shipping Address</label><textarea value={editingOrder.address} onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value }) } rows="2" required></textarea></div>
              <div className="form-actions"><button className="outline-btn" type="button" onClick={() => setEditingOrder(null)}>Cancel</button><button type="submit" className="premium-publish-btn">Update Order Info</button></div>
            </form>
          </div>
        </div>
      )}

      {productToDrop && (
        <div className="modal-overlay fade-in" onClick={() => setProductToDrop(null)}>
          <div className="modal-content slide-down" style={{ maxWidth: "450px", textAlign: "center", padding: "2rem" }} onClick={(e) => e.stopPropagation()}>
            <div className="warning-icon-wrapper" style={{ background: "#fee2e2", color: "#dc2626", width: "60px", height: "60px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem auto" }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>
            <h2 style={{ margin: "0 0 0.5rem 0" }}>Drop Product?</h2><p style={{ color: "#64748b", marginBottom: "2rem" }}>Are you sure you want to permanently drop <strong>{productToDrop.title}</strong> from your inventory database?</p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}><button className="outline-btn" style={{ flex: 1 }} onClick={() => setProductToDrop(null)}>Cancel</button><button className="solid-action-btn" style={{ flex: 1, background: "#dc2626", justifyContent: "center" }} onClick={confirmDropProduct}>Yes, Drop It</button></div>
          </div>
        </div>
      )}

      {orderToDrop && (
        <div className="modal-overlay fade-in" onClick={() => setOrderToDrop(null)}>
          <div className="modal-content slide-down" style={{ maxWidth: "450px", textAlign: "center", padding: "2rem" }} onClick={(e) => e.stopPropagation()}>
            <div className="warning-icon-wrapper" style={{ background: "#fee2e2", color: "#dc2626", width: "60px", height: "60px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem auto" }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>
            <h2 style={{ margin: "0 0 0.5rem 0" }}>Delete Order?</h2><p style={{ color: "#64748b", marginBottom: "2rem" }}>Are you sure you want to delete order <strong>{orderToDrop.id}</strong>? This action cannot be undone.</p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}><button className="outline-btn" style={{ flex: 1 }} onClick={() => setOrderToDrop(null)}>Cancel</button><button className="solid-action-btn" style={{ flex: 1, background: "#dc2626", justifyContent: "center" }} onClick={confirmDropOrder}>Yes, Delete It</button></div>
          </div>
        </div>
      )}

      {reviewToDrop && (
        <div className="modal-overlay fade-in" onClick={() => setReviewToDrop(null)}>
          <div className="modal-content slide-down" style={{ maxWidth: "450px", textAlign: "center", padding: "2rem" }} onClick={(e) => e.stopPropagation()}>
            <div className="warning-icon-wrapper" style={{ background: "#fee2e2", color: "#dc2626", width: "60px", height: "60px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem auto" }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>
            <h2 style={{ margin: "0 0 0.5rem 0" }}>Delete Review?</h2><p style={{ color: "#64748b", marginBottom: "2rem" }}>Are you sure you want to permanently delete this review from <strong>{reviewToDrop.name}</strong>? This action cannot be undone.</p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}><button className="outline-btn" style={{ flex: 1 }} onClick={() => setReviewToDrop(null)}>Cancel</button><button className="solid-action-btn" style={{ flex: 1, background: "#dc2626", justifyContent: "center" }} onClick={confirmDropReview}>Yes, Delete It</button></div>
          </div>
        </div>
      )}

      {isPasswordModalOpen && (
        <div className="modal-overlay fade-in" onClick={() => { setIsPasswordModalOpen(false); setAuthData({ username: "", oldPassword: "", newPassword: "", confirmPassword: "" }); }}>
          <div className="modal-content slide-down" style={{ maxWidth: "500px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ paddingBottom: "1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1.5rem" }}>
              <h2>Security Settings</h2><button className="close-modal-btn" onClick={() => { setIsPasswordModalOpen(false); setAuthData({ username: "", oldPassword: "", newPassword: "", confirmPassword: "" }); }}>✕</button>
            </div>
            <div className="modal-body">
                <form onSubmit={saveNewPassword} className="modern-admin-form" style={{ gap: "1.2rem" }}>
                  <p style={{ margin: "0 0 1rem 0", color: "var(--text-muted)", fontSize: "0.9rem" }}>Update your admin portal password. You must verify your current password to make changes.</p>
                  
                  <div className="form-group">
                    <label>Current Password</label>
                    <div className="password-input-wrapper">
                      <input 
                        type={showOldPassword ? "text" : "password"} 
                        name="oldPassword" 
                        value={authData.oldPassword} 
                        onChange={handleAuthChange} 
                        required 
                        autoFocus 
                      />
                      <EyeToggle isVisible={showOldPassword} toggleFunc={setShowOldPassword} />
                    </div>
                  </div>

                  <div style={{ height: "1px", background: "var(--border-color)", margin: "1rem 0" }}></div>
                  
                  <div className="form-group">
                    <label>New Password</label>
                    <div className="password-input-wrapper">
                      <input 
                        type={showNewPassword ? "text" : "password"} 
                        name="newPassword" 
                        value={authData.newPassword} 
                        onChange={handleAuthChange} 
                        required 
                      />
                      <EyeToggle isVisible={showNewPassword} toggleFunc={setShowNewPassword} />
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label>Confirm New Password</label>
                    <div className="password-input-wrapper">
                      <input 
                        type={showConfirmPassword ? "text" : "password"} 
                        name="confirmPassword" 
                        value={authData.confirmPassword} 
                        onChange={handleAuthChange} 
                        required 
                      />
                      <EyeToggle isVisible={showConfirmPassword} toggleFunc={setShowConfirmPassword} />
                    </div>
                  </div>

                  <div className="form-actions" style={{ marginTop: "1.5rem", display: "flex", gap: "1rem" }}><button type="button" className="outline-btn" style={{ flex: 1 }} onClick={() => { setIsPasswordModalOpen(false); setAuthData({ username: "", oldPassword: "", newPassword: "", confirmPassword: "" }); }}>Cancel</button><button type="submit" className={`premium-publish-btn ${authLoading ? "loading" : ""}`} style={{ flex: 1, justifyContent: "center" }} disabled={authLoading}>{authLoading ? "Updating..." : "Update Password"}</button></div>
                </form>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="modal-overlay fade-in" onClick={() => setSelectedProduct(null)}>
          <div className="modal-content slide-down" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2>Product Details: #{selectedProduct.id}</h2><button className="close-modal-btn" onClick={() => setSelectedProduct(null)}>✕</button></div>
            <div className="modal-body">
              <div className="detail-section">
                <h4>Core Information</h4>
                <div className="detail-grid">
                  <div className="data-point"><label>Product Name</label><span>{selectedProduct.title}</span></div>
                  <div className="data-point"><label>Category</label><span className={`cat-pill cat-${selectedProduct.category.toLowerCase()}`} style={{ width: "fit-content" }}>{selectedProduct.category}</span></div>
                  <div className="data-point" style={{ gridColumn: "span 2" }}><label>Status</label><span className={`status-select ${selectedProduct.status === "Active" ? "status-active" : "status-inactive"}`} style={{ display: "inline-block", padding: "0.4rem 0.8rem", border: "none", cursor: "default" }}>{selectedProduct.status}</span></div>
                </div>
              </div>
              <div className="detail-section">
                <h4>Supplier Data</h4>
                <div className="detail-grid">
                  <div className="data-point"><label>Wholesale Cost</label><span className="bold-text text-danger">Rs. {selectedProduct.wholesale || 0}</span></div>
                  <div className="data-point"><label>Retail Price</label><span className="bold-text text-green">Rs. {selectedProduct.price}</span></div>
                  <div className="data-point"><label>Est. Profit Margin</label><span className="bold-text">Rs. {selectedProduct.price - (selectedProduct.wholesale || 0)}</span></div>
                  <div className="data-point" style={{ gridColumn: "span 2" }}>
                    <label>HHC Supplier Link</label>
                    {selectedProduct.link ? (<a href={selectedProduct.link} target="_blank" rel="noreferrer" className="source-link-btn">Product Source Link<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2-2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></a>) : (<span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>No supplier link provided</span>)}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions"><button className="outline-btn" onClick={() => setSelectedProduct(null)}>Close</button><button className="solid-action-btn" onClick={() => { setEditingProduct(selectedProduct); setSelectedProduct(null); }}>Edit Product</button></div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="modal-overlay fade-in" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content slide-down" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2>Order Details: {selectedOrder.id}</h2><button className="close-modal-btn" onClick={() => setSelectedOrder(null)}>✕</button></div>
            <div className="modal-body">
              <div className="detail-section">
                <h4>Customer & Shipping</h4>
                <div className="detail-grid">
                  <div className="data-point"><label>Name</label><span>{selectedOrder.customer}</span></div>
                  <div className="data-point"><label>Phone</label><span>{selectedOrder.phone}</span></div>
                  <div className="data-point"><label>City</label><span>{selectedOrder.city}</span></div>
                  <div className="data-point" style={{ gridColumn: "span 2" }}><label>Full Address</label><span>{selectedOrder.address}</span></div>
                  <div className="data-point" style={{ gridColumn: "span 2" }}><label>Review Form Status</label><span className={`bold-text ${selectedOrder.review_status === "COMPLETED" ? "text-green" : selectedOrder.review_status === "PENDING" ? "text-primary" : "text-muted"}`}>{selectedOrder.review_status || "Not Generated"}</span></div>
                </div>
              </div>

              <div className="detail-section">
                <h4>Items Ordered</h4>
                <ul className="order-items-list" style={{ display: "flex", flexDirection: "column", gap: "0.8rem", padding: 0, margin: 0, listStyle: "none" }}>
                  {selectedOrder.items.map((item, idx) => (
                    <li key={idx} style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", gap: "1rem", alignItems: "center" }}>
                      {item.product_image ? (<img src={item.product_image.split(",")[0]} alt={item.product_name} style={{ width: "65px", height: "65px", objectFit: "cover", borderRadius: "6px", border: "1px solid #cbd5e1" }} />) : (<div style={{ width: "65px", height: "65px", background: "#e2e8f0", borderRadius: "6px" }}></div>)}
                      <div style={{ flex: 1 }}><div style={{ fontWeight: "600", color: "var(--text-main)", marginBottom: "0.25rem", lineHeight: "1.3" }}>{item.qty || 1}x {item.product_name}</div><div style={{ fontSize: "0.85rem", color: "#64748b" }}>Product ID: #{item.product_id}</div></div>
                      <div style={{ textAlign: "right", minWidth: "120px" }}>
                        <div className="bold-text" style={{ marginBottom: "0.5rem" }}>Rs. {item.product_retail}</div>
                        {item.product_link && (<a href={item.product_link} target="_blank" rel="noreferrer" className="source-link-btn" style={{ padding: "0.4rem 0.8rem", fontSize: "0.8rem" }}>Product Source Link<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></a>)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="modal-footer-totals">
                <div className="total-row"><span>Payment Method</span><span>Cash on Delivery</span></div>
                <div className="total-row grand"><span>Total Bill</span><span className="text-primary">Rs. {selectedOrder.total}</span></div>
              </div>
            </div>
            <div className="modal-actions" style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
              <button className="premium-publish-btn" style={{ background: "#2563eb", borderColor: "#2563eb" }} onClick={() => { setInvoiceOrder(selectedOrder); setSelectedOrder(null); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: "0.5rem" }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>Generate Invoice</button>
              <div style={{ display: "flex", gap: "1rem" }}><button className="outline-btn" onClick={() => setSelectedOrder(null)}>Close</button><button className="solid-action-btn" onClick={() => { setEditingOrder(selectedOrder); setSelectedOrder(null); }}>Edit Order</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
