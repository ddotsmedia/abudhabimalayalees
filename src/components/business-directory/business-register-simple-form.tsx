"use client";
import { useState } from "react";
import { Loader } from "lucide-react";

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

const BUSINESS_CATEGORIES = ["Retail", "Wholesale", "Services", "Technology", "Healthcare", "Education", "Real Estate", "Hospitality", "Manufacturing", "Other"];
const ABU_DHABI_LOCATIONS = ["Abu Dhabi City", "Al Ain", "Mussafah", "Madinat Zayed", "Al Falah", "Al Wagan", "Khalifa City", "Other"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?971\d{9}$/;

export default function BusinessRegisterSimpleForm() {
  const [formData, setFormData] = useState<FormData>({ firstName: "", lastName: "", email: "", phone: "", mobile: "", businessName: "", businessCategory: "", abuDhabiLocation: "", description: "", website: "", whatsappNumber: "", address: "", termsAccepted: false });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const validateField = (field: string, value: string): string => {
    if (field === "email") { if (!value.trim()) return "Email is required"; if (!EMAIL_REGEX.test(value)) return "Invalid email format"; return ""; }
    if (["phone", "mobile", "whatsappNumber"].includes(field)) { if (value && !PHONE_REGEX.test(value.replace(/\s/g, ""))) return "Phone must be +971XXXXXXXXX format"; return ""; }
    if (["firstName", "lastName", "businessName"].includes(field)) { if (!value.trim()) return field + " is required"; return ""; }
    if (field === "description") { if (value && (value.length < 10 || value.length > 1000)) return "Description must be 10-1000 characters"; return ""; }
    return "";
  };

  const handleChange = (e: any) => {
    const { name, value, type } = e.target;
    const fieldValue = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: fieldValue }));
    if (errors[name]) {
      const newError = type === "checkbox" ? "" : validateField(name, value);
      setErrors((prev) => { const updated = { ...prev }; if (newError) { updated[name] = newError; } else { delete updated[name]; } return updated; });
    }
  };

  const handleBlur = (e: any) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setErrors((prev) => { const updated = { ...prev }; if (error) { updated[name] = error; } else { delete updated[name]; } return updated; });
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
      if (!response.ok) { setApiError(data.error || "Registration failed"); return; }
      setSuccess(true);
      setFormData({ firstName: "", lastName: "", email: "", phone: "", mobile: "", businessName: "", businessCategory: "", abuDhabiLocation: "", description: "", website: "", whatsappNumber: "", address: "", termsAccepted: false });
    } catch (error) {
      setApiError("Network error");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (success) return (<div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow"><div className="text-center"><div className="text-6xl mb-4">✓</div><h2 className="text-2xl font-bold text-green-600 mb-2">Registration Submitted!</h2><p className="text-gray-600">Thank you for registering. Admin will review shortly.</p></div></div>);

  return (<form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow"><h1 className="text-3xl font-bold text-gray-900 mb-8">Register Your Business</h1>{apiError && <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">{apiError}</div>}<div className="mb-8 pb-8 border-b"><h2 className="text-xl font-semibold text-gray-900 mb-6">Owner Information</h2><div className="grid grid-cols-2 gap-4 mb-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label><input type="text" name="firstName" value={formData.firstName} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.firstName ? "border-red-500" : "border-gray-300")} />{errors.firstName && <p className="mt-1 text-sm text-red-500">{errors.firstName}</p>}</div><div><label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label><input type="text" name="lastName" value={formData.lastName} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.lastName ? "border-red-500" : "border-gray-300")} />{errors.lastName && <p className="mt-1 text-sm text-red-500">{errors.lastName}</p>}</div></div><div className="mb-4"><label className="block text-sm font-medium text-gray-700 mb-1">Email *</label><input type="email" name="email" value={formData.email} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.email ? "border-red-500" : "border-gray-300")} />{errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}</div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label><input type="tel" name="phone" value={formData.phone} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.phone ? "border-red-500" : "border-gray-300")} />{errors.phone && <p className="mt-1 text-sm text-red-500">{errors.phone}</p>}</div><div><label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label><input type="tel" name="mobile" value={formData.mobile} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.mobile ? "border-red-500" : "border-gray-300")} />{errors.mobile && <p className="mt-1 text-sm text-red-500">{errors.mobile}</p>}</div></div></div><div className="mb-8 pb-8 border-b"><h2 className="text-xl font-semibold text-gray-900 mb-6">Business Information</h2><div className="mb-4"><label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label><input type="text" name="businessName" value={formData.businessName} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.businessName ? "border-red-500" : "border-gray-300")} />{errors.businessName && <p className="mt-1 text-sm text-red-500">{errors.businessName}</p>}</div><div className="grid grid-cols-2 gap-4 mb-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">Category *</label><select name="businessCategory" value={formData.businessCategory} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.businessCategory ? "border-red-500" : "border-gray-300")}><option value="">Select category</option>{BUSINESS_CATEGORIES.map((cat) => (<option key={cat} value={cat}>{cat}</option>))}</select>{errors.businessCategory && <p className="mt-1 text-sm text-red-500">{errors.businessCategory}</p>}</div><div><label className="block text-sm font-medium text-gray-700 mb-1">Abu Dhabi Location *</label><select name="abuDhabiLocation" value={formData.abuDhabiLocation} onChange={handleChange} className={"w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-secondary)] " + (errors.abuDhabiLocation ? "border-red-500" : "border-gray-300")}><option value="">Select location</option>{ABU_DHABI_LOCATIONS.map((loc) => (<option key={loc} value={loc}>{loc}</option>))}</select>{errors.abuDhabiLocation && <p className="mt-1 text-sm text-red-500">{errors.abuDhabiLocation}</p>}</div></div></div><div className="mb-8"><label className="flex items-center"><input type="checkbox" name="termsAccepted" checked={formData.termsAccepted} onChange={handleChange} className="w-4 h-4" /><span className="ml-3 text-sm">I accept Terms & Conditions *</span></label>{errors.termsAccepted && <p className="mt-1 text-sm text-red-500">{errors.termsAccepted}</p>}</div><button type="submit" disabled={loading} className="w-full bg-blue-500 text-white py-3 rounded-lg font-semibold hover:bg-blue-600 disabled:bg-gray-400">{loading ? "Submitting..." : "Submit Registration"}</button></form>);
}
