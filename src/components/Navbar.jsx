
import React from "react";
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <span className="logo-icon">🏠</span>
        <span>RentEase</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <a href="/#features">Features</a>
        <a href="/#about">About</a>
        <a href="/#contact">Contact</a>
      </div>

      <div className="nav-buttons">
        <Link to="/login">
          <button className="login-btn">Login</button>
        </Link>

        <Link to="/register">
          <button className="signup-btn">Get Started</button>
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;

