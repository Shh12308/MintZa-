
import React, { useState, useEffect, useMemo } from "react";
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
  InputAdornment,
  Stack,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import LocalFireDepartmentOutlinedIcon from "@mui/icons-material/LocalFireDepartmentOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";

import { getProducts } from "../utils/api";
import { useCart } from "../context/CartContext";

const FALLBACK_IMAGE =
  "https://placehold.co/600x600/181818/aaaaaa?text=No+Image";

const categories = ["All", "Physical", "Digital"];

const BrowsePage = () => {
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("recommended");
  const [retry, setRetry] = useState(0);
  const [cartMessage, setCartMessage] = useState("");

  // Debounce search.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Load products.
  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const params = {};

        if (filter !== "All") {
          params.type = filter.toLowerCase();
        }

        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        const response = await getProducts(params);

        const data = Array.isArray(response)
          ? response
          : Array.isArray(response?.products)
            ? response.products
            : Array.isArray(response?.data)
              ? response.data
              : Array.isArray(response?.data?.products)
                ? response.data.products
                : null;

        if (!data) {
          throw new Error(
            "Unexpected product response from the server."
          );
        }

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        console.error("Failed to load products:", err);

        if (active) {
          setError(
            "We couldn't load the products. Please try again."
          );
          setProducts([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      active = false;
    };
  }, [filter, debouncedSearch, retry]);

  // Sort products.
  const visibleProducts = useMemo(() => {
    const result = [...products];

    switch (sort) {
      case "price-low":
        return result.sort(
          (a, b) => Number(a.price || 0) - Number(b.price || 0)
        );

      case "price-high":
        return result.sort(
          (a, b) => Number(b.price || 0) - Number(a.price || 0)
        );

      case "name":
        return result.sort((a, b) =>
          String(a.name || "").localeCompare(
            String(b.name || "")
          )
        );

      default:
        return result;
    }
  }, [products, sort]);

  // Add product to shared cart.
  const handleAddToCart = (product) => {
    try {
      if (typeof addToCart !== "function") {
        console.error("Cart is not configured.");
        return;
      }

      if (product.id == null && product._id == null) {
        console.error("Cannot add product without an ID:", product);
        return;
      }

      addToCart({
        ...product,
        id: product.id ?? product._id,
      });

      setCartMessage(
        `${product.name || "Product"} added to cart`
      );

      setTimeout(() => {
        setCartMessage("");
      }, 2500);
    } catch (err) {
      console.error("Failed to add product to cart:", err);
      setCartMessage("Unable to add product to cart.");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#101010",
        color: "#fff",
        pb: 6,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          bgcolor: "rgba(16,16,16,0.94)",
          backdropFilter: "blur(14px)",
          borderBottom: "1px solid #292929",
        }}
      >
        <Container maxWidth="xl" sx={{ py: 2 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
          >
            <Box>
              <Typography
                variant="h5"
                sx={{ fontWeight: 900, letterSpacing: -1 }}
              >
                S<span style={{ color: "#ff3b69" }}>Shop</span>
              </Typography>

              <Typography variant="caption" color="text.secondary">
                Discover something you love
              </Typography>
            </Box>

            <Chip
              icon={
                <LocalFireDepartmentOutlinedIcon
                  sx={{ color: "#ff3b69 !important" }}
                />
              }
              label="Trending finds"
              sx={{
                bgcolor: "#292020",
                color: "#ff8ca6",
                fontWeight: 700,
              }}
            />
          </Stack>

          {/* Search */}
          <TextField
            fullWidth
            size="small"
            placeholder="Search products, gadgets, fashion..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{
              mt: 2,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#202020",
                borderRadius: 3,
                color: "#fff",
                "& fieldset": { borderColor: "#333" },
                "&:hover fieldset": {
                  borderColor: "#ff3b69",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#ff3b69",
                },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "#aaa" }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Category chips */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 2, overflowX: "auto", pb: 0.5 }}
          >
            {categories.map((category) => (
              <Chip
                key={category}
                label={category}
                clickable
                onClick={() => setFilter(category)}
                sx={{
                  flexShrink: 0,
                  fontWeight: 700,
                  color:
                    filter === category ? "#fff" : "#bbb",
                  bgcolor:
                    filter === category
                      ? "#ff3b69"
                      : "#252525",
                  "&:hover": {
                    bgcolor:
                      filter === category
                        ? "#e72d5a"
                        : "#353535",
                  },
                }}
              />
            ))}
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ pt: 3 }}>
        {/* Product heading and sort */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={2}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              For you
            </Typography>

            <Typography variant="caption" color="text.secondary">
              {loading
                ? "Finding products..."
                : `${visibleProducts.length} products to explore`}
            </Typography>
          </Box>

          <TextField
            select
            size="small"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            sx={{
              width: 155,
              "& .MuiOutlinedInput-root": {
                color: "#fff",
                bgcolor: "#202020",
                borderRadius: 2,
                "& fieldset": { borderColor: "#333" },
              },
              "& .MuiSvgIcon-root": {
                color: "#aaa",
              },
            }}
          >
            <MenuItem value="recommended">
              Recommended
            </MenuItem>
            <MenuItem value="price-low">
              Price: Low to high
            </MenuItem>
            <MenuItem value="price-high">
              Price: High to low
            </MenuItem>
            <MenuItem value="name">
              Name: A to Z
            </MenuItem>
          </TextField>
        </Stack>

        {/* Initial loading */}
        {loading && products.length === 0 && (
          <Box sx={{ textAlign: "center", py: 10 }}>
            <CircularProgress sx={{ color: "#ff3b69" }} />

            <Typography sx={{ mt: 2 }} color="text.secondary">
              Loading your next favorite find...
            </Typography>
          </Box>
        )}

        {/* Error state */}
        {!loading && error && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h6">{error}</Typography>

            <Button
              startIcon={<RefreshIcon />}
              onClick={() =>
                setRetry((value) => value + 1)
              }
              sx={{ mt: 2, color: "#ff6b8e" }}
            >
              Try again
            </Button>
          </Box>
        )}

        {/* Empty state */}
        {!loading && !error && visibleProducts.length === 0 && (
          <Box sx={{ textAlign: "center", py: 10 }}>
            <SearchIcon
              sx={{ fontSize: 48, color: "#666" }}
            />

            <Typography variant="h6" sx={{ mt: 1 }}>
              No products found
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              Try another search or explore a different category.
            </Typography>

            <Button
              onClick={() => {
                setSearch("");
                setFilter("All");
              }}
              sx={{ mt: 2, color: "#ff6b8e" }}
            >
              Clear filters
            </Button>
          </Box>
        )}

        {/* Product grid */}
        {visibleProducts.length > 0 && (
          <Grid container spacing={{ xs: 1.2, sm: 2, md: 2.5 }}>
            {visibleProducts.map((product, index) => {
              const image =
                Array.isArray(product.images) &&
                product.images.length
                  ? product.images[0]
                  : product.image ||
                    product.image_url ||
                    FALLBACK_IMAGE;

              const price = Number(product.price);
              const validPrice =
                Number.isFinite(price) && price >= 0;

              return (
                <Grid
                  item
                  xs={6}
                  sm={4}
                  md={3}
                  lg={2.4}
                  key={
                    product.id ??
                    product._id ??
                    `${product.name}-${index}`
                  }
                >
                  <Card
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      overflow: "hidden",
                      bgcolor: "#1b1b1b",
                      color: "#fff",
                      border: "1px solid #292929",
                      borderRadius: { xs: 2, sm: 3 },
                      transition:
                        "transform 0.2s, border-color 0.2s",
                      "&:hover": {
                        transform: {
                          xs: "none",
                          sm: "translateY(-4px)",
                        },
                        borderColor: "#555",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        position: "relative",
                        bgcolor: "#252525",
                      }}
                    >
                      <CardMedia
                        component="img"
                        image={image}
                        alt={product.name || "Product"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                        sx={{
                          width: "100%",
                          aspectRatio: "4 / 5",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />

                      {product.type && (
                        <Chip
                          size="small"
                          label={product.type}
                          sx={{
                            position: "absolute",
                            top: 8,
                            left: 8,
                            maxWidth: "85%",
                            bgcolor: "rgba(0,0,0,0.72)",
                            color: "#fff",
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </Box>

                    <CardContent
                      sx={{
                        p: { xs: 1.2, sm: 1.6 },
                        flexGrow: 1,
                        "&:last-child": {
                          pb: 1.5,
                        },
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          lineHeight: 1.4,
                          minHeight: "2.8em",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {product.name || "Unnamed product"}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "block",
                          mt: 0.7,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        By{" "}
                        {product.creator_name ||
                          product.seller_name ||
                          "Independent seller"}
                      </Typography>

                      <Box sx={{ mt: 1.3, mb: 1.2 }}>
                        <Typography
                          sx={{
                            fontSize: {
                              xs: "1.2rem",
                              sm: "1.45rem",
                            },
                            fontWeight: 900,
                            color: "#ff6688",
                            letterSpacing: -0.5,
                          }}
                        >
                          {validPrice
                            ? new Intl.NumberFormat("en-GB", {
                                style: "currency",
                                currency: "GBP",
                              }).format(price)
                            : "Price unavailable"}
                        </Typography>
                      </Box>

                      {product.description && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: {
                              xs: "none",
                              sm: "-webkit-box",
                            },
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            mb: 1.5,
                          }}
                        >
                          {product.description}
                        </Typography>
                      )}

                      <Button
                        fullWidth
                        size="small"
                        variant="contained"
                        startIcon={
                          <ShoppingCartOutlinedIcon />
                        }
                        disabled={
                          !validPrice ||
                          (product.id == null &&
                            product._id == null)
                        }
                        onClick={() =>
                          handleAddToCart(product)
                        }
                        sx={{
                          mt: "auto",
                          py: 1,
                          borderRadius: 2,
                          fontWeight: 800,
                          fontSize: {
                            xs: 11,
                            sm: 13,
                          },
                          textTransform: "none",
                          bgcolor: "#ff3b69",
                          "&:hover": {
                            bgcolor: "#e52d59",
                          },
                          "&.Mui-disabled": {
                            bgcolor: "#383838",
                            color: "#888",
                          },
                        }}
                      >
                        Add to Cart
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}

        {/* Updating indicator */}
        {loading && products.length > 0 && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 3,
            }}
          >
            <CircularProgress
              size={24}
              sx={{ color: "#ff3b69" }}
            />
          </Box>
        )}

        {/* Cart feedback */}
        {cartMessage && (
          <Box
            role="status"
            sx={{
              position: "fixed",
              bottom: 24,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 20,
              px: 3,
              py: 1.5,
              borderRadius: 3,
              bgcolor: "#292929",
              color: "#fff",
              border: "1px solid #444",
              boxShadow: 5,
              width: "max-content",
              maxWidth: "90vw",
            }}
          >
            <Typography variant="body2" fontWeight={700}>
              {cartMessage}
            </Typography>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default BrowsePage;
