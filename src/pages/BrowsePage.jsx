import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Button,
  Chip,
  TextField,
  MenuItem,
  CircularProgress,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import { getProducts } from "../utils/api";

const BrowsePage = ({ addToCart }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);

      const params = {};

      if (filter !== "All") {
        params.type = filter.toLowerCase();
      }

      if (search.trim()) {
        params.search = search.trim();
      }

      const data = await getProducts(params);

      console.log("Products API response:", data);

      // Handle different backend response formats
      if (Array.isArray(data)) {
        setProducts(data);
      } else if (Array.isArray(data?.products)) {
        setProducts(data.products);
      } else if (Array.isArray(data?.data)) {
        setProducts(data.data);
      } else {
        console.warn("Unexpected API response:", data);
        setProducts([]);
      }
    } catch (err) {
      console.error("Failed loading products");
      console.error(err);
      console.error(err.message);

      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box
          display="flex"
          flexDirection="column"
          justifyContent="center"
          alignItems="center"
          gap={2}
        >
          <CircularProgress />
          <Typography>Loading products...</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        S Shop
      </Typography>

      {/* Filters */}
      <Box
        sx={{
          display: "flex",
          gap: 2,
          mb: 4,
          flexWrap: "wrap",
        }}
      >
        <TextField
          label="Search"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <TextField
          select
          label="Type"
          size="small"
          sx={{ width: 160 }}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Physical", "Digital"].map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {/* Empty State */}
      {!products.length ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" gutterBottom>
            No products found
          </Typography>

          <Typography color="text.secondary">
            Try changing your search or filter.
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {products.map((p) => (
            <Grid item xs={12} sm={6} md={4} key={p.id}>
              <Card
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  bgcolor: "#1e1e1e",
                }}
              >
                <CardMedia
                  component="img"
                  height="200"
                  image={
                    Array.isArray(p.images) && p.images.length
                      ? p.images[0]
                      : "https://via.placeholder.com/300x200?text=No+Image"
                  }
                  alt={p.name || "Product"}
                />

                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography gutterBottom variant="h6">
                    {p.name || "Unnamed Product"}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    Seller: {p.creator_name || p.seller_name || "Unknown"}
                  </Typography>

                  {p.description && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        mb: 2,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {p.description}
                    </Typography>
                  )}

                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="h6" color="primary">
                      ${Number(p.price || 0).toFixed(2)}
                    </Typography>

                    <Chip
                      label={p.type || "Unknown"}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </CardContent>

                <Box sx={{ p: 2 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<ShoppingCartIcon />}
                    onClick={() => addToCart?.(p)}
                  >
                    Add to Cart
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default BrowsePage;
