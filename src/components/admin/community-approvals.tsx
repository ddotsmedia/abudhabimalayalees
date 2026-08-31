"use client";

import { useState, useEffect } from "react";
import { Loader, ChevronDown, Check, X } from "lucide-react";

interface CommunityMember {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  abuDhabiLocation: string | null;
  keralaLocation: string | null;
  profession: string | null;
  company: string | null;
  status: string;
  registeredAt: string | null;
}

interface Toast {
  id: string;
  message: string;
  type: "success" | "error";
}

export default function CommunityApprovalsPanel() {
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchMembers();
  }, [filter, searchTerm]);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const url = new URL("/api/admin/community/registrations", window.location.origin);
      url.searchParams.set("filter", filter);
      if (searchTerm) url.searchParams.set("search", searchTerm);
      
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setMembers(data.registrations);
      }
    } catch (error) {
      addToast("Failed to fetch members", "error");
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "approved":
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
      <h1 className="text-3xl font-bold mb-6">Community Registrations</h1>

      {/* Controls */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Name</th>
              <th className="px-4 py-3 text-left font-semibold">Email</th>
              <th className="px-4 py-3 text-left font-semibold">Phone</th>
              <th className="px-4 py-3 text-left font-semibold">Location (AD)</th>
              <th className="px-4 py-3 text-left font-semibold">Location (Kerala)</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{member.name || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{member.email || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{member.phone || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{member.abuDhabiLocation || "N/A"}</td>
                <td className="px-4 py-3 text-sm">{member.keralaLocation || "N/A"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(member.status)}`}>
                    {member.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{member.registeredAt ? new Date(member.registeredAt).toLocaleDateString() : "N/A"}</td>
                <td className="px-4 py-3 space-x-2 flex">
                  <button
                    onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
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
          {members.find((m) => m.id === expandedId) && (
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(members.find((m) => m.id === expandedId)!).map(([key, value]) => (
                <div key={key}>
                  <p className="text-sm font-medium text-gray-600">{key}:</p>
                  <p className="text-sm">{String(value) || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
