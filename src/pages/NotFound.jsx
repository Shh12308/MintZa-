import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const NotFound = () => {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background:
          'linear-gradient(135deg, #f8fafc 0%, #eef2ff 50%, #f8fafc 100%)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{
          width: '100%',
          maxWidth: '600px',
          textAlign: 'center',
          padding: '60px 30px',
          background: 'rgba(255, 255, 255, 0.9)',
          borderRadius: '24px',
          boxShadow: '0 20px 60px rgba(15, 23, 42, 0.1)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
        }}
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{
            fontSize: 'clamp(90px, 18vw, 150px)',
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: '-8px',
            marginBottom: '20px',
            color: '#4f46e5',
          }}
        >
          404
        </motion.div>

        <h1
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(28px, 5vw, 40px)',
            fontWeight: 700,
            color: '#0f172a',
          }}
        >
          Page Not Found
        </h1>

        <p
          style={{
            maxWidth: '450px',
            margin: '0 auto 32px',
            fontSize: '16px',
            lineHeight: 1.7,
            color: '#64748b',
          }}
        >
          Sorry, we couldn’t find the page you’re looking for. It may have
          been moved, deleted, or the URL might be incorrect.
        </p>

        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '13px 24px',
            borderRadius: '12px',
            background: '#4f46e5',
            color: '#fff',
            textDecoration: 'none',
            fontSize: '15px',
            fontWeight: 600,
            boxShadow: '0 8px 20px rgba(79, 70, 229, 0.25)',
          }}
        >
          <span>←</span>
          Back to Home
        </Link>
      </motion.div>
    </div>
  );
};

export default NotFound;
