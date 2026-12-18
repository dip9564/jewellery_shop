"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { QRCodeSVG } from "qrcode.react";
import {
  LayoutDashboard,
  PlusCircle,
  Package,
  Tags,
  Boxes,
  MessageSquare,
  Settings,
  LogOut,
  ExternalLink,
  Search,
  Edit3,
  Trash2,
  Loader2,
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import {
  checkIsAdmin,
  clearSampleProducts,
  deleteCategory,
  deleteProduct,
  fetchCategories,
  fetchEnquiries,
  fetchProducts,
  fetchShopSettings,
  restoreDefaultCategories,
  saveCategory,
  saveShopSettings,
  seedSampleProducts,
  updateProductStatus,
} from "@/lib/firestore";
import {
  deleteStorageFileByUrl,
  uploadJewelleryImage,
} from "@/lib/imageCompression";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHOP_SETTINGS,
} from "@/lib/constants";
import {
  CategoryItem,
  EnquiryLog,
  JewelleryProduct,
  ShopSettings,
  StockStatus,
} from "@/types/jewellery";
import ProductForm from "@/components/admin/ProductForm";

type AdminTab =
  | "overview"
  | "add"
  | "manage"
  | "categories"
  | "stock"
  | "enquiries"
  | "settings";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const [products, setProducts] = useState<JewelleryProduct[]>([]);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [enquiries, setEnquiries] = useState<EnquiryLog[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  // Manage Jewellery filters
  const [manageQuery, setManageQuery] = useState("");
  const [manageCat, setManageCat] = useState("all");
  const [manageStatus, setManageStatus] = useState("all");
  const [editingProduct, setEditingProduct] =
    useState<JewelleryProduct | null>(null);

  // Category form
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatImage, setNewCatImage] = useState("/images/cat-gold.jpg");

  // Settings saving
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAllData = useCallback(async () => {
    setDataLoading(true);
    const [prodRes, cats, shopSet, enqs] = await Promise.all([
      fetchProducts(true),
      fetchCategories(),
      fetchShopSettings(),
      fetchEnquiries(50),
    ]);
    setProducts(prodRes.products);
    setCategories(cats);
    setSettings(shopSet);
    setEnquiries(enqs);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      router.replace("/admin/login");
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/admin/login");
        return;
      }
      const isAdmin = await checkIsAdmin(user);
      if (!isAdmin) {
        await signOut(auth!);
        router.replace("/admin/login");
        return;
      }
      setAdminEmail(user.email || "Administrator");
      setAuthLoading(false);
      void loadAllData();
    });

    return () => unsub();
  }, [router, loadAllData]);

  const stats = useMemo(() => {
    const total = products.length;
    const available = products.filter((p) => p.status === "available").length;
    const reserved = products.filter((p) => p.status === "reserved").length;
    const sold = products.filter((p) => p.status === "sold").length;
    const unavailable = products.filter(
      (p) => p.status === "unavailable"
    ).length;
    const hasSamples = products.some((p) => p.isSample);
    return { total, available, reserved, sold, unavailable, hasSamples };
  }, [products]);

  const filteredManageProducts = useMemo(() => {
    return products.filter((p) => {
      if (manageCat !== "all" && p.category !== manageCat) return false;
      if (manageStatus !== "all" && p.status !== manageStatus) return false;
      if (manageQuery.trim()) {
        const q = manageQuery.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.productCode.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [products, manageCat, manageStatus, manageQuery]);

  const deployedUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://lakshminarayanjewellers.in";

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
      router.replace("/admin/login");
    }
  };

  const handleDeleteProduct = async (product: JewelleryProduct) => {
    if (
      !window.confirm(
        `Delete "${product.name}" (${product.productCode})? This will also remove its uploaded photographs.`
      )
    ) {
      return;
    }
    try {
      await deleteProduct(product.id);
      const urlsToDelete = [
        ...(product.imageUrls || []),
        ...(product.thumbnailUrls || []),
      ];
      await Promise.all(urlsToDelete.map((u) => deleteStorageFileByUrl(u)));
      showToast("ok", "Product deleted.");
      void loadAllData();
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Failed to delete product."
      );
    }
  };

  const handleQuickStatus = async (id: string, status: StockStatus) => {
    try {
      await updateProductStatus(id, status);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status } : p))
      );
      showToast("ok", `Status updated to ${status}.`);
    } catch {
      showToast("err", "Failed to update status.");
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await saveCategory({
        name: newCatName.trim(),
        slug: newCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: newCatDesc.trim(),
        imageUrl: newCatImage.trim() || "/images/cat-gold.jpg",
        order: categories.length + 1,
        active: true,
      });
      setNewCatName("");
      setNewCatDesc("");
      showToast("ok", "Category saved.");
      void loadAllData();
    } catch {
      showToast("err", "Failed to save category.");
    }
  };

  const handleCategoryImageUpload = async (file: File) => {
    try {
      const pair = await uploadJewelleryImage(file, "categories");
      setNewCatImage(pair.mainUrl);
      showToast("ok", "Category photo uploaded. Click Save to add category.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Category image upload failed."
      );
    }
  };

  const handleRestoreDefaultCategories = async () => {
    try {
      const added = await restoreDefaultCategories();
      showToast(
        "ok",
        added > 0
          ? `Restored ${added} default categories.`
          : "All default categories are already present."
      );
      void loadAllData();
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Failed to restore categories."
      );
    }
  };

  const handleDeleteCategory = async (cat: CategoryItem) => {
    if (!window.confirm(`Remove category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      showToast("ok", "Category removed.");
      void loadAllData();
    } catch {
      showToast("err", "Failed to delete category.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveShopSettings(settings);
      showToast("ok", "Shop settings updated.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleBrandingUpload = async (
    file: File,
    field: "logoUrl" | "heroImageUrl"
  ) => {
    try {
      const pair = await uploadJewelleryImage(file, "branding");
      setSettings((prev) => ({ ...prev, [field]: pair.mainUrl }));
      showToast("ok", "Image uploaded. Click Save Settings to apply.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Image upload failed."
      );
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#17110F] text-[#F5EBDD]">
        <Loader2 className="h-7 w-7 animate-spin text-[#D6B45B]" />
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: "add",
      label: "Add Jewellery",
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      id: "manage",
      label: "Manage Jewellery",
      icon: <Package className="h-4 w-4" />,
    },
    { id: "categories", label: "Categories", icon: <Tags className="h-4 w-4" /> },
    {
      id: "stock",
      label: "Stock Management",
      icon: <Boxes className="h-4 w-4" />,
    },
    {
      id: "enquiries",
      label: "Enquiries",
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      id: "settings",
      label: "Shop Settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#17110F] text-[#F5EBDD] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#D6B45B]/20 bg-[#120D0B] p-4 flex flex-col">
        <div className="mb-4 flex items-center justify-between lg:block">
          <div>
            <h1 className="font-serif text-lg font-semibold text-[#D6B45B]">
              {settings.shopName}
            </h1>
            <p className="text-[11px] text-[#C6B9A9] truncate">{adminEmail}</p>
          </div>
          <div className="flex items-center gap-2 lg:mt-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-full border border-[#D6B45B]/30 px-2.5 py-1 text-[11px] text-[#F5EBDD] hover:border-[#D6B45B]"
            >
              <span>Showroom</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign Out"
              className="inline-flex lg:hidden items-center gap-1 rounded-full border border-rose-500/30 px-2.5 py-1 text-[11px] text-rose-300"
            >
              <LogOut className="h-3 w-3" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 flex-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setEditingProduct(null);
              }}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTab === item.id
                  ? "bg-[#4B101F] text-[#D6B45B] border border-[#D6B45B]/40"
                  : "text-[#C6B9A9] hover:bg-[#241A17] hover:text-[#F5EBDD]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-4 hidden lg:flex items-center gap-2 rounded-xl border border-[#D6B45B]/20 px-3.5 py-2.5 text-xs text-[#C6B9A9] hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl">
        {toast && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-200"
                : "border-rose-500/40 bg-rose-950/50 text-rose-200"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-400" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {dataLoading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#D6B45B]" />
          </div>
        ) : (
          <>
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold">
                      Showroom Overview
                    </h2>
                    <p className="text-xs text-[#C6B9A9]">
                      Live inventory summary and showroom QR code
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {products.length === 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await seedSampleProducts();
                          showToast("ok", "Sample products added.");
                          void loadAllData();
                        }}
                        className="rounded-full border border-[#D6B45B]/40 bg-[#241A17] px-4 py-2 text-xs text-[#D6B45B] cursor-pointer"
                      >
                        Load Sample Inventory
                      </button>
                    )}
                    {stats.hasSamples && (
                      <button
                        type="button"
                        onClick={async () => {
                          await clearSampleProducts();
                          showToast("ok", "Sample products removed.");
                          void loadAllData();
                        }}
                        className="rounded-full border border-rose-500/40 bg-rose-950/30 px-4 py-2 text-xs text-rose-200 cursor-pointer"
                      >
                        Remove Sample Data
                      </button>
                    )}
                  </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  <div className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-4">
                    <p className="text-xs text-[#C6B9A9]">Total Products</p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#F5EBDD]">
                      {stats.total}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-[#241A17] p-4">
                    <p className="text-xs text-emerald-300">Available</p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-emerald-300">
                      {stats.available}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-500/20 bg-[#241A17] p-4">
                    <p className="text-xs text-amber-300">Reserved</p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-amber-300">
                      {stats.reserved}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-rose-500/20 bg-[#241A17] p-4">
                    <p className="text-xs text-rose-300">Sold</p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-rose-300">
                      {stats.sold}
                    </p>
                  </div>
                </div>

                {/* Recently Added + QR Code */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7 rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#F5EBDD]">
                      Recently Added Jewellery
                    </h3>
                    {products.length === 0 ? (
                      <p className="mt-4 text-xs text-[#C6B9A9]">
                        No jewellery uploaded yet. Use &ldquo;Add Jewellery&rdquo; to publish your first piece.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-[#D6B45B]/10">
                        {products.slice(0, 5).map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between py-2.5 text-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={p.thumbnailUrls?.[0] || p.imageUrls?.[0] || "/images/cat-gold.jpg"}
                                alt={p.name}
                                className="h-10 w-10 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#F5EBDD]">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-[#C6B9A9]">
                                  {p.productCode} • {p.category}
                                </p>
                              </div>
                            </div>
                            <span className="capitalize rounded-full border border-[#D6B45B]/20 px-2.5 py-0.5 text-[11px] text-[#D6B45B]">
                              {p.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Showroom QR Code */}
                  <div className="lg:col-span-5 rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5 flex flex-col items-center text-center">
                    <div className="flex items-center gap-2 text-[#D6B45B]">
                      <QrCode className="h-4 w-4" />
                      <h3 className="font-serif text-lg font-semibold text-[#F5EBDD]">
                        Showroom QR Code
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-[#C6B9A9]">
                      Print for showroom counters, visiting cards, and packaging.
                    </p>
                    <div className="mt-4 rounded-xl bg-white p-3">
                      <QRCodeSVG
                        value={deployedUrl}
                        size={148}
                        fgColor="#310D17"
                        bgColor="#FFFFFF"
                      />
                    </div>
                    <p className="mt-3 break-all font-mono text-[11px] text-[#D6B45B]">
                      {deployedUrl}
                    </p>
                    <p className="mt-1 text-[10px] text-[#C6B9A9]">
                      Configured via NEXT_PUBLIC_SITE_URL
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ADD JEWELLERY */}
            {activeTab === "add" && (
              <div className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5 sm:p-6">
                <h2 className="mb-4 font-serif text-2xl font-semibold">
                  Add New Jewellery Piece
                </h2>
                <ProductForm
                  categories={categories}
                  onSaved={() => {
                    showToast("ok", "Jewellery published to showroom!");
                    setActiveTab("manage");
                    void loadAllData();
                  }}
                />
              </div>
            )}

            {/* 3. MANAGE JEWELLERY */}
            {activeTab === "manage" && (
              <div className="space-y-5">
                {editingProduct ? (
                  <div className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5 sm:p-6">
                    <h2 className="mb-4 font-serif text-2xl font-semibold">
                      Edit {editingProduct.name}
                    </h2>
                    <ProductForm
                      categories={categories}
                      editingProduct={editingProduct}
                      onSaved={() => {
                        setEditingProduct(null);
                        showToast("ok", "Product updated.");
                        void loadAllData();
                      }}
                      onCancel={() => setEditingProduct(null)}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                      <h2 className="font-serif text-2xl font-semibold">
                        Manage Jewellery ({filteredManageProducts.length})
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D6B45B]" />
                          <input
                            type="search"
                            value={manageQuery}
                            onChange={(e) => setManageQuery(e.target.value)}
                            placeholder="Search name or code..."
                            className="rounded-full border border-[#D6B45B]/25 bg-[#241A17] py-1.5 pl-8 pr-3 text-xs text-[#F5EBDD]"
                          />
                        </div>
                        <select
                          value={manageCat}
                          onChange={(e) => setManageCat(e.target.value)}
                          className="rounded-full border border-[#D6B45B]/25 bg-[#241A17] px-3 py-1.5 text-xs"
                        >
                          <option value="all">All Categories</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={manageStatus}
                          onChange={(e) => setManageStatus(e.target.value)}
                          className="rounded-full border border-[#D6B45B]/25 bg-[#241A17] px-3 py-1.5 text-xs"
                        >
                          <option value="all">All Statuses</option>
                          <option value="available">Available</option>
                          <option value="reserved">Reserved</option>
                          <option value="sold">Sold</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {filteredManageProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#D6B45B]/20 bg-[#241A17] p-3.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={
                                p.thumbnailUrls?.[0] ||
                                p.imageUrls?.[0] ||
                                "/images/cat-gold.jpg"
                              }
                              alt={p.name}
                              className="h-14 w-14 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-serif text-base font-semibold text-[#F5EBDD] truncate">
                                {p.name}
                              </p>
                              <p className="text-xs text-[#C6B9A9]">
                                <span className="font-mono text-[#D6B45B]">
                                  {p.productCode}
                                </span>{" "}
                                • {p.category} • {p.purity}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <select
                              value={p.status}
                              onChange={(e) =>
                                handleQuickStatus(
                                  p.id,
                                  e.target.value as StockStatus
                                )
                              }
                              className="rounded-lg border border-[#D6B45B]/25 bg-[#17110F] px-2.5 py-1.5 text-xs text-[#F5EBDD]"
                            >
                              <option value="available">Available</option>
                              <option value="reserved">Reserved</option>
                              <option value="sold">Sold</option>
                              <option value="unavailable">
                                Temporarily Unavailable
                              </option>
                            </select>

                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              aria-label={`Edit ${p.name}`}
                              className="rounded-lg border border-[#D6B45B]/30 p-2 text-[#D6B45B] hover:bg-[#4B101F] cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              aria-label={`Delete ${p.name}`}
                              className="rounded-lg border border-rose-500/30 p-2 text-rose-300 hover:bg-rose-950/60 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 4. CATEGORIES */}
            {activeTab === "categories" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-semibold">
                    Manage Categories
                  </h2>
                  <button
                    type="button"
                    onClick={handleRestoreDefaultCategories}
                    className="rounded-full border border-[#D6B45B]/40 bg-[#241A17] px-4 py-2 text-xs text-[#D6B45B] hover:bg-[#4B101F] transition-colors cursor-pointer"
                  >
                    Restore Default Categories
                  </button>
                </div>

                <form
                  onSubmit={handleAddCategory}
                  className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5 grid gap-4 sm:grid-cols-3 items-end"
                >
                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Decorations"
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3 py-2 text-sm text-[#F5EBDD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Description
                    </label>
                    <input
                      type="text"
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      placeholder="Short category subtitle"
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3 py-2 text-sm text-[#F5EBDD]"
                    />
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <input
                      type="text"
                      value={newCatImage}
                      onChange={(e) => setNewCatImage(e.target.value)}
                      placeholder="/images/cat-gold.jpg"
                      className="min-w-0 flex-1 rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3 py-2 text-sm text-[#F5EBDD]"
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D6B45B]/35 bg-[#17110F] px-3 py-2 text-xs text-[#D6B45B] hover:border-[#D6B45B]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleCategoryImageUpload(f);
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-[#D6B45B] px-4 py-2 text-xs font-semibold text-[#17110F] cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </form>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-xl border border-[#D6B45B]/20 bg-[#241A17] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={cat.imageUrl || "/images/cat-gold.jpg"}
                          alt={cat.name}
                          className="h-12 w-12 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-serif text-sm font-semibold text-[#F5EBDD]">
                            {cat.name}
                          </p>
                          <p className="truncate text-[11px] text-[#C6B9A9]">
                            {cat.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-950/60 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. STOCK MANAGEMENT */}
            {activeTab === "stock" && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    Stock Management
                  </h2>
                  <p className="text-xs text-[#C6B9A9]">
                    Update availability statuses. Sold items are preserved here and hidden from the public available catalogue.
                  </p>
                </div>

                <div className="grid gap-3">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#241A17] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#F5EBDD]">
                          {p.name}{" "}
                          <span className="ml-1 font-mono text-xs text-[#D6B45B]">
                            ({p.productCode})
                          </span>
                        </p>
                        <p className="text-xs text-[#C6B9A9]">{p.category}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            "available",
                            "reserved",
                            "sold",
                            "unavailable",
                          ] as StockStatus[]
                        ).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleQuickStatus(p.id, st)}
                            className={`rounded-full px-3 py-1 text-xs capitalize transition-colors cursor-pointer ${
                              p.status === st
                                ? "bg-[#D6B45B] font-semibold text-[#17110F]"
                                : "border border-[#D6B45B]/20 bg-[#17110F] text-[#C6B9A9] hover:border-[#D6B45B]"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. ENQUIRIES */}
            {activeTab === "enquiries" && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    WhatsApp Enquiry Clicks
                  </h2>
                  <p className="text-xs text-[#C6B9A9]">
                    Anonymous interest tracking for customer WhatsApp clicks (no personal data stored).
                  </p>
                </div>

                {enquiries.length === 0 ? (
                  <div className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-8 text-center text-sm text-[#C6B9A9]">
                    No enquiry clicks recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#D6B45B]/15 rounded-2xl border border-[#D6B45B]/20 bg-[#241A17]">
                    {enquiries.map((eq) => (
                      <div
                        key={eq.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[#F5EBDD]">
                            {eq.productName}{" "}
                            <span className="font-mono text-[#D6B45B]">
                              ({eq.productCode})
                            </span>
                          </p>
                          <p className="text-[#C6B9A9]">
                            {eq.category} • Source: {eq.source}
                          </p>
                        </div>
                        <span className="text-[#C6B9A9]">
                          {new Date(eq.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 7. SHOP SETTINGS */}
            {activeTab === "settings" && (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-5 sm:p-6 space-y-5"
              >
                <h2 className="font-serif text-2xl font-semibold">
                  Showroom Settings
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Shop Name
                    </label>
                    <input
                      type="text"
                      value={settings.shopName}
                      onChange={(e) =>
                        setSettings({ ...settings, shopName: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Proprietor / Owner Name
                    </label>
                    <input
                      type="text"
                      value={settings.ownerName || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, ownerName: e.target.value })
                      }
                      placeholder="e.g. Mintu Mondal"
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      WhatsApp Contact Number
                    </label>
                    <input
                      type="text"
                      value={settings.whatsappNumber}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          whatsappNumber: e.target.value,
                        })
                      }
                      placeholder="e.g. 9564856600"
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Brand Tagline
                    </label>
                    <input
                      type="text"
                      value={settings.tagline}
                      onChange={(e) =>
                        setSettings({ ...settings, tagline: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Showroom Address
                    </label>
                    <input
                      type="text"
                      value={settings.address}
                      onChange={(e) =>
                        setSettings({ ...settings, address: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Showroom Opening Hours
                    </label>
                    <input
                      type="text"
                      value={settings.openingHours || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          openingHours: e.target.value,
                        })
                      }
                      placeholder="9:00 AM – 1:30 PM & 5:00 PM – 10:00 PM (Open All 7 Days)"
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Google Maps URL
                    </label>
                    <input
                      type="url"
                      value={settings.googleMapsUrl}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          googleMapsUrl: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Logo Image
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D6B45B]/30 bg-[#17110F] px-4 py-2 text-xs text-[#F5EBDD]">
                      <Upload className="h-3.5 w-3.5 text-[#D6B45B]" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleBrandingUpload(f, "logoUrl");
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#D6B45B]">
                      Hero Banner Image
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D6B45B]/30 bg-[#17110F] px-4 py-2 text-xs text-[#F5EBDD]">
                      <Upload className="h-3.5 w-3.5 text-[#D6B45B]" />
                      <span>Upload Hero Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleBrandingUpload(f, "heroImageUrl");
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <label className="flex items-center gap-3 text-xs text-[#F5EBDD] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showSoldInCatalogue}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        showSoldInCatalogue: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#D6B45B]"
                  />
                  <span>
                    Show &ldquo;Sold&rdquo; pieces in public catalogue (clearly labelled as Sold)
                  </span>
                </label>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-6 py-2.5 text-sm font-semibold text-[#17110F] cursor-pointer"
                  >
                    {savingSettings && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Save Showroom Settings</span>
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
