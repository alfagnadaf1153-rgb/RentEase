
import React from "react";

function Home() {
  return (
    <div className="home-page" id="home">

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">

          <span className="hero-tag">
            SMART RENTAL MANAGEMENT
          </span>

          <h1>
            Manage Your Rental Agreements
            <span> Easily & Securely</span>
          </h1>

          <p>
            RentEase makes property management simple.
            Manage properties, connect with tenants,
            create rental agreements and maintain
            all your rental records in one place.
          </p>

          <div className="hero-buttons">
            <button className="primary-btn">
              Get Started
            </button>

            <button className="secondary-btn">
              Explore Features
            </button>
          </div>

          <div className="hero-stats">
            <div>
              <h3>Easy</h3>
              <p>Property Management</p>
            </div>

            <div>
              <h3>Secure</h3>
              <p>Digital Agreements</p>
            </div>

            <div>
              <h3>Smart</h3>
              <p>Rental Records</p>
            </div>
          </div>

        </div>

        <div className="hero-image">
          <div className="house-card">
            <div className="house-icon">🏡</div>
            <h2>Your Property</h2>
            <p>Manage your rentals smarter.</p>

            <div className="property-info">
              <span>Agreement Status</span>
              <strong>Active</strong>
            </div>

            <div className="property-info">
              <span>Records</span>
              <strong>Organized</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features" id="features">

        <div className="section-heading">
          <span>OUR FEATURES</span>
          <h2>Everything You Need in One Place</h2>
          <p>
            Simplify rental management with our
            powerful digital platform.
          </p>
        </div>

        <div className="feature-container">

          <div className="feature-card">
            <div className="feature-icon">🏠</div>
            <h3>Property Management</h3>
            <p>
              Add, view and manage all your
              rental properties easily.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Tenant Management</h3>
            <p>
              Maintain tenant details and
              organize rental information.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📄</div>
            <h3>Digital Agreements</h3>
            <p>
              Create, manage and access
              rental agreements digitally.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💰</div>
            <h3>Rent Tracking</h3>
            <p>
              Maintain rent payment records
              and track payment status.
            </p>
          </div>

        </div>
      </section>

      {/* About Section */}
      <section className="about" id="about">
        <div>
          <span>ABOUT RENTEASE</span>
          <h2>Making Rental Management Simple</h2>
          <p>
            RentEase is designed to bring property
            owners and tenants together through a
            centralized digital platform. It helps
            manage properties, rental agreements
            and important records efficiently.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact">
        <h2>RentEase</h2>
        <p>
          Simplifying property rentals, one agreement at a time.
        </p>
        <p>© 2026 RentEase. All Rights Reserved.</p>
      </footer>

    </div>
  );
}

export default Home;
