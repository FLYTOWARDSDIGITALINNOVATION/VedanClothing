import API_BASE_URL from "../api";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { resolveCategoryImageUrl } from "../utils/categoryImages";
import "./AddCategory.css";

const AddCategory = () => {
  const [name, setName] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [categories, setCategories] = useState([]);
  const [categorySearch, setCategorySearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/categories`);
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(removeImage ? "" : resolveCategoryImageUrl(existingImage));
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile, existingImage, removeImage]);

  const resetForm = () => {
    setName("");
    setImageFile(null);
    setExistingImage("");
    setRemoveImage(false);
    setPreviewUrl("");
    setEditId(null);
    setErrorMsg("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      setRemoveImage(false);
    }
  };

  const handleRemovePreview = () => {
    setImageFile(null);
    setRemoveImage(true);
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg("Please enter a category name.");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    const token = localStorage.getItem("token");

    try {
      const formData = new FormData();
      formData.append("name", trimmedName);
      if (imageFile) {
        formData.append("image", imageFile);
      } else if (editId && removeImage) {
        formData.append("removeImage", "true");
      }

      const url = editId
        ? `${API_BASE_URL}/admin/category/${editId}`
        : `${API_BASE_URL}/admin/category`;

      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to save category.");
        return;
      }

      resetForm();
      await fetchCategories();
    } catch (err) {
      console.error("Failed to save category:", err);
      setErrorMsg("Unable to reach server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (cat) => {
    setEditId(cat._id);
    setName(cat.name || "");
    setImageFile(null);
    setExistingImage(cat.image || "");
    setRemoveImage(false);
    setErrorMsg("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/category/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.message || "Failed to delete category.");
        return;
      }
      if (editId === id) {
        resetForm();
      }
      await fetchCategories();
    } catch (err) {
      console.error("Failed to delete category:", err);
      setErrorMsg("Unable to reach server. Please try again.");
    }
  };

  const filteredCategories = categories.filter((category) =>
    (category.name || "").toLowerCase().includes(categorySearch.trim().toLowerCase())
  );

  return (
    <div className="add-category-page">
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h2>{editId ? "Edit Category" : "Add Category"}</h2>

      <form className="category-form" onSubmit={handleSubmit}>
        <div className="category-form-inputs">
          <input
            type="text"
            placeholder="Category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label className="category-file-label">
            <span>{imageFile ? imageFile.name : "Upload Category Image"}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
          </label>
        </div>

        {previewUrl && (
          <div className="category-preview-row">
            <div className="category-preview-arch">
              <img src={previewUrl} alt="Category preview" />
            </div>
            <button
              type="button"
              className="remove-img-btn"
              onClick={handleRemovePreview}
            >
              Remove Image
            </button>
          </div>
        )}

        {errorMsg && <p className="category-error">{errorMsg}</p>}

        <div className="category-form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : editId ? "Update Category" : "Add Category"}
          </button>
          {editId && (
            <button type="button" className="cancel-edit-btn" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <h3 className="list-title">Category Lists</h3>

      <div className="category-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search categories"
          placeholder="Search categories..."
          value={categorySearch}
          onChange={(e) => setCategorySearch(e.target.value)}
        />
      </div>

      <ul className="category-list">
        {filteredCategories.length === 0 ? (
          <li className="category-search-empty">No categories found.</li>
        ) : filteredCategories.map((cat) => {
          const imgUrl = resolveCategoryImageUrl(cat.image);
          return (
            <li key={cat._id} className="category-item">
              <div className="category-item-info">
                <div className="category-thumb-arch">
                  {imgUrl ? (
                    <img src={imgUrl} alt={cat.name} />
                  ) : (
                    <span className="category-thumb-placeholder">
                      {(cat.name || "C").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <span>{cat.name}</span>
              </div>

              <div className="actions">
                <button
                  type="button"
                  className="edit-btn"
                  onClick={() => handleEdit(cat)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDelete(cat._id)}
                >
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default AddCategory;
