import React, { useState, useRef } from "react";
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { createProduct } from "../utils/api";

const CreateProduct = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    type: "physical",
    sizes: ["M"],
    colors: ["#000000"],
    stock: 0,
    tags: [],
    images: [],
  });

  const [loading, setLoading] = useState(false);

  const handleInputChange = (field) => (e) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleTypeChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      type: e.target.value,
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);

    setFormData((prev) => ({
      ...prev,
      images: files.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      })),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Please enter a product name.");
      return;
    }

    if (!formData.price || Number(formData.price) <= 0) {
      alert("Please enter a valid price.");
      return;
    }

    if (!formData.description.trim()) {
      alert("Please enter a description.");
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();

      data.append("name", formData.name.trim());
      data.append("description", formData.description.trim());
      data.append("price", String(formData.price));
      data.append("type", formData.type);

      data.append(
        "stock",
        formData.type === "physical"
          ? String(formData.stock || 0)
          : "0"
      );

      data.append(
        "tags",
        JSON.stringify(formData.tags)
      );

      data.append(
        "sizes",
        JSON.stringify(
          formData.type === "physical"
            ? formData.sizes
            : []
        )
      );

      data.append(
        "colors",
        JSON.stringify(
          formData.type === "physical"
            ? formData.colors
            : []
        )
      );

      // Add image files
      formData.images.forEach((image) => {
        if (image.file) {
          data.append("images", image.file);
        }
      });

      await createProduct(data);

      alert("Product created successfully!");

      navigate("/");
    } catch (error) {
      console.error("Create product error:", {
  status: error?.status,
  response: error?.response?.data || error?.response,
  message: error?.message,
});

      alert(
        error?.message ||
          "Failed to create product."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography
        variant="h4"
        sx={{
          mb: 3,
          fontWeight: "bold",
        }}
      >
        Sell Your Product
      </Typography>

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          bgcolor: "#1e1e1e",
          p: 3,
          borderRadius: 2,
        }}
      >
        {/* TYPE */}
        <FormControl
          component="fieldset"
          sx={{ mb: 3 }}
        >
          <Typography
            sx={{
              mb: 1,
              color: "white",
            }}
          >
            Product Type
          </Typography>

          <RadioGroup
            row
            value={formData.type}
            onChange={handleTypeChange}
          >
            <FormControlLabel
              value="physical"
              control={<Radio />}
              label="Physical"
            />

            <FormControlLabel
              value="digital"
              control={<Radio />}
              label="Digital"
            />
          </RadioGroup>
        </FormControl>

        {/* NAME */}
        <TextField
          fullWidth
          label="Product Name"
          required
          value={formData.name}
          onChange={handleInputChange("name")}
          sx={{ mb: 2 }}
        />

        {/* PRICE */}
        <TextField
          fullWidth
          label="Price"
          type="number"
          required
          value={formData.price}
          onChange={handleInputChange("price")}
          inputProps={{
            min: 0,
            step: "0.01",
          }}
          sx={{ mb: 2 }}
        />

        {/* DESCRIPTION */}
        <TextField
          fullWidth
          label="Description"
          multiline
          rows={4}
          required
          value={formData.description}
          onChange={handleInputChange("description")}
          sx={{ mb: 2 }}
        />

        {/* STOCK */}
        {formData.type === "physical" && (
          <TextField
            fullWidth
            label="Stock"
            type="number"
            value={formData.stock}
            onChange={handleInputChange("stock")}
            inputProps={{
              min: 0,
            }}
            sx={{ mb: 2 }}
          />
        )}

        {/* IMAGES */}
        <Box sx={{ mb: 3 }}>
          <Button
            variant="outlined"
            onClick={() =>
              fileInputRef.current?.click()
            }
          >
            Add Product Images
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleImageChange}
          />

          {formData.images.length > 0 && (
            <Typography
              sx={{
                mt: 1,
                color: "#aaa",
              }}
            >
              {formData.images.length} image
              {formData.images.length !== 1
                ? "s"
                : ""}{" "}
              selected
            </Typography>
          )}
        </Box>

        {/* SUBMIT */}
        <Button
          type="submit"
          variant="contained"
          disabled={loading}
          fullWidth
          size="large"
        >
          {loading
            ? "Creating..."
            : "List Product"}
        </Button>
      </Box>
    </Container>
  );
};

export default CreateProduct;
