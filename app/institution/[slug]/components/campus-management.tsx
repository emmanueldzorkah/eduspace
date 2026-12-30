
"use client";

import { useState } from "react";
import {
  MapPin,
  Plus,
  Building2,
  X,
  Pencil,
  Trash2,
} from "lucide-react";

interface Campus {
  id: string;
  name: string;
  code: string;
  address: string | null;
  isMainCampus: boolean;
}

interface CampusManagementProps {
  slug: string;
  initialCampuses: Campus[];
  canManage: boolean;
}

const emptyForm = {
  name: "",
  code: "",
  address: "",
  isMainCampus: false,
};

export default function CampusManagement({
  slug,
  initialCampuses,
  canManage,
}: CampusManagementProps) {
  const [campuses, setCampuses] = useState(initialCampuses);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [form, setForm] = useState(emptyForm);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(campus: Campus) {
    setEditingId(campus.id);
    setForm({
      name: campus.name,
      code: campus.code,
      address: campus.address ?? "",
      isMainCampus: campus.isMainCampus,
    });
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(`/api/institutions/${slug}/campuses`, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingId ? { ...form, id: editingId } : form
        ),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save campus.");
      }

      setCampuses((current) => {
        const updated = editingId
          ? current.map((campus) =>
            campus.id === editingId ? result.campus : campus
          )
          : [...current, result.campus];

        return updated
          .map((campus) =>
            form.isMainCampus
              ? { ...campus, isMainCampus: campus.id === result.campus.id }
              : campus
          )
          .sort(
            (a, b) =>
              Number(b.isMainCampus) - Number(a.isMainCampus) ||
              a.name.localeCompare(b.name)
          );
      });

      setMessage(result.message);
      setIsError(false);
      closeForm();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(campus: Campus) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${campus.name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(campus.id);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(`/api/institutions/${slug}/campuses`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: campus.id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete campus.");
      }

      setCampuses((current) =>
        current.filter((item) => item.id !== campus.id)
      );

      if (editingId === campus.id) {
        closeForm();
      }

      setMessage(result.message || "Campus deleted successfully.");
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-[#101D3A]">
            Registered Campuses
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Manage your institution's locations.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            Add Campus
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#101D3A]">
              {editingId ? "Edit Campus" : "Add New Campus"}
            </h3>

            <button
              type="button"
              onClick={closeForm}
              className="text-gray-500 hover:text-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">
              Campus Name *
              <input
                required
                minLength={2}
                maxLength={150}
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className={inputClass}
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Campus Code *
              <input
                required
                minLength={2}
                maxLength={20}
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value })
                }
                className={inputClass}
              />
            </label>
          </div>

          <label className="mt-5 block text-sm font-medium text-gray-700">
            Campus Address
            <textarea
              rows={3}
              maxLength={500}
              value={form.address}
              onChange={(e) =>
                setForm({ ...form, address: e.target.value })
              }
              className={inputClass}
            />
          </label>

          <label className="mt-5 flex items-center gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.isMainCampus}
              onChange={(e) =>
                setForm({
                  ...form,
                  isMainCampus: e.target.checked,
                })
              }
              className="h-4 w-4"
            />
            Designate as main campus
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading
              ? "Saving..."
              : editingId
                ? "Update Campus"
                : "Create Campus"}
          </button>
        </form>
      )}

      {message && (
        <div
          role="status"
          className={`rounded-lg p-4 text-sm ${isError
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
            }`}
        >
          {message}
        </div>
      )}

      {campuses.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-gray-400" />
          <h3 className="mt-4 font-semibold text-gray-800">
            No campuses registered
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Add your institution's first campus to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {campuses.map((campus) => (
            <div
              key={campus.id}
              className="rounded-xl border bg-white p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Building2 size={22} />
                </div>

                {campus.isMainCampus && (
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                    Main Campus
                  </span>
                )}
              </div>

              <h3 className="mt-4 font-semibold text-[#101D3A]">
                {campus.name}
              </h3>

              <p className="mt-1 text-xs font-medium text-blue-600">
                {campus.code}
              </p>

              <div className="mt-4 flex items-start gap-2 text-sm text-gray-500">
                <MapPin size={17} className="mt-0.5 shrink-0" />
                <span>
                  {campus.address || "No address provided"}
                </span>
              </div>

              {canManage && (
                <div className="mt-5 flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => openEditForm(campus)}
                    className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(campus)}
                    disabled={deletingId === campus.id}
                    className="flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    {deletingId === campus.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
