"use client";

import { useState } from "react";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  mobile: string;
  businessName: string;
  businessCategory: string;
  abuDhabiLocation: string;
  description: string;
  website: string;
  whatsappNumber: string;
  address: string;
  termsAccepted: boolean;
}

interface FormErrors {
  [key: string]: string;
}

const BUSINESS_CATEGORIES = [
  "Retail",
  "Wholesale",
  "Services",
  "Technology",
  "Healthcare",
  "Education",
  "Real Estate",
  "Hospitality",
  "Manufacturing",
  "Other",
];

const ABU_DHABI_LOCATIONS = [
  "Abu Dhabi City",
  "Al Ain",
  "Mussafah",
  "Madinat Zayed",
  "Al Falah",
  "Al Wagan",
  "Khalifa City",
  "Other",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?971\d{9}$/;

export default function BusinessRegisterSimpleForm() {
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    mobile: "",
    businessName: "",
    businessCategory: "",
    abuDhabiLocation: "",
    description: "",
    website: "",
    whatsappNumber: "",
    address: "",
    termsAccepted: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const validateField = (field: string, value: string): string => {
    if (field === "email") {
      if (!value.trim()) return "Email is required";
      if (!EMAIL_REGEX.test(value)) return "Invalid email format";
      return "";
    }
    if (["phone", "mobile", "whatsappNumber"].includes(field)) {
      if (value && !PHONE_REGEX.test(value.replace(/\s/g, ""))) {
        return "Phone must be +971XXXXXXXXX";
      }
      return "";
    }
    if (["firstName", "lastName", "businessName"].includes(field)) {
      if (!value.trim()) return field + " is required";
      return "";
    }
    if (field === "description") {
      if (value && (value.length < 10 || value.length > 1000)) {
        return "Description must be 10-1000 characters";
      }
      return "";
    }
    return "";
  };

  const handleChange = (e: any) => {
    const { name, value, type } = e.target;
    const fieldValue = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: fieldValue }));

    if (errors[name]) {
      const newError = type === "checkbox" ? "" : validateField(name, value);
      setErrors((prev) => {
        const updated = { ...prev };
        if (newError) {
          updated[name] = newError;
        } else {
          delete updated[name];
        }
        return updated;
      });
    }
  };

  const handleBlur = (e: any) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setErrors((prev) => {
      const updated = { ...prev };
      if (error) {
        updated[name] = error;
      } else {
        delete updated[name];
      }
      return updated;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!EMAIL_REGEX.test(formData.email)) newErrors.email = "Invalid email format";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    if (!PHONE_REGEX.test(formData.phone.replace(/\s/g, ""))) newErrors.phone = "Phone must be +971XXXXXXXXX";
    if (!formData.businessName.trim()) newErrors.businessName = "Business name is required";
    if (!formData.businessCategory) newErrors.businessCategory = "Business category is required";
    if (!formData.abuDhabiLocation) newErrors.abuDhabiLocation = "Location is required";
    if (!formData.termsAccepted) newErrors.termsAccepted = "You must accept Terms & Conditions";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");
    if (!validateForm()) return;

    try {
      setLoading(true);
      const response = await fetch("/api/business/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.toLowerCase().trim(),
          phone: formData.phone,
          mobile: formData.mobile || undefined,
          businessName: formData.businessName.trim(),
          businessCategory: formData.businessCategory,
          abuDhabiLocation: formData.abuDhabiLocation,
          description: formData.description.trim() || undefined,
          website: formData.website.trim() || undefined,
          whatsappNumber: formData.whatsappNumber || undefined,
          address: formData.address.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error || "Registration failed");
        return;
      }

      setSuccess(true);
    } catch (error) {
      setApiError("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "2rem" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>✓</div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#0066CC", marginBottom: "0.5rem" }}>
            Registration Submitted!
          </h2>
          <p style={{ color: "#666" }}>Thank you for registering. Admin will review shortly.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto" }}>
      {/* Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #0066CC, #0066CC)",
          padding: "2rem 1.5rem",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          borderRadius: "12px 12px 0 0",
        }}
      >
        <i className="ti ti-briefcase" style={{ fontSize: "28px", color: "white" }}></i>
        <div>
          <h1 style={{ color: "white", fontSize: "22px", fontWeight: "500", margin: 0 }}>
            Register your business
          </h1>
          <p style={{ color: "white", fontSize: "14px", opacity: 0.9, margin: 0 }}>
            Get listed on Abu Dhabi Malayalees. Takes 2 minutes.
          </p>
        </div>
      </div>

      {/* Form Container */}
      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--surface-2, #f9f9f9)",
          border: "0.5px solid var(--border, #e0e0e0)",
          borderRadius: "0 0 12px 12px",
          overflow: "hidden",
          padding: "2rem",
        }}
      >
        {apiError && <div style={{ color: "#dc2626", marginBottom: "1rem", padding: "0.75rem" }}>{apiError}</div>}

        {/* Section 1: Owner Information */}
        <div style={{ marginBottom: "2rem", paddingBottom: "2rem", borderBottom: "1px solid var(--border, #e0e0e0)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1rem" }}>
            <i className="ti ti-user" style={{ fontSize: "18px", color: "#0066CC" }}></i>
            <h2 style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>Owner information</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                First Name *
              </label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.firstName ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                  transition: "border-color 0.2s",
                }}
                placeholder="John"
              />
              {errors.firstName && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.firstName}</p>}
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Last Name *
              </label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.lastName ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
                placeholder="Doe"
              />
              {errors.lastName && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.lastName}</p>}
            </div>
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Email *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: `1px solid ${errors.email ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                borderRadius: "6px",
              }}
              placeholder="john@example.com"
            />
            {errors.email && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.email}</p>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Phone *
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.phone ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
                placeholder="+971XXXXXXXXX"
              />
              {errors.phone && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.phone}</p>}
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Mobile
              </label>
              <input
                type="tel"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.mobile ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
                placeholder="+971XXXXXXXXX"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Business Details */}
        <div style={{ marginBottom: "2rem", paddingBottom: "2rem", borderBottom: "1px solid var(--border, #e0e0e0)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1rem" }}>
            <i className="ti ti-building" style={{ fontSize: "18px", color: "#0066CC" }}></i>
            <h2 style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>Business details</h2>
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Business Name *
            </label>
            <input
              type="text"
              name="businessName"
              value={formData.businessName}
              onChange={handleChange}
              onBlur={handleBlur}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: `1px solid ${errors.businessName ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                borderRadius: "6px",
              }}
              placeholder="Your Business Name"
            />
            {errors.businessName && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.businessName}</p>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Category *
              </label>
              <select
                name="businessCategory"
                value={formData.businessCategory}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.businessCategory ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
              >
                <option value="">Select category</option>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.businessCategory && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.businessCategory}</p>}
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Abu Dhabi Location *
              </label>
              <select
                name="abuDhabiLocation"
                value={formData.abuDhabiLocation}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.abuDhabiLocation ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
              >
                <option value="">Select location</option>
                {ABU_DHABI_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              {errors.abuDhabiLocation && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.abuDhabiLocation}</p>}
            </div>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Business Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              rows={4}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: `1px solid ${errors.description ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                borderRadius: "6px",
                fontFamily: "inherit",
              }}
              placeholder="Describe your business..."
            />
            {errors.description && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.description}</p>}
          </div>
        </div>

        {/* Section 3: Contact & Address */}
        <div style={{ marginBottom: "2rem", paddingBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1rem" }}>
            <i className="ti ti-phone" style={{ fontSize: "18px", color: "#0066CC" }}></i>
            <h2 style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>Contact & address (optional)</h2>
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Website
            </label>
            <input
              type="url"
              name="website"
              value={formData.website}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: "1px solid var(--border, #e0e0e0)",
                borderRadius: "6px",
              }}
              placeholder="https://example.com"
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                WhatsApp Number
              </label>
              <input
                type="tel"
                name="whatsappNumber"
                value={formData.whatsappNumber}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.whatsappNumber ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
                placeholder="+971XXXXXXXXX"
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid var(--border, #e0e0e0)",
                  borderRadius: "6px",
                }}
                placeholder="Street address"
              />
            </div>
          </div>
        </div>

        {/* Terms Checkbox */}
        <div style={{ marginBottom: "2rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input
              type="checkbox"
              name="termsAccepted"
              checked={formData.termsAccepted}
              onChange={handleChange}
              style={{ cursor: "pointer" }}
            />
            <span style={{ fontSize: "14px" }}>I accept the Terms & Conditions *</span>
          </label>
          {errors.termsAccepted && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.termsAccepted}</p>}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            height: "48px",
            background: loading ? "#999" : "linear-gradient(135deg, #0066CC, #0066CC)",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            fontWeight: "500",
            cursor: loading ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            transition: "opacity 0.2s",
            opacity: loading ? 0.8 : 1,
          }}
        >
          {loading ? (
            <>
              <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⌛</span>
              Submitting...
            </>
          ) : (
            <>
              <i className="ti ti-check" style={{ fontSize: "18px" }}></i>
              Register business
            </>
          )}
        </button>
      </form>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: #0066CC !important;
          box-shadow: 0 0 0 3px rgba(55, 138, 221, 0.1);
        }
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons@latest/tabler-icons.css');
      `}</style>
    </div>
  );
}
