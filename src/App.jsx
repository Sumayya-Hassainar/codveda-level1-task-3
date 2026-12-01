import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const emptyForm = {
  name: "",
  category: "Electronics",
  price: "",
  stock: "",
  description: ""
};

// API request helper
async function apiRequest(endpoint, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers
      }
    });
  } catch {
    throw new Error(
      "Cannot connect to the backend. Please check whether the server is running."
    );
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      result.message || "Something went wrong"
    );
    error.details = result.errors || [];
    throw error;
  }

  return result;
}

// Currency formatting
function formatPrice(price) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(price) || 0);
}

// Main component
function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [notice, setNotice] = useState({
    type: "",
    message: ""
  });

  const [errors, setErrors] = useState([]);

  // Notification
  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  // Fetch products from backend
  const fetchProducts = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest("/products");

      setProducts(
        Array.isArray(result.data) ? result.data : []
      );
    } catch (error) {
      showNotice("error", error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Search and filter on the frontend
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchText = [
        product.name,
        product.category,
        product.description
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  // Categories
  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(
        products
          .map((product) => product.category)
          .filter(Boolean)
      )
    ];
  }, [products]);

  // Dashboard statistics
  const totalValue = products.reduce(
    (total, product) =>
      total +
      Number(product.price || 0) *
        Number(product.stock || 0),
    0
  );

  const totalStock = products.reduce(
    (total, product) =>
      total + Number(product.stock || 0),
    0
  );

  const lowStock = products.filter(
    (product) => Number(product.stock) < 10
  ).length;

  // Open add modal
  const openAddModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setErrors([]);
    setModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      category: product.category || "Electronics",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      description: product.description || ""
    });

    setErrors([]);
    setModalOpen(true);
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setErrors([]);
  };

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Add or update product
  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description.trim()
    };

    const validationErrors = [];

    if (!payload.name) {
      validationErrors.push("Product name is required.");
    }

    if (!payload.category) {
      validationErrors.push("Category is required.");
    }

    if (!Number.isFinite(payload.price) || payload.price <= 0) {
      validationErrors.push("Price must be greater than zero.");
    }

    if (!Number.isInteger(payload.stock) || payload.stock < 0) {
      validationErrors.push("Stock must be a whole number of zero or more.");
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setErrors([]);

    try {
      if (editingProduct) {
        await apiRequest(
          `/products/${encodeURIComponent(editingProduct._id)}`,
          {
            method: "PUT",
            body: JSON.stringify(payload)
          }
        );

        showNotice("success", "Product updated successfully!");
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        showNotice("success", "Product added successfully!");
      }

      setModalOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);

      await fetchProducts();
    } catch (error) {
      setErrors(
        error.details?.length
          ? error.details
          : [error.message]
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete product
  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/products/${encodeURIComponent(product._id)}`,
        {
          method: "DELETE"
        }
      );

      showNotice("success", "Product deleted successfully!");
      await fetchProducts();
    } catch (error) {
      showNotice("error", error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-2xl text-white">
              ◈
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                ProductHub
              </h1>
              <p className="text-xs text-slate-500">
                Product Management System
              </p>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + Add Product
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {/* Welcome */}
        <section className="mb-8">
          <p className="mb-2 text-sm font-medium text-indigo-600">
            OVERVIEW
          </p>

          <h2 className="text-3xl font-bold text-slate-900">
            Product Dashboard
          </h2>

          <p className="mt-2 text-slate-500">
            Manage, track and organize your products in one place.
          </p>
        </section>

        {/* Notification */}
        {notice.message && (
          <div
            className={`mb-6 flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span>{notice.message}</span>

            <button
              onClick={() =>
                setNotice({ type: "", message: "" })
              }
              className="font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Products"
            value={products.length}
            symbol="▦"
            color="bg-indigo-100 text-indigo-700"
          />

          <StatCard
            title="Total Stock"
            value={totalStock}
            symbol="▤"
            color="bg-blue-100 text-blue-700"
          />

          <StatCard
            title="Inventory Value"
            value={formatPrice(totalValue)}
            symbol="₹"
            color="bg-emerald-100 text-emerald-700"
          />

          <StatCard
            title="Low Stock Items"
            value={lowStock}
            symbol="!"
            color="bg-orange-100 text-orange-700"
          />
        </section>

        {/* Product list */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                All Products
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                View and manage your inventory.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 sm:w-60"
              />

              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchProducts}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-4 py-4">Product</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Price</th>
                  <th className="px-4 py-4">Stock</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-500">
                      Loading products...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <p className="font-semibold text-slate-700">
                        No products found
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try another search or add a new product.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr
                      key={product._id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-800">
                          {product.name}
                        </p>
                        <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                          {product.description || "No description"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                          {product.category}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-sm font-medium">
                        {formatPrice(product.price)}
                      </td>

                      <td className="px-4 py-4 text-sm">
                        {product.stock}
                      </td>

                      <td className="px-4 py-4">
                        <StockBadge stock={product.stock} />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(product)}
                            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 text-sm text-slate-500">
            Showing {filteredProducts.length} of {products.length} product(s)
          </div>
        </section>
      </main>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Enter your product details below.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="text-2xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            {errors.length > 0 && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {errors.map((error, index) => (
                  <p key={index}>• {error}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Product Name">
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter product name"
                  required
                  maxLength={80}
                  className="form-input"
                />
              </FormField>

              <FormField label="Category">
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="form-input"
                >
                  <option>Electronics</option>
                  <option>Home</option>
                  <option>Accessories</option>
                  <option>Clothing</option>
                  <option>Furniture</option>
                  <option>Other</option>
                </select>
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="Price (₹)">
                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="2500"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Stock">
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={handleChange}
                    placeholder="10"
                    required
                    className="form-input"
                  />
                </FormField>
              </div>

              <FormField label="Description">
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Write a short product description..."
                  className="form-input resize-none"
                />
              </FormField>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                    ? "Update Product"
                    : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Statistics card
function StatCard({ title, value, symbol, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl font-bold ${color}`}>
          {symbol}
        </span>
      </div>

      <p className="mt-5 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

// Stock status badge
function StockBadge({ stock }) {
  let styles = "bg-green-50 text-green-700";
  let label = "In Stock";

  if (Number(stock) === 0) {
    styles = "bg-red-50 text-red-700";
    label = "Out of Stock";
  } else if (Number(stock) < 10) {
    styles = "bg-orange-50 text-orange-700";
    label = "Low Stock";
  }

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  );
}

// Form field wrapper
function FormField({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

export default App;