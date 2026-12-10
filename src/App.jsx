
import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import "./App.css";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OwnerDashboard from "./pages/OwnerDashboard";
import TenantDashboard from "./pages/TenantDashboard";

import { supabase } from "./services/supabase";

// Protected Route Component
function ProtectedRoute({ allowedRole, children }) {
  const [status, setStatus] = useState("checking");
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const { data: { session }, error } =
        await supabase.auth.getSession();

      if (!active) return;

      if (error || !session) {
        setStatus("unauthenticated");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();

      if (!active) return;

      if (profileError || !profile) {
        setStatus("unauthenticated");
        return;
      }

      setUserRole(profile.role);
      setStatus("authenticated");
    }

    checkUser();

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return <h2>Checking login...</h2>;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (userRole !== allowedRole) {
    if (userRole === "owner") {
      return <Navigate to="/owner-dashboard" replace />;
    }

    if (userRole === "tenant") {
      return <Navigate to="/tenant-dashboard" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/owner-dashboard"
          element={
            <ProtectedRoute allowedRole="owner">
              <OwnerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenant-dashboard"
          element={
            <ProtectedRoute allowedRole="tenant">
              <TenantDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;





