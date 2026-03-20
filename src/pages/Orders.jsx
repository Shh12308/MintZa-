// src/pages/Orders.jsx
import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  MenuItem,
  Card,
  CardContent,
  CircularProgress,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { orderAPI } from '../services/api';
import { useAuth } from '../../context/AuthContext';

const Orders = () => {
  const { user } = useAuth();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch orders
  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ['orders', statusFilter, searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams();

      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }

      if (searchTerm) {
        params.append('search', searchTerm);
      }

      const res = await fetch(`/api/orders?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch orders');
      return res.json();
    },
  });

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const reason = prompt('Reason for cancellation:');
      if (!reason) return;

      await orderAPI.cancel(orderId, reason);
      window.location.reload(); // simple refresh
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        My Orders
      </Typography>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField
          fullWidth
          label="Search orders"
          value={searchTerm}
          onChange={handleSearch}
        />

        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={handleStatusChange}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="pending">Pending</MenuItem>
          <MenuItem value="shipped">Shipped</MenuItem>
          <MenuItem value="completed">Completed</MenuItem>
          <MenuItem value="cancelled">Cancelled</MenuItem>
        </TextField>
      </Box>

      {/* Content */}
      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Typography color="error">
          Failed to load orders.
        </Typography>
      )}

      {!isLoading &&
        !error &&
        orders.map((order) => (
          <Card key={order.id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">
                Order #{order.id}
              </Typography>

              <Typography>Status: {order.status}</Typography>
              <Typography>Total: ${order.total}</Typography>

              <Box sx={{ mt: 2 }}>
                <button onClick={() => handleCancelOrder(order.id)}>
                  Cancel Order
                </button>
              </Box>
            </CardContent>
          </Card>
        ))}
    </Container>
  );
};

export default Orders;
