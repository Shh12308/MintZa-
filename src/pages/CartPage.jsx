import React, { useState, useEffect } from 'react';
import { List, ListItem, ListItemText, IconButton, Typography, Button, Box, Container, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useNavigate } from 'react-router-dom';
import { checkout } from '../utils/api';

const CartPage = () => {
  const [cart, setCart] = useState([]);
  const navigate = useNavigate();

  // Load cart from LocalStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) setCart(JSON.parse(savedCart));
  }, []);

  // Save cart to LocalStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const total = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

  const handleCheckout = async () => {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_BACKEND_URL}/payments/create-checkout-session`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Bearer " + localStorage.getItem("token"),
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      }
    );

    const data = await response.json();

    if (data.url) {
      window.location.href = data.url;
    }
  } catch (err) {
    console.error(err);
    alert("Checkout failed");
  }
};

  if (cart.length === 0) {
    return (
      <Container sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">Your cart is empty</Typography>
        <Button variant="outlined" sx={{ mt: 2 }} onClick={() => navigate('/')}>Start Shopping</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>Shopping Cart</Typography>
      
      <List sx={{ bgcolor: '#1e1e1e', borderRadius: 2 }}>
        {cart.map((item) => (
          <React.Fragment key={item.id}>
            <ListItem secondaryAction={
              <IconButton edge="end" onClick={() => removeFromCart(item.id)}>
                <DeleteIcon color="error" />
              </IconButton>
            }>
              <ListItemText
                primary={item.name}
                secondary={`Qty: ${item.quantity} | $${item.price}`}
              />
            </ListItem>
            <Divider variant="inset" component="li" />
          </React.Fragment>
        ))}
      </List>

      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">Total: ${total.toFixed(2)}</Typography>
        <Button variant="contained" size="large" onClick={handleCheckout}>
          Checkout
        </Button>
      </Box>
    </Container>
  );
};

export default CartPage;
