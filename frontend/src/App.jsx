import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

import PublicLayout from "./layouts/PublicLayout";
import AuthLayout from "./layouts/AuthLayout";

import Home from "./pages/home";
import About from "./pages/About";
import MfpPages from "./pages/MfpPages";
import ProductDetails from "./pages/ProductDetails";
import Producers from "./pages/Producers";
import AdminDashboard from "./dashboards/AdminDashboard";
import ArticianDashboard from "./dashboards/ArticianDashboard";
import InventoryDashboard from "./dashboards/InventoryDashboard";
import ShgDashboard from "./dashboards/ShgDashboard";
import UserDashboard from "./dashboards/UserDashboard";

import Login from "./auth/user/pages/login";
import AdminLogin from "./auth/admin/pages/Login";
import Register from "./auth/user/pages/Register";
import UserRegister from "./auth/user/pages/UserRegister";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/mfp" element={<MfpPages />} />
          <Route
            path="/products/:productId"
            element={<ProductDetails />}
          />
          <Route path="/about" element={<About />} />
          <Route path="/producers" element={<Producers />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<UserRegister />} />
          <Route path="/register/other" element={<Register />} />
        </Route>

        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/artisan" element={<ArticianDashboard />} />
        <Route path="/inventory" element={<InventoryDashboard />} />
        <Route path="/shg" element={<ShgDashboard />} />
        <Route path="/user" element={<UserDashboard />} />

        {/* Redirect old product URL */}
        <Route
          path="/products"
          element={<Navigate to="/#products" replace />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}

export default App;