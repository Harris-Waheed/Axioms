import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import CustomerApp from "./customer.jsx";
import AdminDashboard from "./admin.jsx";
import ReviewForm from "./reviewform.jsx";

const rootElement = document.getElementById("root");
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* The main storefront is at the root URL (/) */}
        <Route path="/" element={<CustomerApp />} />
        
        {/* The STEALTH admin portal is hidden at the /axm-locushdq URL */}
        <Route path="/axm-locushdq" element={<AdminDashboard />} />
        
        {/* The review form is accessible via the /review URL */}
        <Route path="/review" element={<ReviewForm />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);