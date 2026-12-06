"use client";

import { useState } from "react";

interface FormData {
  fullName: string;
  email: string;
  profession: string;
  phone: string;
  abuDhabiLocation: string;
  keralaLocation: string;
  termsAccepted: boolean;
}

interface FormErrors {
  [key: string]: string;
}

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

const KERALA_LOCATIONS = [
  "Trivandrum",
  "Kottayam",
  "Ernakulam",
  "Thrissur",
  "Malappuram",
  "Kozhikode",
  "Kannur",
  "Other",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?971\d{9}$/;

export default function CommunityRegisterForm() {
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    email: "",
    profession: "",
    phone: "",
    abuDhabiLocation: "",
    keralaLocation: "",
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
    if (field === "phone") {
      if (value && !PHONE_REGEX.test(value.replace(/\s/g, ""))) {
        return "Phone must be +971XXXXXXXXX";
      }
      return "";
    }
    if (field === "fullName") {
      if (!value.trim()) return "Full name is required";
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
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!EMAIL_REGEX.test(formData.email)) newErrors.email = "Invalid email format";
    if (!formData.profession.trim()) newErrors.profession = "Profession is required";
    if (!formData.abuDhabiLocation) newErrors.abuDhabiLocation = "Abu Dhabi location is required";
    if (!formData.keralaLocation) newErrors.keralaLocation = "Kerala location is required";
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
      const response = await fetch("/api/community/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.fullName.trim(),
          email: formData.email.toLowerCase().trim(),
          profession: formData.profession.trim(),
          phone: formData.phone.trim() || undefined,
          abuDhabiLocation: formData.abuDhabiLocation,
          keralaLocation: formData.keralaLocation,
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
          <h2 style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#10B981", marginBottom: "0.5rem" }}>
            Welcome to the community!
          </h2>
          <p style={{ color: "#666" }}>You will be added to our WhatsApp group shortly.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto" }}>
      {/* Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #10B981, #047857)",
          padding: "2rem 1.5rem",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          borderRadius: "12px 12px 0 0",
        }}
      >
        <i className="ti ti-users" style={{ fontSize: "28px", color: "white" }}></i>
        <div>
          <h1 style={{ color: "white", fontSize: "22px", fontWeight: "500", margin: 0 }}>
            Join our community
          </h1>
          <p style={{ color: "white", fontSize: "14px", opacity: 0.9, margin: 0 }}>
            Connect with Abu Dhabi Malayalees. Get added to our WhatsApp group.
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

        {/* Section 1: Your Information */}
        <div style={{ marginBottom: "2rem", paddingBottom: "2rem", borderBottom: "1px solid var(--border, #e0e0e0)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1rem" }}>
            <i className="ti ti-id" style={{ fontSize: "18px", color: "#10B981" }}></i>
            <h2 style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>Your information</h2>
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Full Name *
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: `1px solid ${errors.fullName ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                borderRadius: "6px",
                transition: "border-color 0.2s",
              }}
              placeholder="John Doe"
            />
            {errors.fullName && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.fullName}</p>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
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
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Profession *
              </label>
              <input
                type="text"
                name="profession"
                value={formData.profession}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.profession ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
                placeholder="Engineer, Teacher, etc."
              />
              {errors.profession && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.profession}</p>}
            </div>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
              Phone (optional)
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
        </div>

        {/* Section 2: Where are you from? */}
        <div style={{ marginBottom: "2rem", paddingBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1rem" }}>
            <i className="ti ti-map-pin" style={{ fontSize: "18px", color: "#10B981" }}></i>
            <h2 style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>Where are you from?</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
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
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontSize: "14px", fontWeight: "500" }}>
                Kerala Location *
              </label>
              <select
                name="keralaLocation"
                value={formData.keralaLocation}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: `1px solid ${errors.keralaLocation ? "#dc2626" : "var(--border, #e0e0e0)"}`,
                  borderRadius: "6px",
                }}
              >
                <option value="">Select location</option>
                {KERALA_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              {errors.keralaLocation && <p style={{ color: "#dc2626", fontSize: "12px", marginTop: "0.25rem" }}>{errors.keralaLocation}</p>}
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
            background: loading ? "#999" : "linear-gradient(135deg, #10B981, #047857)",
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
              Joining...
            </>
          ) : (
            <>
              <i className="ti ti-send" style={{ fontSize: "18px" }}></i>
              Join the community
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
          border-color: #10B981 !important;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
        }
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons@latest/tabler-icons.css');
      `}</style>
    </div>
  );
}
