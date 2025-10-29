import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  useParams,
  Navigate,
  useLocation,
} from "react-router-dom";

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import UserProfile from "./pages/UserProfile";
import Items from "./pages/Items";
import ItemDetails from "./pages/ItemDetails";
import Cart from "./pages/Cart";
import AuthForm from "./components/AuthForm";
import Footer from "./components/Footer";
import NavBar from "./components/NavBar";
import OrdersList from "./pages/OrdersList";
import OrderDetails from "./pages/OrderDetails";
import PaymentDetails from "./pages/PaymentDetails";
import PaidOrderDetails from "./pages/PaidOrderDetails";
import NotificationsPage from "./pages/NotificationsPage";
import Support from "./pages/Support";
import Faq from "./pages/Faq";
import EmailUnverified from "./pages/EmailUnverified";

// Admin imports
import AllItems from "./admin/pages/AllItems";
import UpdateItem from "./admin/pages/UpdateItem";
import CreateCoupon from "./admin/pages/CreateCoupon";
import AllOrders from "./admin/pages/AllOrders";
import AllUsers from "./admin/pages/AllUsers";
import Coupons from "./admin/pages/Coupons";
import SupportChat from "./admin/pages/SupportChat";
import AdminOrderDetails from "./admin/pages/AdminOrderDetails";
import AdminUserDetails from "./admin/pages/AdminUserDetails";
import AdminDashboard from "./admin/pages/AdminDashboard";
import { useAuth } from "./hooks/useAuth";

// Guard components
const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
  // Redirect unverified users to /verify, except when already on /verify
  // Treat any non-true value (false/undefined/"false") as unverified
  if (user && user.emailVerified !== true && location.pathname !== '/verify') {
    return <Navigate to="/verify" replace state={{ from: location }} />;
  }
  return children;
};

const AdminRoute = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
  if (!user?.isAdmin) {
    return <Navigate to="/items" replace />;
  }
  return children;
};

export default function App() {
  return (
    <Router>
      <NavBar />
      <div style={{ fontFamily: "sans-serif" }}>
        <Routes>
          {/* Home route */}
          <Route path="/" element={<Home />} />

          {/* Basic routes */}
          
          <Route path="/auth" element={<AuthForm />} />
          <Route path="/faq" element={<Faq />} />

          {/* Protected user routes */}
          <Route
            path="/verify"
            element={<ProtectedRoute><EmailUnverified /></ProtectedRoute>}
          />

          <Route
            path="/profile"
            element={<ProtectedRoute><UserProfile /></ProtectedRoute>}
          />
          <Route path="/items" element={<Items />} />
          <Route path="/items/:id" element={<ItemDetails />} />
          <Route
            path="/cart"
            element={<ProtectedRoute><Cart /></ProtectedRoute>}
          />
          <Route
            path="/orders"
            element={<ProtectedRoute><OrdersList /></ProtectedRoute>}
          />
          <Route
            path="/orders/:id"
            element={<ProtectedRoute><OrderDetails /></ProtectedRoute>}
          />
          <Route
            path="/payment"
            element={<ProtectedRoute><PaymentDetails /></ProtectedRoute>}
          />

          <Route
            path="/orders/details/:id"
            element={<ProtectedRoute><PaidOrderDetails /></ProtectedRoute>}
          />

          <Route
            path="/notifications"
            element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>}
          />

          <Route
            path="/support"
            element={<ProtectedRoute><Support /></ProtectedRoute>}
          />

          {/* example redirect: old route forwarded to / */}
          <Route path="/home" element={<Navigate to="/" replace />} />

          {/* Admin routes */}
          <Route
            path="/admin"
            element={<AdminRoute><AdminDashboard /></AdminRoute>}
          />
          <Route
            path="/admin/items"
            element={<AdminRoute><AllItems /></AdminRoute>}
          />
          <Route
            path="/admin/items/add"
            element={<AdminRoute><UpdateItem /></AdminRoute>}
          />
          <Route
            path="/admin/items/update/:id"
            element={<AdminRoute><UpdateItem /></AdminRoute>}
          />
          
          <Route
            path="/admin/coupons"
            element={<AdminRoute><Coupons /></AdminRoute>}
          />
          <Route
            path="/admin/coupons/create"
            element={<AdminRoute><CreateCoupon /></AdminRoute>}
          />
          <Route
            path="/admin/orders"
            element={<AdminRoute><AllOrders /></AdminRoute>}
          />
          <Route
            path="/admin/orders/:id"
            element={<AdminRoute><AdminOrderDetails /></AdminRoute>}
          />
          <Route
            path="/admin/users"
            element={<AdminRoute><AllUsers /></AdminRoute>}
          />
          <Route
            path="/admin/users/:id"
            element={<AdminRoute><AdminUserDetails /></AdminRoute>}
          />
          <Route
            path="/admin/support/:userId"
            element={<AdminRoute><SupportChat /></AdminRoute>}
          />
        </Routes>
      </div>
      <Footer />
    </Router>
  );
}