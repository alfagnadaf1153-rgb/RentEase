
import React, { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useNavigate } from "react-router-dom";

function TenantDashboard() {
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState([]);
  const [agreements, setAgreements] = useState([]);

  const [loading, setLoading] = useState(true);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [agreementsLoading, setAgreementsLoading] = useState(true);

  const [requesting, setRequesting] = useState(null);
  const [message, setMessage] = useState("");

  async function fetchProperties() {
    setLoading(true);

    const { data, error } = await supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Error loading properties: " + error.message);
    } else {
      setProperties(data || []);
    }

    setLoading(false);
  }

  async function fetchRequests() {
    setRequestsLoading(true);

    const { data, error } = await supabase
      .from("rental_requests")
      .select(`
        id,
        property_id,
        status,
        created_at,
        properties (
          property_name,
          property_type,
          address,
          city,
          monthly_rent,
          bedrooms
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Error loading rental requests: " + error.message);
      setRequests([]);
    } else {
      setRequests(data || []);
    }

    setRequestsLoading(false);
  }

  // Fetch tenant rental agreements
  async function fetchAgreements() {
    setAgreementsLoading(true);

    const { data, error } = await supabase
      .from("agreements")
      .select(`
        id,
        request_id,
        monthly_rent,
        security_deposit,
        start_date,
        end_date,
        agreement_status,
        created_at,
        properties (
          property_name,
          property_type,
          address,
          city
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Error loading agreements: " + error.message);
      setAgreements([]);
    } else {
      setAgreements(data || []);
    }

    setAgreementsLoading(false);
  }

  useEffect(() => {
    fetchProperties();
    fetchRequests();
    fetchAgreements();
  }, []);

  // Send rental request
  async function handleRentalRequest(property) {
    setRequesting(property.id);
    setMessage("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setMessage("Please login again.");
      setRequesting(null);
      return;
    }

    const tenantId = userData.user.id;

    const { data: existingRequest, error: checkError } =
      await supabase
        .from("rental_requests")
        .select("id")
        .eq("property_id", property.id)
        .eq("tenant_id", tenantId)
        .maybeSingle();

    if (checkError) {
      setMessage("Error checking request: " + checkError.message);
      setRequesting(null);
      return;
    }

    if (existingRequest) {
      setMessage("You have already requested this property.");
      setRequesting(null);
      return;
    }

    const { error } = await supabase
      .from("rental_requests")
      .insert([
        {
          property_id: property.id,
          tenant_id: tenantId,
          owner_id: property.owner_id,
        },
      ]);

    if (error) {
      setMessage("Request failed: " + error.message);
    } else {
      setMessage("Rental request sent successfully!");
      await fetchRequests();
    }

    setRequesting(null);
  }

  // Logout
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    navigate("/login");
  }

  // Status styling
  function getStatusClass(status) {
    if (status === "accepted" || status === "active") {
      return "status-accepted";
    }

    if (status === "rejected" || status === "terminated") {
      return "status-rejected";
    }

    return "status-pending";
  }

  // Print or save agreement as PDF
  async function handlePrintAgreement(agreement) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setMessage(
        "Please allow pop-ups in your browser to print the agreement."
      );
      return;
    }

    const { data: userData, error } = await supabase.auth.getUser();

    if (error || !userData.user) {
      printWindow.close();
      setMessage("Please login again.");
      return;
    }

    const tenantName =
      userData.user.user_metadata?.full_name || "Tenant";

    const tenantEmail = userData.user.email || "Not available";

    const property = agreement.properties || {};

    const safe = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const formatDate = (date) =>
      new Date(date + "T00:00:00").toLocaleDateString("en-IN");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Rental Agreement ${safe(agreement.id)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 40px;
            color: #222;
            line-height: 1.6;
          }

          .document {
            max-width: 800px;
            margin: auto;
            border: 2px solid #333;
            padding: 35px;
          }

          h1 {
            text-align: center;
            margin-bottom: 5px;
          }

          .subtitle {
            text-align: center;
            color: #555;
            margin-bottom: 30px;
          }

          h2 {
            border-bottom: 1px solid #ccc;
            padding-bottom: 5px;
            margin-top: 25px;
          }

          .row {
            margin: 12px 0;
          }

          .label {
            font-weight: bold;
          }

          .signatures {
            display: flex;
            justify-content: space-between;
            gap: 40px;
            margin-top: 80px;
          }

          .signature {
            width: 45%;
            border-top: 1px solid #333;
            padding-top: 10px;
          }

          .footer {
            margin-top: 40px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }

          @media print {
            body {
              margin: 0;
            }

            .document {
              border: none;
            }
          }
        </style>
      </head>

      <body>
        <div class="document">

          <h1>RENTAL AGREEMENT</h1>
          <p class="subtitle">RentEase Rental Agreement Management System</p>

          <p>
            Agreement ID:
            <strong>${safe(agreement.id)}</strong>
          </p>

          <h2>Tenant Details</h2>

          <div class="row">
            <span class="label">Tenant Name:</span>
            ${safe(tenantName)}
          </div>

          <div class="row">
            <span class="label">Tenant Email:</span>
            ${safe(tenantEmail)}
          </div>

          <h2>Property Details</h2>

          <div class="row">
            <span class="label">Property Name:</span>
            ${safe(property.property_name)}
          </div>

          <div class="row">
            <span class="label">Property Type:</span>
            ${safe(property.property_type)}
          </div>

          <div class="row">
            <span class="label">Address:</span>
            ${safe(property.address)}
          </div>

          <div class="row">
            <span class="label">City:</span>
            ${safe(property.city)}
          </div>

          <h2>Financial Details</h2>

          <div class="row">
            <span class="label">Monthly Rent:</span>
            ₹${Number(agreement.monthly_rent).toLocaleString("en-IN")}
          </div>

          <div class="row">
            <span class="label">Security Deposit:</span>
            ₹${Number(agreement.security_deposit).toLocaleString("en-IN")}
          </div>

          <h2>Agreement Period</h2>

          <div class="row">
            <span class="label">Start Date:</span>
            ${safe(formatDate(agreement.start_date))}
          </div>

          <div class="row">
            <span class="label">End Date:</span>
            ${safe(formatDate(agreement.end_date))}
          </div>

          <div class="row">
            <span class="label">Agreement Status:</span>
            ${safe(agreement.agreement_status.toUpperCase())}
          </div>

          <h2>Signatures</h2>

          <p>
            Both parties should review the terms and sign this document
            after agreeing to the rental conditions.
          </p>

          <div class="signatures">
            <div class="signature">
              Owner Signature
            </div>

            <div class="signature">
              Tenant Signature
            </div>
          </div>

          <div class="footer">
            Generated through RentEase Rental Agreement Management System.
            <br />
            This is a system-generated document, not a substitute for
            a legally reviewed and properly executed rental agreement.
          </div>

        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  return (
    <div className="dashboard-page">

      <header className="dashboard-header">
        <div>
          <h1>Tenant Dashboard 🏠</h1>
          <p>Find your perfect rental home with RentEase.</p>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <section className="dashboard-welcome">
        <h2>Welcome, Tenant!</h2>
        <p>Explore properties and manage your rental requests.</p>
      </section>

      {message && (
        <p className="property-message">{message}</p>
      )}

      {/* Available Properties */}
      <section className="dashboard-content">
        <h2>Available Properties 🏡</h2>

        {loading ? (
          <p>Loading properties...</p>
        ) : properties.length === 0 ? (
          <p>No properties available yet.</p>
        ) : (
          <div className="tenant-property-list">

            {properties.map((property) => (
              <div className="property-item" key={property.id}>

                <h3>{property.property_name}</h3>

                <p>Type: {property.property_type}</p>

                <p>
                  Address: {property.address}, {property.city}
                </p>

                <p>Bedrooms: {property.bedrooms}</p>

                <p>{property.description}</p>

                <h3>
                  ₹{Number(property.monthly_rent).toLocaleString("en-IN")}
                  {" / month"}
                </h3>

                <button
                  type="button"
                  onClick={() => handleRentalRequest(property)}
                  disabled={requesting === property.id}
                >
                  {requesting === property.id
                    ? "Sending..."
                    : "Request to Rent"}
                </button>

              </div>
            ))}

          </div>
        )}
      </section>

      {/* My Rental Requests */}
      <section className="dashboard-content property-list">
        <h2>My Rental Requests 📩</h2>

        {requestsLoading ? (
          <p>Loading your requests...</p>
        ) : requests.length === 0 ? (
          <p>You haven't sent any rental requests yet.</p>
        ) : (
          requests.map((request) => (
            <div className="property-item" key={request.id}>

              <h3>
                {request.properties?.property_name || "Property"}
              </h3>

              <p>
                Type: {request.properties?.property_type || "Not available"}
              </p>

              <p>
                Location: {request.properties?.city || "Not available"}
              </p>

              <p>
                Bedrooms: {request.properties?.bedrooms ?? "Not available"}
              </p>

              <h3>
                ₹{Number(
                  request.properties?.monthly_rent || 0
                ).toLocaleString("en-IN")}
                {" / month"}
              </h3>

              <p>
                Request Date:{" "}
                {new Date(request.created_at).toLocaleDateString("en-IN")}
              </p>

              <p>
                Request Status:{" "}
                <strong className={getStatusClass(request.status)}>
                  {request.status.toUpperCase()}
                </strong>
              </p>

            </div>
          ))
        )}
      </section>

      {/* My Rental Agreements */}
      <section className="dashboard-content property-list">
        <h2>My Rental Agreements 📄</h2>

        {agreementsLoading ? (
          <p>Loading your agreements...</p>
        ) : agreements.length === 0 ? (
          <p>No rental agreements available yet.</p>
        ) : (
          agreements.map((agreement) => (
            <div className="property-item" key={agreement.id}>

              <h3>
                {agreement.properties?.property_name || "Property"}
              </h3>

              <p>
                Property Type:{" "}
                {agreement.properties?.property_type || "Not available"}
              </p>

              <p>
                Address:{" "}
                {agreement.properties?.address || "Not available"}
              </p>

              <p>
                City:{" "}
                {agreement.properties?.city || "Not available"}
              </p>

              <hr />

              <h3>Agreement Details</h3>

              <p>
                Monthly Rent: ₹
                {Number(agreement.monthly_rent).toLocaleString("en-IN")}
              </p>

              <p>
                Security Deposit: ₹
                {Number(agreement.security_deposit).toLocaleString("en-IN")}
              </p>

              <p>
                Start Date:{" "}
                {new Date(
                  agreement.start_date + "T00:00:00"
                ).toLocaleDateString("en-IN")}
              </p>

              <p>
                End Date:{" "}
                {new Date(
                  agreement.end_date + "T00:00:00"
                ).toLocaleDateString("en-IN")}
              </p>

              <p>
                Agreement Status:{" "}
                <strong className={getStatusClass(agreement.agreement_status)}>
                  {agreement.agreement_status.toUpperCase()}
                </strong>
              </p>

              <p>Agreement ID: {agreement.id}</p>

              <button
                type="button"
                onClick={() => handlePrintAgreement(agreement)}
              >
                🖨️ Print / Download PDF
              </button>

            </div>
          ))
        )}
      </section>

    </div>
  );
}

export default TenantDashboard;





