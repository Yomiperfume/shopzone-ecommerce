
"use client";

import { useCallback, useEffect, useState } from "react";

const API = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"}/api`;

interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface Customer {
  id: number;
  name: string;
  contact: string;
  address: string;
}

interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

type OrderStatus =
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

interface Order {
  id: number;
  customer: Customer;
  items: OrderItem[];
  paymentType: string;
  status: OrderStatus;
  total: number;
}

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function formatCurrency(amount: number) {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

function statusStyle(status: string) {
  switch (status) {
    case "Delivered":
      return "bg-green-100 text-green-700";
    case "Processing":
      return "bg-blue-100 text-blue-700";
    case "Shipped":
      return "bg-purple-100 text-purple-700";
    case "Cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
}

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const fetchDashboardData = useCallback(async () => {
    setError("");

    try {
      const [productsResponse, customersResponse, ordersResponse] =
        await Promise.all([
          fetch(`${API}/products`),
          fetch(`${API}/customers`),
          fetch(`${API}/orders`),
        ]);

      if (
        !productsResponse.ok ||
        !customersResponse.ok ||
        !ordersResponse.ok
      ) {
        throw new Error("Could not load dashboard data.");
      }

      const [productsData, customersData, ordersData] =
        await Promise.all([
          productsResponse.json(),
          customersResponse.json(),
          ordersResponse.json(),
        ]);

      setProducts(productsData.products ?? []);
      setCustomers(customersData.customers ?? []);
      setOrders(ordersData.orders ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  async function updateOrderStatus(
    orderId: number,
    newStatus: OrderStatus
  ) {
    setUpdatingOrder(orderId);
    setNotice("");
    setError("");

    try {
      const response = await fetch(`${API}/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Could not update order status.");
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );

      setNotice(`Order #${orderId} updated to ${newStatus}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the order."
      );

      await fetchDashboardData();
    } finally {
      setUpdatingOrder(null);
    }
  }

  const totalProducts = products.length;
  const totalCustomers = customers.length;
  const totalOrders = orders.length;

  const totalStock = products.reduce(
    (sum, product) => sum + product.quantity,
    0
  );

  const totalOrderValue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const lowStockProducts = products.filter(
    (product) => product.quantity <= 5
  );

  const recentOrders = [...orders].sort(
    (a, b) => b.id - a.id
  );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div>
            <a href="/admin" className="text-2xl font-black tracking-tight">
              SHOP<span className="text-blue-600">ZONE.</span>
            </a>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Administration Panel
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setLoading(true);
                fetchDashboardData();
              }}
              disabled={loading}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold transition hover:bg-slate-100 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>

            <a
              href="/"
              className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              View Store →
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10">
        {/* PAGE TITLE */}
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
            Overview
          </p>

          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            Admin Dashboard
          </h1>

          <p className="mt-2 text-slate-500">
            Manage your store, products, customers and orders.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button
              onClick={fetchDashboardData}
              className="font-bold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            {notice}
          </div>
        )}

        {loading && (
          <div className="mb-6 rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
            Loading dashboard...
          </div>
        )}

        {!loading && (
          <>
            {/* SUMMARY CARDS */}
            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Total Products
                  </p>
                  <span className="text-2xl">📦</span>
                </div>
                <h2 className="mt-4 text-3xl font-black">
                  {totalProducts}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {totalStock} units in stock
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Total Customers
                  </p>
                  <span className="text-2xl">👥</span>
                </div>
                <h2 className="mt-4 text-3xl font-black">
                  {totalCustomers}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Registered customers
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Total Orders
                  </p>
                  <span className="text-2xl">🛒</span>
                </div>
                <h2 className="mt-4 text-3xl font-black">
                  {totalOrders}
                </h2>
                <p className="mt-2 text-sm text-amber-600">
                  {pendingOrders} pending orders
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Total Order Value
                  </p>
                  <span className="text-2xl">💰</span>
                </div>
                <h2 className="mt-4 text-2xl font-black">
                  {formatCurrency(totalOrderValue)}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Excluding cancelled orders
                </p>
              </div>
            </section>

            {/* QUICK NAVIGATION */}
            <section className="mt-10">
              <h2 className="mb-5 text-xl font-black">
                Store Management
              </h2>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <a
                  href="/admin/products"
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
                >
                  <span className="text-3xl">📦</span>
                  <h3 className="mt-4 text-lg font-bold group-hover:text-blue-600">
                    Manage Products →
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Add, edit, delete and restock products.
                  </p>
                </a>

                <a
                  href="#orders"
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
                >
                  <span className="text-3xl">🛒</span>
                  <h3 className="mt-4 text-lg font-bold group-hover:text-blue-600">
                    Manage Orders →
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Review orders and update their status.
                  </p>
                </a>

                <a
                  href="#customers"
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
                >
                  <span className="text-3xl">👥</span>
                  <h3 className="mt-4 text-lg font-bold group-hover:text-blue-600">
                    View Customers →
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    View customer contact and delivery details.
                  </p>
                </a>
              </div>
            </section>

            {/* STOCK OVERVIEW */}
            <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">
                    Inventory Overview
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Current product stock levels
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                  {totalStock} Total Units
                </span>
              </div>

              {products.length === 0 ? (
                <p className="py-5 text-center text-slate-500">
                  No products available.
                </p>
              ) : (
                <div className="space-y-5">
                  {products.map((product) => (
                    <div key={product.id}>
                      <div className="mb-2 flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-bold">{product.name}</p>
                          <p className="text-xs text-slate-500">
                            Product #{product.id} · {formatCurrency(product.price)}
                          </p>
                        </div>

                        <span
                          className={`text-sm font-bold ${
                            product.quantity === 0
                              ? "text-red-600"
                              : product.quantity <= 5
                              ? "text-amber-600"
                              : "text-green-600"
                          }`}
                        >
                          {product.quantity === 0
                            ? "Out of stock"
                            : `${product.quantity} units`}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            product.quantity === 0
                              ? "bg-red-500"
                              : product.quantity <= 5
                              ? "bg-amber-500"
                              : "bg-green-500"
                          }`}
                          style={{
                            width: `${
                              product.quantity === 0
                                ? 0
                                : Math.min(
                                    (product.quantity /
                                      Math.max(totalStock, 1)) *
                                      100,
                                    100
                                  )
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {lowStockProducts.length > 0 && (
                <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  <strong>Stock Alert:</strong>{" "}
                  {lowStockProducts.map((p) => p.name).join(", ")}
                  {" "}need restocking.
                </div>
              )}
            </section>

            {/* ORDERS TABLE */}
            <section
              id="orders"
              className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b p-6">
                <h2 className="text-xl font-black">
                  Order Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View orders and change their status.
                </p>
              </div>

              {orders.length === 0 ? (
                <p className="p-8 text-center text-slate-500">
                  No orders found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Order</th>
                        <th className="px-6 py-4">Customer</th>
                        <th className="px-6 py-4">Items</th>
                        <th className="px-6 py-4">Payment</th>
                        <th className="px-6 py-4">Total</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50">
                          <td className="px-6 py-5 font-bold">
                            #{order.id}
                          </td>

                          <td className="px-6 py-5">
                            <p className="font-bold">
                              {order.customer?.name ?? "Unknown"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {order.customer?.contact ?? "No contact"}
                            </p>
                            <p className="mt-1 max-w-48 truncate text-xs text-slate-400">
                              {order.customer?.address ?? ""}
                            </p>
                          </td>

                          <td className="px-6 py-5">
                            {order.items?.map((item, index) => (
                              <p key={index} className="mb-1">
                                {item.name} × {item.quantity}
                              </p>
                            ))}
                          </td>

                          <td className="px-6 py-5">
                            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">
                              {order.paymentType}
                            </span>
                          </td>

                          <td className="px-6 py-5 font-bold">
                            {formatCurrency(order.total)}
                          </td>

                          <td className="px-6 py-5">
                            <div className="space-y-2">
                              <span
                                className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                                  order.status
                                )}`}
                              >
                                {order.status}
                              </span>

                              <select
                                value={order.status}
                                disabled={
                                  updatingOrder === order.id ||
                                  order.status === "Cancelled"
                                }
                                onChange={(e) =>
                                  updateOrderStatus(
                                    order.id,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className="block w-36 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                              >
                                {ORDER_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>

                              {updatingOrder === order.id && (
                                <p className="text-xs text-blue-600">
                                  Updating...
                                </p>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* CUSTOMERS TABLE */}
            <section
              id="customers"
              className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b p-6">
                <h2 className="text-xl font-black">
                  Customer Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Registered customers and their details.
                </p>
              </div>

              {customers.length === 0 ? (
                <p className="p-8 text-center text-slate-500">
                  No customers found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Customer ID</th>
                        <th className="px-6 py-4">Name</th>
                        <th className="px-6 py-4">Phone</th>
                        <th className="px-6 py-4">Address</th>
                        <th className="px-6 py-4">Orders</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {customers.map((customer) => {
                        const customerOrderCount = orders.filter(
                          (order) =>
                            order.customer?.id === customer.id
                        ).length;

                        return (
                          <tr
                            key={customer.id}
                            className="hover:bg-slate-50"
                          >
                            <td className="px-6 py-5 font-bold">
                              #{customer.id}
                            </td>

                            <td className="px-6 py-5 font-semibold">
                              {customer.name}
                            </td>

                            <td className="px-6 py-5">
                              {customer.contact}
                            </td>

                            <td className="max-w-64 px-6 py-5 text-slate-500">
                              {customer.address}
                            </td>

                            <td className="px-6 py-5">
                              <span className="rounded-full bg-blue-50 px-3 py-1 font-bold text-blue-700">
                                {customerOrderCount}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} ShopZone Admin Panel
        </footer>
      </div>
    </main>
  );
}
