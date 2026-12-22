import API_BASE_URL from '../api';
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { buildVariantMatrix, listVariantOptions, parseOptionList } from "../utils/productVariants";
import "./AddProduct.css"; // Reuse styling

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "",
    category: "",
    price: "",
    baseColor: "",
    materialComposition: "",
    taxPercentage: "",
    description: "",
  });
  const [sizeList, setSizeList] = useState("");
  const [colorList, setColorList] = useState("");
  const [variants, setVariants] = useState([]);
  const [colorImageFiles, setColorImageFiles] = useState({});
  const [image, setImage] = useState(null);
  const [currentImage, setCurrentImage] = useState("");
  const [loading, setLoading] = useState(true);

  const adminEmail = "admin@gmail.com";

  useEffect(() => {
    // Fetch categories
    fetch(`${API_BASE_URL}/categories`)
      .then((res) => res.json())
      .then((data) => setCategories(data));

    // Fetch product details
    fetch(`${API_BASE_URL}/products/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setForm({
          name: data.name,
          category: data.category,
          price: data.price,
          baseColor: data.baseColor || "",
          materialComposition: data.materialComposition || "",
          taxPercentage: data.taxPercentage || 0,
          description: data.description || "",
        });
        const productVariants = Array.isArray(data.variants) ? data.variants : [];
        const existingVariants = productVariants.map((variant) => ({
            size: variant.size || "",
            color: variant.color || "",
            stock: String(variant.stock ?? 0),
            image: variant.image || "",
          }));
        const sizes = listVariantOptions(existingVariants, "size");
        const baseColor = data.baseColor || "";
        const colors = listVariantOptions(existingVariants, "color")
          .filter((color) => color.toLowerCase() !== baseColor.trim().toLowerCase());
        setVariants(buildVariantMatrix(
          sizes.join(", "),
          [baseColor, colors.join(", ")].filter(Boolean).join(", "),
          existingVariants
        ));
        setSizeList(sizes.join(", "));
        setColorList(colors.join(", "));
        setCurrentImage(data.image);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch product", err);
        setLoading(false);
      });
  }, [id]);

  const updateVariant = (index, field, value) => {
    setVariants((current) => current.map((variant, row) =>
      row === index ? { ...variant, [field]: value } : variant
    ));
  };

  const updateOptions = (field, value) => {
    const nextSizes = field === "sizes" ? value : sizeList;
    const nextColors = field === "colors" ? value : colorList;
    if (field === "sizes") setSizeList(value);
    else setColorList(value);
    const allColors = [form.baseColor, nextColors].filter(Boolean).join(", ");
    setVariants((current) => buildVariantMatrix(nextSizes, allColors, current));
  };

  const updateBaseColor = (value) => {
    setForm((current) => ({ ...current, baseColor: value }));
    const allColors = [value, colorList].filter(Boolean).join(", ");
    setVariants((current) => buildVariantMatrix(sizeList, allColors, current));
  };

  const handleSubmit = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Your admin session is missing. Please log in again before updating the product.");
      return;
    }

    const formData = new FormData();
    formData.append("name", form.name);
    formData.append("category", form.category);
    formData.append("price", form.price);
    formData.append("baseColor", form.baseColor);
    formData.append("materialComposition", form.materialComposition);
    formData.append("taxPercentage", form.taxPercentage);
    formData.append("description", form.description);
    formData.append("email", adminEmail);
    const uploadedColorImages = new Map();
    variants.forEach((variant, index) => {
      const colorKey = variant.color.trim().toLowerCase();
      const file = colorImageFiles[colorKey];
      if (colorKey !== form.baseColor.trim().toLowerCase() &&
          file && !uploadedColorImages.has(colorKey)) {
        formData.append("variantImages", file);
        uploadedColorImages.set(colorKey, index);
      }
    });
    formData.append("variantImageIndexes", JSON.stringify([...uploadedColorImages.values()]));
    formData.append("variants", JSON.stringify(variants.map((variant, index) => {
      const uploadedIndex = uploadedColorImages.get(variant.color.trim().toLowerCase());
      return {
        ...variant,
        ...(uploadedIndex !== undefined && uploadedIndex !== index ? { image: "" } : {}),
      };
    })));
    if (image) {
      formData.append("image", image);
    }

    try {
      const res = await fetch(`${API_BASE_URL}/admin/product/${id}`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData,
      });
      const responseText = await res.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error("Product update returned a non-JSON response", parseError);
        alert(`Product update failed (HTTP ${res.status}). Check the backend logs.`);
        return;
      }

      if (res.ok) {
        alert("Product updated successfully!");
        navigate("/admin/remove-product");
      } else if (res.status === 401) {
        alert("Your admin session has expired or is invalid. Please log in again, then retry saving.");
      } else {
        alert(data.message || "Failed to update product");
      }
    } catch (error) {
      console.error("Failed to update product", error);
      alert("Unable to reach the server. Please try again.");
    }
  };

  if (loading) return <div className="add-product-page"><h2>Loading...</h2></div>;

  return (
    <div className="add-product-page">
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h2>Edit Product</h2>

      <div className="product-form">
        <label>Product Name</label>
        <input
          placeholder="Product name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <label>Category</label>
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>{c.name}</option>
          ))}
        </select>

        <label>Price (₹)</label>
        <input
          type="number"
          placeholder="Price"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
        />

        <label>
          Original product color
          <input
            aria-label="Original product color"
            placeholder="For example: White"
            value={form.baseColor}
            onChange={(e) => updateBaseColor(e.target.value)}
          />
        </label>

        <label>Material Composition</label>
        <input
          aria-label="Material composition"
          placeholder="For example: 100% Cotton"
          value={form.materialComposition}
          onChange={(e) => setForm({ ...form, materialComposition: e.target.value })}
        />

        <label>Tax Percentage (%)</label>
        <input
          type="number"
          placeholder="Tax Percentage"
          value={form.taxPercentage}
          onChange={(e) => setForm({ ...form, taxPercentage: e.target.value })}
        />

        <section className="variant-editor">
          <h3>Sizes, colors & stock</h3>
          <p>Sizes can be letters or numbers; separate them with commas. Enter additional colors separately. The original color uses the main product image. Stock is set for every generated size/color combination.</p>
          <label>
            Sizes
            <input
              aria-label="Product sizes"
              placeholder="For example: S, M, L, XL or 38, 40, 42"
              value={sizeList}
              onChange={(e) => updateOptions("sizes", e.target.value)}
            />
          </label>
          <label>
            Additional colors
            <input
              aria-label="Additional product colors"
              placeholder="For example: Blue, Red"
              value={colorList}
              onChange={(e) => updateOptions("colors", e.target.value)}
            />
          </label>
          {parseOptionList(colorList).map((color) => {
            const key = color.trim().toLowerCase();
            const currentImage = variants.find((variant) =>
              variant.color.trim().toLowerCase() === key && variant.image
            )?.image;
            return (
              <label key={key}>
                Image for {color}
                <input
                  type="file"
                  accept="image/*"
                  aria-label={`Image for ${color}`}
                  onChange={(e) => setColorImageFiles((current) => ({
                    ...current,
                    [key]: e.target.files[0] || null,
                  }))}
                />
                {currentImage && (
                  <img
                    src={`${API_BASE_URL}${currentImage}`}
                    alt={`${color} product`}
                    style={{ width: "80px", borderRadius: "8px" }}
                  />
                )}
                {colorImageFiles[key] && <small>Selected: {colorImageFiles[key].name}</small>}
              </label>
            );
          })}
          {variants.length > 0 && (
            <div className="variant-stock-list">
              <div className="variant-stock-row variant-stock-header">
                <span>Size</span>
                <span>Color</span>
                <span>Stock</span>
              </div>
              {variants.map((variant, index) => (
                <div className="variant-stock-row" key={`${variant.size}-${variant.color}`}>
                  <span>{variant.size || "Any"}</span>
                  <span>{variant.color || "Any"}</span>
                  <input
                    aria-label={`Stock for ${variant.size || "any size"} ${variant.color || "any color"}`}
                    type="number"
                    min="0"
                    step="1"
                    value={variant.stock}
                    onChange={(e) => updateVariant(index, "stock", e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <label>Current Image</label>
        {currentImage && (
            <img 
                src={`${API_BASE_URL}${currentImage}`} 
                alt="current" 
                style={{ width: '100px', borderRadius: '8px', marginBottom: '10px' }} 
            />
        )}

        <label className="upload-label">Change Product Image (Optional)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files[0])}
        />

        <label>Description</label>
        <textarea
          placeholder="Description"
          value={form.description}
          onChange={(e) =>
            setForm({ ...form, description: e.target.value })
          }
        />

        <button onClick={handleSubmit}>Update Product</button>
      </div>
    </div>
  );
};

export default EditProduct;



