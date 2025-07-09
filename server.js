import express from 'express';
import fetch from 'node-fetch';
import dotenv from 'dotenv';
import admin from 'firebase-admin';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

dotenv.config();

initializeApp({
  credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
});

const db = getFirestore();
const app = express();
app.use(express.json());

app.post('/chat', async (req, res) => {
  const { uid, prompt } = req.body;

  if (!uid || !prompt) {
    return res.status(400).json({ error: 'Missing uid or prompt' });
  }

  // Check user plan from Firestore
  const docRef = db.collection('users').doc(uid);
  const docSnap = await docRef.get();
  const data = docSnap.exists ? docSnap.data() : { plan: 'free', messageCount: 0 };

  if (data.plan === 'free' && data.messageCount >= 150) {
    return res.status(403).json({ error: 'Message limit reached' });
  }

  // Send to local Ollama instance (Phi-3)
  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'phi3',
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const result = await response.json();
  const reply = result.message?.content || 'No response';

  // Update message count
  await docRef.set({
    ...data,
    messageCount: (data.messageCount || 0) + 1
  }, { merge: true });

  res.json({ reply });
});

app.listen(3000, () => {
  console.log('🚀 AI server running on http://localhost:3000');
});
