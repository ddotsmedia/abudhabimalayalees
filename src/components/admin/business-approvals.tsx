"use client";

import { useState, useEffect } from "react";
import { Loader, ChevronDown, Check, X, Eye, EyeOff } from "lucide-react";
import { trpc } from "@/lib/trpc/client";

interface Business {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  category: string | null;
  description: string | null;
  website: string | null;
  whatsapp: string | null;
  address: string | null;
  emirate: string | null;
  verificationStatus: string;
  status: "draft" | "published";
  createdAt: string | null;
}

interface Toast {
  id: string;
  message: string;
  type: "success" | "error";
}

export default function BusinessApprovalsPanel() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "verified" | "rejected" | "draft" | "published">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const setPublished = trpc.businesses.adminSetPublished.useMutation();

  const publish = async (ids: string[], published: boolean) => {
    try {
      const r = await setPublished.mutateAsync({ ids, published });
      addToast(`${r.updated} business${r.updated === 1 ? "" : "es"} ${published ? "published" : "unpublished"}`, "success");
      setBusinesses((prev) => prev.map((b) => (ids.includes(b.id) ? { ...b, status: published ? "published" : "draft" } : b)));
      setSelectedIds(new Set());
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to update", "error");
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [filter, searchTerm]);

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const url = new URL("/api/admin/business/registrations", window.location.origin);
      url.searchParams.set("filter", filter);
      if (searchTerm) url.searchParams.set("search", searchTerm);
      
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setBusinesses(data.registrations);
      }
    } catch (error) {
      addToast("Failed to fetch businesses", "error");
    } finally {
      setLoading(false);
    }
  };

  const addToast = (message: string, type: "success" | "error") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      const res = await fetch("/api/admin/business/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId: id, action: "approve" }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("Business approved", "success");
        setBusinesses((prev) => prev.map((b) => b.id === id ? { ...b, verificationStatus: "verified", status: "published" } : b));
      } else {
        addToast(data.error || "Failed to approve", "error");
      }
    } catch (error) {
      addToast("Error approving business", "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) {
      addToast("Please provide a rejection reason", "error");
      return;
    }
    setProcessingId(id);
    try {
      const res = await fetch("/api/admin/business/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId: id, action: "reject", reason: rejectReason }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("Business rejected", "success");
        setBusinesses((prev) => prev.map((b) => b.id === id ? { ...b, verificationStatus: "rejected", status: "draft" } : b));
        setRejectingId(null);
        setRejectReason("");
      } else {
        addToast(data.error || "Failed to reject", "error");
      }
    } catch (error) {
      addToast("Error rejecting business", "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.size === 0) return;
    setLoading(true);
    let approved = 0;
    for (const id of selectedIds) {
      try {
        const res = await fetch("/api/admin/business/approve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId: id, action: "approve" }),
        });
        const data = await res.json();
        if (data.success) approved++;
      } catch (error) {
        console.error("Error:", error);
      }
    }
    addToast(`Approved ${approved} business(es)`, approved > 0 ? "success" : "error");
    setSelectedIds(new Set());
    fetchBusinesses();
    setLoading(false);
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === businesses.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(businesses.map((b) => b.id)));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "unverified":
      case "pending":
        return "bg-blue-100 text-blue-800";
      case "verified":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="w-full p-6 bg-white rounded-lg shadow">
      {/* Toasts */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <div key={toast.id} className={`p-3 rounded-lg text-sm font-medium ${toast.type === "success" ? "bg-green-500 text-white" : "bg-red-500 text-white"}`}>
            {toast.message}
          </div>
        ))}
      </div>

      {/* Header */}
      <h1 className="text-3xl font-bold mb-6">Business Approvals</h1>

      {/* Controls */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          aria-label="Search businesses"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          aria-label="Filter businesses"
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All</option>
          <option value="pending">Awaiting review</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Drafts (not public)</option>
          <option value="published">Published</option>
        </select>
        {selectedIds.size > 0 && (
          <>
            <button onClick={() => publish([...selectedIds], true)} disabled={setPublished.isPending} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400">Publish selected ({selectedIds.size})</button>
            <button onClick={() => publish([...selectedIds], false)} disabled={setPublished.isPending} className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400">Unpublish selected</button>
          </>
        )}
        {selectedIds.size > 0 && (
          <button
            onClick={handleBulkApprove}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Approve Selected ({selectedIds.size})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={selectedIds.size === businesses.length && businesses.length > 0}
                  onChange={toggleSelectAll}
                  className="cursor-pointer"
                />
              </th>
              <th className="px-4 py-3 text-left font-semibold">Business</th>
              <th className="px-4 py-3 text-left font-semibold">Email</th>
              <th className="px-4 py-3 text-left font-semibold">Phone</th>
              <th className="px-4 py-3 text-left font-semibold">Category</th>
              <th className="px-4 py-3 text-left font-semibold">Verification</th>
              <th className="px-4 py-3 text-left font-semibold">Listing</th>
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {businesses.map((business) => (
              <tr key={business.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${business.name ?? "business"}`}
                    checked={selectedIds.has(business.id)}
                    onChange={() => toggleSelect(business.id)}
                    className="cursor-pointer"
                  />
                </td>
                <td className="px-4 py-3 font-medium">{business.name || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{business.email || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{business.phone || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{business.category || "N/A"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(business.verificationStatus)}`}>
                    {business.verificationStatus}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{business.status === "published" ? "Published" : "Draft"}</td>
                <td className="px-4 py-3 text-sm">{business.createdAt ? new Date(business.createdAt).toLocaleDateString() : "N/A"}</td>
                <td className="px-4 py-3 space-x-2 flex">
                  {(business.verificationStatus === "unverified" || business.verificationStatus === "pending") && (
                    <>
                      <button
                        onClick={() => handleApprove(business.id)}
                        disabled={processingId === business.id}
                        className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 disabled:bg-gray-400"
                      >
                        {processingId === business.id ? <Loader className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 inline" />}
                      </button>
                      <button
                        onClick={() => setRejectingId(business.id)}
                        className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                      >
                        <X className="w-3 h-3 inline" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => publish([business.id], business.status !== "published")}
                    disabled={setPublished.isPending}
                    title={business.status === "published" ? "Unpublish" : "Publish"}
                    className="px-2 py-1 bg-gray-700 text-white text-xs rounded hover:bg-gray-800 disabled:bg-gray-400 inline-flex items-center gap-1"
                  >
                    {business.status === "published" ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {business.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    aria-label="Show details"
                    onClick={() => setExpandedId(expandedId === business.id ? null : business.id)}
                    className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                  >
                    <ChevronDown className="w-3 h-3 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expanded Row Details */}
      {expandedId && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
          {businesses.find((b) => b.id === expandedId) && (
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(businesses.find((b) => b.id === expandedId)!).map(([key, value]) => (
                <div key={key}>
                  <p className="text-sm font-medium text-gray-600">{key}:</p>
                  <p className="text-sm">{String(value) || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Reject Business</h2>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full px-3 py-2 border rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4}
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(rejectingId)}
                disabled={processingId === rejectingId || !rejectReason.trim()}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:bg-gray-400"
              >
                {processingId === rejectingId ? <Loader className="w-4 h-4 animate-spin inline" /> : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
