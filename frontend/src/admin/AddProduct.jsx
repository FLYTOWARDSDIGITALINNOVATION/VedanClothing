import API_BASE_URL from '../api';
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildVariantMatrix, parseOptionList } from "../utils/productVariants";
import "./AddProduct.css";

const AddProduct = () => {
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

  const adminEmail = "admin@gmail.com";
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_BASE_URL}/categories`)
      .then((res) => res.json())
      .then((data) => setCategories(data));
  }, []);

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
    if (image) formData.append("image", image);

    let res;
    try {
      res = await fetch(`${API_BASE_URL}/admin/product`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData,
      });
    } catch (error) {
      console.error("Failed to create product", error);
      alert("Unable to reach the server. Please check that the backend is running.");
      return;
    }

    const responseText = await res.text();
    let data;
    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch (error) {
      console.error("Product creation returned a non-JSON response", error);
      alert(`Product creation failed (HTTP ${res.status}). Check the backend logs.`);
      return;
    }
    if (!res.ok) {
      alert(data.message || "Failed to add product");
      return;
    }
    alert("Product added successfully!");
    navigate("/admin/remove-product");
  };

  return (
    <div className="add-product-page">

      {/* Back Button */}
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h2>Add Product</h2>

      <div className="product-form">

        <input
          placeholder="Product name"
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <select
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>{c.name}</option>
          ))}
        </select>

        <input
          type="number"
          placeholder="Price (₹)"
          onWheel={(e) => e.currentTarget.blur()}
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

        <label>
          Material composition
          <input
            aria-label="Material composition"
            placeholder="For example: 100% Cotton"
            value={form.materialComposition}
            onChange={(e) => setForm({ ...form, materialComposition: e.target.value })}
          />
        </label>

        <input
          type="number"
          placeholder="Tax Percentage (%)"
          onWheel={(e) => e.currentTarget.blur()}
          onChange={(e) => setForm({ ...form, taxPercentage: e.target.value })}
        />

        {/* Image Upload */}
        <label className="upload-label">Upload Product Image</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files[0])}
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

        <textarea
          placeholder="Description"
          onChange={(e) =>
            setForm({ ...form, description: e.target.value })
          }
        />

        <button onClick={handleSubmit}>Add Product</button>
      </div>
    </div>
  );
};

export default AddProduct;



