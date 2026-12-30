
import React, { useState } from "react";
import {
  List,
  ListItem,
  ListItemText,
  IconButton,
  Typography,
  Button,
  Box,
  Container,
  Divider,
  Stack,
} from "@mui/material";

import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import { useNavigate } from "react-router-dom";

import { useCart } from "../context/CartContext";
import { BACKEND } from "../utils/api";

const CartPage = () => {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    cartTotal,
    cartCount,
  } = useCart();

  const navigate = useNavigate();

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(Number(price) || 0);

  const handleCheckout = async () => {
    if (checkingOut || cartItems.length === 0) return;

    setCheckingOut(true);
    setCheckoutError("");

    try {
      const token =
        localStorage.getItem("mintza_token") ||
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token) {
        throw new Error("Please sign in before checking out.");
      }

      const response = await fetch(
        `${BACKEND.replace(/\/$/, "")}/payments/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            items: cartItems.map((item) => ({
              productId: item.id,
              quantity: item.quantity,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Checkout failed."
        );
      }

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      throw new Error("The checkout session URL was not returned.");
    } catch (err) {
      console.error("Checkout error:", err);
      setCheckoutError(err.message || "Checkout failed.");
      setCheckingOut(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <Container sx={{ py: 8, textAlign: "center" }}>
        <Typography variant="h5" sx={{ mb: 1 }}>
          Your cart is empty
        </Typography>

        <Typography color="text.secondary">
          Find something you love in the MintZa shop.
        </Typography>

        <Button
          variant="contained"
          sx={{
            mt: 3,
            bgcolor: "#ff3b69",
            "&:hover": { bgcolor: "#e52d59" },
          }}
          onClick={() => navigate("/shop")}
        >
          Start Shopping
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={800}>
        Shopping Cart
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {cartCount} {cartCount === 1 ? "item" : "items"} in your cart
      </Typography>

      <List
        sx={{
          bgcolor: "#1e1e1e",
          color: "#fff",
          borderRadius: 2,
          p: 1,
        }}
      >
        {cartItems.map((item) => (
          <React.Fragment key={item.id}>
            <ListItem
              alignItems="flex-start"
              secondaryAction={
                <IconButton
                  edge="end"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFromCart(item.id)}
                >
                  <DeleteIcon color="error" />
                </IconButton>
              }
              sx={{ py: 2, pr: 6 }}
            >
              <ListItemText
                primary={
                  <Typography fontWeight={700}>
                    {item.name || "Product"}
                  </Typography>
                }
                secondary={
                  <Box sx={{ mt: 1 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {formatPrice(item.price)} each
                    </Typography>

                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{ mt: 1 }}
                    >
                      <IconButton
                        size="small"
                        disabled={Number(item.quantity) <= 1}
                        onClick={() =>
                          updateQuantity(
                            item.id,
                            Number(item.quantity) - 1
                          )
                        }
                        sx={{ color: "#fff" }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>

                      <Typography
                        sx={{
                          minWidth: 20,
                          textAlign: "center",
                          color: "#fff",
                        }}
                      >
                        {item.quantity}
                      </Typography>

                      <IconButton
                        size="small"
                        onClick={() =>
                          updateQuantity(
                            item.id,
                            Number(item.quantity) + 1
                          )
                        }
                        sx={{ color: "#fff" }}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </Stack>

                    <Typography
                      variant="body2"
                      sx={{
                        mt: 1,
                        color: "#ff6688",
                        fontWeight: 700,
                      }}
                    >
                      Subtotal:{" "}
                      {formatPrice(
                        Number(item.price) *
                          Number(item.quantity)
                      )}
                    </Typography>
                  </Box>
                }
              />
            </ListItem>

            <Divider
              component="li"
              sx={{ borderColor: "#383838" }}
            />
          </React.Fragment>
        ))}
      </List>

      <Box
        sx={{
          mt: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
          flexWrap: "wrap",
        }}
      >
        <Box>
          <Typography variant="body2" color="text.secondary">
            Total
          </Typography>

          <Typography variant="h5" fontWeight={900}>
            {formatPrice(cartTotal)}
          </Typography>
        </Box>

        <Button
          variant="contained"
          size="large"
          disabled={checkingOut}
          onClick={handleCheckout}
          sx={{
            bgcolor: "#ff3b69",
            fontWeight: 800,
            "&:hover": { bgcolor: "#e52d59" },
          }}
        >
          {checkingOut ? "Preparing checkout..." : "Checkout"}
        </Button>
      </Box>

      {checkoutError && (
        <Typography
          role="alert"
          color="error"
          sx={{ mt: 2 }}
        >
          {checkoutError}
        </Typography>
      )}
    </Container>
  );
};

export default CartPage;
