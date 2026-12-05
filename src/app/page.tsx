
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface OrderConfirmation {
  orderId: number;
  total: number;
}

const API = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"}/api`;

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] =
    useState<OrderConfirmation | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API}/products`);

      if (!response.ok) throw new Error("Could not load products.");

      const data = await response.json();
      setProducts(data.products ?? []);
      setError("");
    } catch {
      setError("Unable to connect to the store. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function addToCart(product: Product) {
    setCart((current) => {
      const existing = current.find(
        (item) => item.product.id === product.id
      );

      if (existing) {
        if (existing.quantity >= product.quantity) return current;

        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });

    setCartOpen(true);
  }

  function changeQuantity(productId: number, amount: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? {
                ...item,
                quantity: Math.min(
                  item.product.quantity,
                  item.quantity + amount
                ),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");

    if (cart.length === 0) {
      setCheckoutError("Your cart is empty.");
      return;
    }

    setPlacingOrder(true);

    try {
      const response = await fetch(`${API}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: {
            name: customerName.trim(),
            contact: customerContact.trim(),
            address: customerAddress.trim(),
          },
          paymentMethod: paymentMethod,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Could not place your order.");
      }

      setOrderConfirmation({
        orderId: data.orderId,
        total: data.total,
      });

      setCart([]);
      setCheckoutOpen(false);
      setCartOpen(false);

      setCustomerName("");
      setCustomerContact("");
      setCustomerAddress("");
      setPaymentMethod("Cash on Delivery");

      await fetchProducts();
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <a href="/" className="text-2xl font-black tracking-tight">
            SHOP<span className="text-blue-600">ZONE.</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a href="#home" className="hover:text-blue-600">Home</a>
            <a href="#products" className="hover:text-blue-600">Products</a>
            <a href="#about" className="hover:text-blue-600">About</a>
          </nav>

          <button
            onClick={() => setCartOpen(true)}
            className="relative rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Shopping Cart
            <span className="ml-2 rounded-full bg-blue-500 px-2 py-1 text-xs">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      <section id="home" className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-24 md:grid-cols-2">
          <div>
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-blue-400">
              Welcome to our store
            </p>

            <h1 className="text-5xl font-black leading-tight md:text-6xl">
              Find What You
              <span className="block text-blue-400">Love.</span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
              Discover our collection of products at great prices.
              Simple shopping, quality products and a better experience.
            </p>

            <a
              href="#products"
              className="mt-8 inline-block rounded-xl bg-blue-600 px-7 py-4 font-bold text-white transition hover:bg-blue-500"
            >
              Explore Products →
            </a>
          </div>

          <div className="flex min-h-64 items-center justify-center rounded-3xl border border-slate-700 bg-gradient-to-br from-blue-950 to-slate-900 p-10">
            <div className="text-center">
              <div className="text-8xl">🛍️</div>
              <p className="mt-5 text-xl font-bold">
                Your Shopping Starts Here
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Quality products. Easy shopping.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
              Our Collection
            </p>
            <h2 className="mt-2 text-3xl font-black">Explore Products</h2>
            <p className="mt-2 text-slate-500">
              Find something you will love.
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-xl border border-slate-300 px-5 py-3 outline-none focus:border-blue-500 sm:w-72"
          />
        </div>

        {loading && (
          <p className="py-16 text-center text-slate-500">
            Loading products...
          </p>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-5 text-red-700">
            {error}
            <button
              onClick={() => {
                setLoading(true);
                setError("");
                fetchProducts();
              }}
              className="ml-3 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <p className="py-16 text-center text-slate-500">
            No products found.
          </p>
        )}

        {!loading && !error && (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="flex h-52 items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50">
                  <span className="text-7xl">📦</span>
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Product #{product.id}
                  </p>

                  <h3 className="mt-2 text-xl font-bold">
                    {product.name}
                  </h3>

                  <p className="mt-3 text-2xl font-black text-blue-700">
                    Rs. {product.price.toLocaleString()}
                  </p>

                  <p className={`mt-2 text-sm ${
                    product.quantity > 0 ? "text-green-600" : "text-red-600"
                  }`}>
                    {product.quantity > 0
                      ? `${product.quantity} available`
                      : "Out of stock"}
                  </p>

                  <button
                    disabled={product.quantity <= 0}
                    onClick={() => addToCart(product)}
                    className="mt-5 w-full rounded-xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {product.quantity > 0 ? "Add to Cart" : "Out of Stock"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="about" className="bg-slate-50 px-6 py-16 text-center">
        <h2 className="text-2xl font-black">Shopping Made Simple</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-500">
          Browse products, add your favorites to the cart and get ready
          for a simple shopping experience.
        </p>
      </section>

      <footer className="bg-slate-950 px-6 py-8 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} ShopZone. All rights reserved.
      </footer>

      {/* SHOPPING CART */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <button
            aria-label="Close shopping cart"
            onClick={() => setCartOpen(false)}
            className="flex-1 cursor-default"
          />

          <aside className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-6">
              <div>
                <h2 className="text-2xl font-black">Your Cart</h2>
                <p className="text-sm text-slate-500">
                  {cartCount} item(s)
                </p>
              </div>

              <button
                onClick={() => setCartOpen(false)}
                className="rounded-lg px-3 py-2 text-xl hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-slate-500">
                  Your shopping cart is empty.
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex justify-between gap-4 border-b pb-5"
                  >
                    <div>
                      <h3 className="font-bold">{item.product.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Rs. {item.product.price.toLocaleString()}
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <button
                          onClick={() => changeQuantity(item.product.id, -1)}
                          className="rounded border px-3 py-1"
                        >
                          −
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          disabled={item.quantity >= item.product.quantity}
                          onClick={() => changeQuantity(item.product.id, 1)}
                          className="rounded border px-3 py-1 disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <p className="font-bold">
                      Rs. {(item.product.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="border-t p-6">
              <div className="flex justify-between text-lg font-black">
                <span>Subtotal</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Shipping and payment will be handled at checkout.
              </p>

              <button
                disabled={cart.length === 0}
                onClick={() => {
                  setCheckoutError("");
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
                className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
              >
                Proceed to Checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* CHECKOUT FORM */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">Checkout</h2>

              <button
                onClick={() => setCheckoutOpen(false)}
                disabled={placingOrder}
                className="rounded-lg px-3 py-2 text-2xl hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Enter your details to complete your order.
            </p>

            <form onSubmit={handleCheckout} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Full Name
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Phone Number
                </label>
                <input
                  required
                  type="tel"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="03XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Delivery Address
                </label>
                <textarea
                  required
                  rows={3}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="House, street, city..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              {/* PAYMENT METHOD SELECTION */}
              <div>
                <p className="mb-3 text-sm font-bold text-slate-900">
                  Select Payment Method
                </p>

                <div className="space-y-3">
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      paymentMethod === "Cash on Delivery"
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="Cash on Delivery"
                      checked={paymentMethod === "Cash on Delivery"}
                      onChange={() => setPaymentMethod("Cash on Delivery")}
                      className="h-4 w-4 accent-blue-600"
                    />

                    <div>
                      <p className="font-bold text-slate-900">
                        Cash on Delivery (COD)
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Pay when your order is delivered.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      paymentMethod === "Card Payment"
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="Card Payment"
                      checked={paymentMethod === "Card Payment"}
                      onChange={() => setPaymentMethod("Card Payment")}
                      className="h-4 w-4 accent-blue-600"
                    />

                    <div>
                      <p className="font-bold text-slate-900">
                        Card Payment
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Select card payment for your order.
                      </p>
                    </div>
                  </label>
                </div>

                {paymentMethod === "Card Payment" && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    Demo mode: Real card transactions are not enabled yet.
                    Your order will record Card Payment as the selected
                    payment method, but no money will be charged.
                  </p>
                )}
              </div>

              <div className="flex justify-between border-t pt-4 text-lg font-black">
                <span>Order Total</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>

              {checkoutError && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  {checkoutError}
                </div>
              )}

              <button
                type="submit"
                disabled={placingOrder || cart.length === 0}
                className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {placingOrder ? "Placing Your Order..." : "Place Order"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDER SUCCESS */}
      {orderConfirmation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
              ✓
            </div>

            <h2 className="mt-5 text-2xl font-black">
              Order Placed Successfully!
            </h2>

            <p className="mt-3 text-slate-500">
              Thank you for shopping with ShopZone. Your order has been
              received.
            </p>

            <div className="mt-6 rounded-xl bg-slate-50 p-5">
              <p className="text-sm text-slate-500">Your Order Number</p>
              <p className="mt-1 text-3xl font-black text-blue-700">
                #{orderConfirmation.orderId}
              </p>

              <div className="mt-4 flex justify-between border-t pt-4">
                <span className="font-semibold">Total</span>
                <span className="font-black">
                  Rs. {orderConfirmation.total.toLocaleString()}
                </span>
              </div>

              <p className="mt-3 text-sm font-semibold text-amber-600">
                Status: Pending
              </p>
            </div>

            <button
              onClick={() => setOrderConfirmation(null)}
              className="mt-6 w-full rounded-xl bg-slate-950 px-5 py-4 font-bold text-white hover:bg-blue-700"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
