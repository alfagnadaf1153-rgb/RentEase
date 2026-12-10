
import React, { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useNavigate } from "react-router-dom";

function OwnerDashboard() {
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState([]);
  const [agreementRequestIds, setAgreementRequestIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const [activeAgreementRequestId, setActiveAgreementRequestId] =
    useState(null);

  const [agreementForm, setAgreementForm] = useState({
    security_deposit: "0",
    start_date: "",
    end_date: "",
  });

  const initialForm = {
    property_name: "",
    property_type: "Apartment",
    address: "",
    city: "",
    monthly_rent: "",
    bedrooms: "1",
    description: "",
  };

  const [form, setForm] = useState(initialForm);

  // Fetch owner properties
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

  // Fetch rental requests and tenant details
  async function fetchRequests() {
    setRequestsLoading(true);

    const { data, error } = await supabase
      .from("rental_requests")
      .select(`
        id,
        property_id,
        tenant_id,
        status,
        created_at,
        properties (
          property_name,
          city,
          monthly_rent
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Error loading requests: " + error.message);
      setRequests([]);
      setRequestsLoading(false);
      return;
    }

    const requestList = data || [];

    const tenantIds = [
      ...new Set(requestList.map((request) => request.tenant_id)),
    ];

    if (tenantIds.length === 0) {
      setRequests([]);
      setRequestsLoading(false);
      return;
    }

    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone")
      .in("id", tenantIds);

    if (profileError) {
      setMessage("Error loading tenant details: " + profileError.message);
      setRequests([]);
    } else {
      const updatedRequests = requestList.map((request) => ({
        ...request,
        tenant: profiles.find(
          (profile) => profile.id === request.tenant_id
        ),
      }));

      setRequests(updatedRequests);
    }

    setRequestsLoading(false);
  }

  // Fetch already-created agreements
  async function fetchAgreements() {
    const { data, error } = await supabase
      .from("agreements")
      .select("request_id");

    if (error) {
      setMessage("Error loading agreements: " + error.message);
      return;
    }

    setAgreementRequestIds(
      (data || []).map((agreement) => agreement.request_id)
    );
  }

  useEffect(() => {
    fetchProperties();
    fetchRequests();
    fetchAgreements();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  }

  // Add property
  async function handleAddProperty(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setMessage("Please login again.");
      setSaving(false);
      return;
    }

    const propertyData = {
      property_name: form.property_name.trim(),
      property_type: form.property_type,
      address: form.address.trim(),
      city: form.city.trim(),
      monthly_rent: Number(form.monthly_rent),
      bedrooms: Number(form.bedrooms),
      description: form.description.trim(),
      owner_id: userData.user.id,
    };

    const { error } = await supabase
      .from("properties")
      .insert([propertyData]);

    if (error) {
      setMessage("Error adding property: " + error.message);
      setSaving(false);
      return;
    }

    setForm({ ...initialForm });
    await fetchProperties();

    setMessage("Property added successfully!");
    setSaving(false);
  }

  // Edit property
  function handleEditProperty(property) {
    setEditingId(property.id);

    setForm({
      property_name: property.property_name,
      property_type: property.property_type,
      address: property.address,
      city: property.city,
      monthly_rent: String(property.monthly_rent),
      bedrooms: String(property.bedrooms),
      description: property.description || "",
    });

    setMessage("Editing property: " + property.property_name);
  }

  // Update property
  async function handleUpdateProperty(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("properties")
      .update({
        property_name: form.property_name.trim(),
        property_type: form.property_type,
        address: form.address.trim(),
        city: form.city.trim(),
        monthly_rent: Number(form.monthly_rent),
        bedrooms: Number(form.bedrooms),
        description: form.description.trim(),
      })
      .eq("id", editingId);

    if (error) {
      setMessage("Error updating property: " + error.message);
      setSaving(false);
      return;
    }

    setEditingId(null);
    setForm({ ...initialForm });
    await fetchProperties();

    setMessage("Property updated successfully!");
    setSaving(false);
  }

  // Delete property
  async function handleDeleteProperty(propertyId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this property?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("properties")
      .delete()
      .eq("id", propertyId);

    if (error) {
      setMessage("Error deleting property: " + error.message);
      return;
    }

    if (editingId === propertyId) {
      cancelEdit();
    }

    await fetchProperties();
    await fetchRequests();
    await fetchAgreements();

    setMessage("Property deleted successfully!");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...initialForm });
    setMessage("Edit cancelled.");
  }

  // Accept or reject rental request
  async function updateRequestStatus(requestId, newStatus) {
    setMessage("");

    const { error } = await supabase
      .from("rental_requests")
      .update({ status: newStatus })
      .eq("id", requestId);

    if (error) {
      setMessage("Error updating request: " + error.message);
      return;
    }

    setMessage("Request " + newStatus + " successfully!");
    await fetchRequests();
  }

  // Open agreement form
  function openAgreementForm(request) {
    setActiveAgreementRequestId(request.id);

    setAgreementForm({
      security_deposit: "0",
      start_date: "",
      end_date: "",
    });

    setMessage("");
  }

  // Create rental agreement
  async function handleCreateAgreement(event, request) {
    event.preventDefault();

    setMessage("");

    if (request.status !== "accepted") {
      setMessage("Only accepted requests can have agreements.");
      return;
    }

    if (agreementRequestIds.includes(request.id)) {
      setMessage("An agreement already exists for this request.");
      return;
    }

    if (
      !agreementForm.start_date ||
      !agreementForm.end_date
    ) {
      setMessage("Please enter both agreement dates.");
      return;
    }

    if (agreementForm.end_date <= agreementForm.start_date) {
      setMessage("End date must be after start date.");
      return;
    }

    const deposit = Number(agreementForm.security_deposit);

    if (!Number.isFinite(deposit) || deposit < 0) {
      setMessage("Please enter a valid security deposit.");
      return;
    }

    setSaving(true);

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setMessage("Please login again.");
      setSaving(false);
      return;
    }

    const agreementData = {
      request_id: request.id,
      owner_id: userData.user.id,
      tenant_id: request.tenant_id,
      property_id: request.property_id,
      monthly_rent: Number(request.properties?.monthly_rent),
      security_deposit: deposit,
      start_date: agreementForm.start_date,
      end_date: agreementForm.end_date,
      agreement_status: "active",
    };

    const { error } = await supabase
      .from("agreements")
      .insert([agreementData]);

    if (error) {
      setMessage("Error creating agreement: " + error.message);
      setSaving(false);
      return;
    }

    setActiveAgreementRequestId(null);
    await fetchAgreements();

    setMessage("Rental agreement created successfully!");
    setSaving(false);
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

  const totalRent = properties.reduce(
    (total, property) =>
      total + Number(property.monthly_rent || 0),
    0
  );

  return (
    <div className="dashboard-page">

      <header className="dashboard-header">
        <div>
          <h1>Owner Dashboard 🏠</h1>
          <p>Manage your rental properties with RentEase.</p>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <section className="dashboard-welcome">
        <h2>Welcome, Property Owner!</h2>
        <p>Manage properties and tenant requests easily.</p>
      </section>

      <section className="dashboard-stats">
        <div className="stat-card">
          <h3>{properties.length}</h3>
          <p>Total Properties</p>
        </div>

        <div className="stat-card">
          <h3>₹{totalRent.toLocaleString("en-IN")}</h3>
          <p>Total Monthly Rent Listed</p>
        </div>

        <div className="stat-card">
          <h3>{requests.length}</h3>
          <p>Total Rental Requests</p>
        </div>
      </section>

      {/* Add or Edit Property */}
      <section className="dashboard-content">
        <h2>{editingId ? "Edit Property" : "Add New Property"}</h2>

        <form
          className="property-form"
          onSubmit={editingId ? handleUpdateProperty : handleAddProperty}
        >
          <label>Property Name</label>
          <input
            type="text"
            name="property_name"
            value={form.property_name}
            onChange={handleChange}
            placeholder="Example: Green Villa"
            required
          />

          <label>Property Type</label>
          <select
            name="property_type"
            value={form.property_type}
            onChange={handleChange}
          >
            <option value="Apartment">Apartment</option>
            <option value="House">House</option>
            <option value="Villa">Villa</option>
            <option value="PG">PG</option>
            <option value="Commercial">Commercial</option>
          </select>

          <label>Full Address</label>
          <input
            type="text"
            name="address"
            value={form.address}
            onChange={handleChange}
            required
          />

          <label>City</label>
          <input
            type="text"
            name="city"
            value={form.city}
            onChange={handleChange}
            required
          />

          <label>Monthly Rent (₹)</label>
          <input
            type="number"
            name="monthly_rent"
            value={form.monthly_rent}
            onChange={handleChange}
            min="1"
            required
          />

          <label>Number of Bedrooms</label>
          <input
            type="number"
            name="bedrooms"
            value={form.bedrooms}
            onChange={handleChange}
            min="0"
            step="1"
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
              ? "Update Property"
              : "Add Property"}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </form>
      </section>

      {message && (
        <p className="property-message">{message}</p>
      )}

      {/* My Properties */}
      <section className="dashboard-content property-list">
        <h2>My Properties</h2>

        {loading ? (
          <p>Loading properties...</p>
        ) : properties.length === 0 ? (
          <p>No properties added yet.</p>
        ) : (
          properties.map((property) => (
            <div className="property-item" key={property.id}>
              <h3>{property.property_name}</h3>
              <p>{property.property_type} · {property.city}</p>
              <p>{property.address}</p>

              <strong>
                ₹{Number(property.monthly_rent).toLocaleString("en-IN")}
                {" / month"}
              </strong>

              <p>Bedrooms: {property.bedrooms}</p>
              <p>{property.description}</p>

              <div className="property-actions">
                <button
                  type="button"
                  className="edit-btn"
                  onClick={() => handleEditProperty(property)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDeleteProperty(property.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Tenant Requests */}
      <section className="dashboard-content property-list">
        <h2>Tenant Rental Requests 📩</h2>

        {requestsLoading ? (
          <p>Loading rental requests...</p>
        ) : requests.length === 0 ? (
          <p>No rental requests received yet.</p>
        ) : (
          requests.map((request) => (
            <div className="property-item" key={request.id}>
              <h3>
                {request.properties?.property_name || "Property"}
              </h3>

              <p>
                Location: {request.properties?.city || "Not available"}
              </p>

              <p>
                Rent: ₹
                {Number(
                  request.properties?.monthly_rent || 0
                ).toLocaleString("en-IN")}
                {" / month"}
              </p>

              <hr />

              <h3>Tenant Details</h3>

              <p>
                Name: {request.tenant?.full_name || "Not available"}
              </p>

              <p>
                Email: {request.tenant?.email || "Not available"}
              </p>

              <p>
                Phone: {request.tenant?.phone || "Not available"}
              </p>

              <p>
                Status: <strong>{request.status.toUpperCase()}</strong>
              </p>

              {request.status === "pending" && (
                <div className="property-actions">
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() =>
                      updateRequestStatus(request.id, "accepted")
                    }
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() =>
                      updateRequestStatus(request.id, "rejected")
                    }
                  >
                    Reject
                  </button>
                </div>
              )}

              {/* Agreement button for accepted requests */}
              {request.status === "accepted" && (
                <div>
                  {agreementRequestIds.includes(request.id) ? (
                    <p>
                      <strong>Rental Agreement Created ✓</strong>
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => openAgreementForm(request)}
                    >
                      Create Agreement
                    </button>
                  )}

                  {/* Agreement form */}
                  {activeAgreementRequestId === request.id && (
                    <form
                      className="property-form"
                      onSubmit={(event) =>
                        handleCreateAgreement(event, request)
                      }
                    >
                      <h3>Create Rental Agreement</h3>

                      <p>
                        Monthly Rent: ₹
                        {Number(
                          request.properties?.monthly_rent || 0
                        ).toLocaleString("en-IN")}
                      </p>

                      <label>Security Deposit (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={agreementForm.security_deposit}
                        onChange={(event) =>
                          setAgreementForm({
                            ...agreementForm,
                            security_deposit: event.target.value,
                          })
                        }
                        required
                      />

                      <label>Agreement Start Date</label>
                      <input
                        type="date"
                        value={agreementForm.start_date}
                        onChange={(event) =>
                          setAgreementForm({
                            ...agreementForm,
                            start_date: event.target.value,
                          })
                        }
                        required
                      />

                      <label>Agreement End Date</label>
                      <input
                        type="date"
                        min={
                          agreementForm.start_date
                            ? agreementForm.start_date
                            : undefined
                        }
                        value={agreementForm.end_date}
                        onChange={(event) =>
                          setAgreementForm({
                            ...agreementForm,
                            end_date: event.target.value,
                          })
                        }
                        required
                      />

                      <button type="submit" disabled={saving}>
                        {saving ? "Creating..." : "Save Agreement"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveAgreementRequestId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </section>

    </div>
  );
}

export default OwnerDashboard;





