
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type Product = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');

  const loadProducts = useCallback(async () => {
    try {
      setError('');
      const response = await fetch(`${API_URL}/api/products`);
      const data = await response.json();

      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Could not load products.');
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the backend.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const resetForm = () => {
    setName('');
    setPrice('');
    setQuantity('');
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const numericPrice = Number(price);
    const numericQuantity = Number(quantity);

    if (
      !name.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericQuantity) ||
      numericQuantity < 0
    ) {
      setError('Please enter a valid name, price and stock quantity.');
      return;
    }

    setSaving(true);

    try {
      const url = editingId
        ? `${API_URL}/api/products/${editingId}`
        : `${API_URL}/api/products`;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          price: numericPrice,
          quantity: numericQuantity,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Product could not be saved.');
      }

      setMessage(editingId ? 'Product updated successfully!' : 'Product added successfully!');
      resetForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      );
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(String(product.price));
    setQuantity(String(product.quantity));
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setMessage('');
    setError('');

    try {
      const response = await fetch(
        `${API_URL}/api/products/${product.id}`,
        { method: 'DELETE' }
      );

      const data = await response.json();

      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Could not delete product.');
      }

      if (editingId === product.id) resetForm();

      setMessage('Product deleted successfully!');
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      );
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        String(product.id).includes(search);

      const matchesFilter =
        filter === 'all' ||
        (filter === 'available' && product.quantity > 0) ||
        (filter === 'out' && product.quantity === 0) ||
        (filter === 'low' &&
          product.quantity > 0 &&
          product.quantity <= 10);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);

  const totalStock = products.reduce(
    (sum, product) => sum + product.quantity,
    0
  );

  const inventoryValue = products.reduce(
    (sum, product) => sum + product.price * product.quantity,
    0
  );

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <a
              href="/admin"
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              ← Back to Dashboard
            </a>
            <h1 className="mt-3 text-3xl font-bold text-gray-900">
              Product Management
            </h1>
            <p className="mt-1 text-gray-500">
              Add, update and manage your store inventory.
            </p>
          </div>

          <button
            onClick={loadProducts}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
          >
            ↻ Refresh Products
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Products" value={products.length} />
          <StatCard title="Total Stock Units" value={totalStock} />
          <StatCard
            title="Low Stock Products"
            value={products.filter(
              (p) => p.quantity > 0 && p.quantity <= 10
            ).length}
          />
          <StatCard
            title="Out of Stock"
            value={products.filter((p) => p.quantity === 0).length}
          />
        </div>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-xl font-bold text-gray-900">
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h2>
          <p className="mb-5 text-sm text-gray-500">
            {editingId
              ? `Updating product #${editingId}`
              : 'Enter the details of your new product.'}
          </p>

          {message && (
            <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Product Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter product name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 text-gray-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Price (Rs.)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Enter price"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 text-gray-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 text-gray-900 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Product'
                    : '+ Add Product'}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100"
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
            <h2 className="text-xl font-bold text-gray-900">
              All Products
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your existing products and inventory.
            </p>

            <div className="mt-4 flex flex-col gap-3 md:flex-row">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name or ID..."
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-500"
              />

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-gray-300 px-4 py-3 text-gray-700 outline-none"
              >
                <option value="all">All Products</option>
                <option value="available">In Stock</option>
                <option value="low">Low Stock (1–10)</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No products found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Product ID</th>
                    <th className="px-5 py-4">Product Name</th>
                    <th className="px-5 py-4">Price</th>
                    <th className="px-5 py-4">Quantity</th>
                    <th className="px-5 py-4">Stock Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-medium text-gray-500">
                        #{product.id}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {product.name}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        Rs. {Number(product.price).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {product.quantity}
                      </td>
                      <td className="px-5 py-4">
                        <StockBadge quantity={product.quantity} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => startEditing(product)}
                            className="rounded-md bg-blue-50 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteProduct(product)}
                            className="rounded-md bg-red-50 px-3 py-2 font-semibold text-red-700 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-gray-200 px-5 py-4 text-sm text-gray-500">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        </section>

        <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
          <h3 className="font-bold text-blue-900">
            Inventory Summary
          </h3>
          <p className="mt-2 text-sm text-blue-800">
            Total inventory value: Rs. {inventoryValue.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-blue-700">
            Calculated using current product prices multiplied by available stock.
          </p>
        </div>

      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function StockBadge({ quantity }: { quantity: number }) {
  if (quantity === 0) {
    return (
      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
        Out of Stock
      </span>
    );
  }

  if (quantity <= 10) {
    return (
      <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
        Low Stock
      </span>
    );
  }

  return (
    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
      In Stock
    </span>
  );
}
