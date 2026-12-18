"use client";

import React, { useState } from "react";
import { Upload, X, Loader2, Sparkles, AlertCircle } from "lucide-react";
import {
  CategoryItem,
  JewelleryProduct,
  StockStatus,
} from "@/types/jewellery";
import { JEWELLERY_TYPES, PURITY_OPTIONS } from "@/lib/constants";
import {
  deleteStorageFileByUrl,
  uploadJewelleryImage,
  validateImageFile,
} from "@/lib/imageCompression";
import { createProduct, updateProduct } from "@/lib/firestore";

interface ProductFormProps {
  categories: CategoryItem[];
  editingProduct?: JewelleryProduct | null;
  onSaved: () => void;
  onCancel?: () => void;
}

interface PendingImage {
  file: File;
  previewUrl: string;
}

function generateProductCode(category: string): string {
  const prefix = category.slice(0, 2).toUpperCase() || "LN";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LN-${prefix}-${rand}`;
}

export default function ProductForm({
  categories,
  editingProduct,
  onSaved,
  onCancel,
}: ProductFormProps) {
  const initialCat = editingProduct?.category || categories[0]?.name || "Gold";

  const [name, setName] = useState(editingProduct?.name || "");
  const [productCode, setProductCode] = useState(
    editingProduct?.productCode || generateProductCode(initialCat)
  );
  const [category, setCategory] = useState(initialCat);
  const [jewelleryType, setJewelleryType] = useState(
    editingProduct?.jewelleryType || "Necklace"
  );
  const [material, setMaterial] = useState(
    editingProduct?.material || initialCat
  );
  const [purity, setPurity] = useState(editingProduct?.purity || "22K (916)");
  const [grossWeight, setGrossWeight] = useState(
    editingProduct?.grossWeight !== null && editingProduct?.grossWeight !== undefined
      ? String(editingProduct.grossWeight)
      : ""
  );
  const [netMaterialWeight, setNetMaterialWeight] = useState(
    editingProduct?.netMaterialWeight !== null &&
      editingProduct?.netMaterialWeight !== undefined
      ? String(editingProduct.netMaterialWeight)
      : ""
  );
  const [stoneWeight, setStoneWeight] = useState(
    editingProduct?.stoneWeight !== null && editingProduct?.stoneWeight !== undefined
      ? String(editingProduct.stoneWeight)
      : ""
  );
  const [description, setDescription] = useState(
    editingProduct?.description || ""
  );
  const [status, setStatus] = useState<StockStatus>(
    editingProduct?.status || "available"
  );
  const [featured, setFeatured] = useState<boolean>(
    editingProduct?.featured ?? false
  );

  // Existing images (when editing)
  const [existingImages, setExistingImages] = useState<string[]>(
    editingProduct?.imageUrls || []
  );
  const [existingThumbs, setExistingThumbs] = useState<string[]>(
    editingProduct?.thumbnailUrls || []
  );
  const [removedUrls, setRemovedUrls] = useState<string[]>([]);

  // New local files queued for compression & upload
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files || []);
    const valid: PendingImage[] = [];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        setError(err);
        continue;
      }
      valid.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPendingImages((prev) => [...prev, ...valid]);
    e.target.value = "";
  };

  const removePendingImage = (idx: number) => {
    setPendingImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const removeExistingImage = (idx: number) => {
    const mainUrl = existingImages[idx];
    const thumbUrl = existingThumbs[idx];
    if (mainUrl) setRemovedUrls((prev) => [...prev, mainUrl]);
    if (thumbUrl) setRemovedUrls((prev) => [...prev, thumbUrl]);

    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
    setExistingThumbs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddManualUrl = () => {
    let trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("/")) {
      setError("Please enter a valid https:// image URL.");
      return;
    }

    // Auto-extract direct image URL if user pasted a Google Images /imgres link
    try {
      if (trimmed.includes("google.") && trimmed.includes("imgurl=")) {
        const parsed = new URL(trimmed);
        const extracted = parsed.searchParams.get("imgurl");
        if (extracted && extracted.startsWith("http")) {
          trimmed = extracted;
        }
      }
    } catch {
      // Keep original URL if parsing fails
    }

    setError(null);
    const probe = new window.Image();
    probe.referrerPolicy = "no-referrer";
    probe.onload = () => {
      setExistingImages((prev) => [...prev, trimmed]);
      setExistingThumbs((prev) => [...prev, trimmed]);
      setManualImageUrl("");
    };
    probe.onerror = () => {
      setError(
        "This link is not a direct image (or the site blocks hotlinking). Right-click the image → 'Copy Image Address', or use 'Add Photos' to upload."
      );
    };
    probe.src = trimmed;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !productCode.trim() || !category.trim()) {
      setError("Product name, unique product code, and category are required.");
      return;
    }

    if (existingImages.length === 0 && pendingImages.length === 0) {
      setError("Please upload at least one product photograph.");
      return;
    }

    setSaving(true);
    setUploadProgress(0);

    const uploadedMains: string[] = [];
    const uploadedThumbs: string[] = [];

    try {
      const folderId = editingProduct?.id || productCode.trim().toLowerCase();
      for (let i = 0; i < pendingImages.length; i++) {
        const item = pendingImages[i];
        const pair = await uploadJewelleryImage(
          item.file,
          `products/${folderId}`,
          (pct) => {
            const overall = Math.round(
              ((i + pct / 100) / pendingImages.length) * 100
            );
            setUploadProgress(overall);
          }
        );
        uploadedMains.push(pair.mainUrl);
        uploadedThumbs.push(pair.thumbnailUrl);
        URL.revokeObjectURL(item.previewUrl);
      }

      const finalImages = [...existingImages, ...uploadedMains];
      const finalThumbs = [...existingThumbs, ...uploadedThumbs];

      const payload = {
        productCode: productCode.trim().toUpperCase(),
        name: name.trim(),
        category: category.trim(),
        jewelleryType: jewelleryType.trim(),
        material: material.trim(),
        purity: purity.trim(),
        grossWeight: grossWeight ? Number(grossWeight) : null,
        netMaterialWeight: netMaterialWeight ? Number(netMaterialWeight) : null,
        stoneWeight: stoneWeight ? Number(stoneWeight) : null,
        description: description.trim(),
        imageUrls: finalImages,
        thumbnailUrls: finalThumbs,
        status,
        featured,
        isSample: false,
      };

      if (editingProduct && !editingProduct.id.startsWith("sample-")) {
        await updateProduct(editingProduct.id, payload);
      } else {
        await createProduct(payload);
      }

      // Clean up obsolete storage files
      if (removedUrls.length > 0) {
        await Promise.all(removedUrls.map((u) => deleteStorageFileByUrl(u)));
      }

      onSaved();
    } catch (err) {
      // Prevent orphaned files if Firestore save fails after image upload
      const orphaned = [...uploadedMains, ...uploadedThumbs];
      if (orphaned.length > 0) {
        await Promise.all(orphaned.map((u) => deleteStorageFileByUrl(u)));
      }
      const msg =
        err instanceof Error ? err.message : "Failed to save product.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Product Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Traditional Gold Sitahar Necklace"
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Unique Product Code *
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={productCode}
              onChange={(e) => setProductCode(e.target.value.toUpperCase())}
              placeholder="LN-G-1025"
              className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 font-mono text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setProductCode(generateProductCode(category))}
              className="shrink-0 rounded-xl border border-[#D6B45B]/30 bg-[#310D17] px-3 text-xs text-[#D6B45B] hover:bg-[#4B101F] cursor-pointer"
            >
              Auto
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Category *
          </label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              if (!editingProduct) {
                setMaterial(e.target.value === "Bridal" ? "Gold" : e.target.value);
              }
            }}
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Jewellery Type
          </label>
          <select
            value={jewelleryType}
            onChange={(e) => setJewelleryType(e.target.value)}
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          >
            {JEWELLERY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Primary Material
          </label>
          <input
            type="text"
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            placeholder="Gold / Diamond / Silver / Pearl"
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Purity
          </label>
          <select
            value={purity}
            onChange={(e) => setPurity(e.target.value)}
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          >
            {PURITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Approximate Weight Fields (NO PRICING) */}
      <div className="rounded-xl border border-[#D6B45B]/15 bg-[#17110F]/60 p-4">
        <p className="mb-3 text-xs font-medium text-[#D6B45B]">
          Approximate Material Weights (Displayed as approximate; leave blank if on enquiry)
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[#C6B9A9]">
              Approx. Gross Weight (g)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={grossWeight}
              onChange={(e) => setGrossWeight(e.target.value)}
              placeholder="e.g. 18.5"
              className="w-full rounded-lg border border-[#D6B45B]/20 bg-[#241A17] px-3 py-2 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#C6B9A9]">
              Approx. Net Material Weight (g)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={netMaterialWeight}
              onChange={(e) => setNetMaterialWeight(e.target.value)}
              placeholder="e.g. 17.8"
              className="w-full rounded-lg border border-[#D6B45B]/20 bg-[#241A17] px-3 py-2 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#C6B9A9]">
              Approx. Diamond / Stone Weight (ct)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={stoneWeight}
              onChange={(e) => setStoneWeight(e.target.value)}
              placeholder="e.g. 0.45"
              className="w-full rounded-lg border border-[#D6B45B]/20 bg-[#241A17] px-3 py-2 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
          Short Description
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe craftsmanship, occasion, finish, or stone details..."
          className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
        />
      </div>

      {/* Availability & Featured */}
      <div className="grid gap-4 sm:grid-cols-2 items-center">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#D6B45B]">
            Availability Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StockStatus)}
            className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
          >
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
            <option value="unavailable">Temporarily Unavailable</option>
          </select>
        </div>

        <label className="flex items-center gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#17110F] px-4 py-3 cursor-pointer mt-4 sm:mt-5">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-[#D6B45B]"
          />
          <div className="flex items-center gap-1.5 text-sm text-[#F5EBDD]">
            <Sparkles className="h-4 w-4 text-[#D6B45B]" />
            <span>Featured Collection Piece</span>
          </div>
        </label>
      </div>

      {/* Image Upload & Previews */}
      <div>
        <label className="mb-2 block text-xs font-medium text-[#D6B45B]">
          Product Photographs * (Auto-compressed to WebP ~1200px + 400px thumb)
        </label>

        <div className="flex flex-wrap gap-3">
          {existingImages.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative h-24 w-24 overflow-hidden rounded-xl border border-[#D6B45B]/30 bg-[#17110F]"
            >
              <img
                src={url}
                alt="Existing"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeExistingImage(idx)}
                aria-label="Remove existing image"
                className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-rose-700 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}

          {pendingImages.map((item, idx) => (
            <div
              key={item.previewUrl}
              className="relative h-24 w-24 overflow-hidden rounded-xl border border-emerald-500/40 bg-[#17110F]"
            >
              <img
                src={item.previewUrl}
                alt="Preview"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removePendingImage(idx)}
                aria-label="Remove queued image"
                className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-rose-700 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}

          <label className="flex h-24 w-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D6B45B]/40 bg-[#17110F]/60 text-xs text-[#C6B9A9] hover:border-[#D6B45B] hover:text-[#D6B45B] transition-colors">
            <Upload className="mb-1 h-5 w-5" />
            <span>Add Photos</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="url"
            value={manualImageUrl}
            onChange={(e) => setManualImageUrl(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            className="flex-1 rounded-xl border border-[#D6B45B]/20 bg-[#17110F] px-3 py-2 text-xs text-[#F5EBDD] placeholder:text-[#C6B9A9]/50 focus:border-[#D6B45B] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddManualUrl}
            className="shrink-0 rounded-xl border border-[#D6B45B]/35 bg-[#310D17] px-3.5 py-2 text-xs font-medium text-[#D6B45B] hover:bg-[#4B101F] cursor-pointer"
          >
            Add URL
          </button>
        </div>
      </div>

      {saving && uploadProgress > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-[#C6B9A9]">
            <span>Compressing &amp; uploading photographs...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#17110F]">
            <div
              className="h-full bg-[#D6B45B] transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#D6B45B]/30 px-5 py-2.5 text-xs font-medium text-[#C6B9A9] hover:text-[#F5EBDD] cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-6 py-2.5 text-sm font-semibold text-[#17110F] hover:bg-[#e2c574] disabled:opacity-60 cursor-pointer"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{editingProduct ? "Save Changes" : "Publish Jewellery"}</span>
        </button>
      </div>
    </form>
  );
}
