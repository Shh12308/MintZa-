import express from "express";
import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";

const app = express();
app.use(express.json());

// === CONFIG ===
const ONE_SIGNAL_APP_ID = "YOUR-ONESIGNAL-APP-ID";
const ONE_SIGNAL_API_KEY = "YOUR-ONESIGNAL-REST-API-KEY";
const SUPABASE_URL = "https://your-supabase-url.supabase.co";
const SUPABASE_KEY = "your-service-role-key";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// === ENDPOINT ===
app.post("/send-typing-notification", async (req, res) => {
  const { senderName, receiverId, isTyping } = req.body;

  if (!isTyping) return res.json({ skipped: true });

  const { data: user } = await supabase
    .from("users")
    .select("onesignal_player_id")
    .eq("id", receiverId)
    .single();

  if (!user?.onesignal_player_id) {
    return res.status(400).json({ error: "No OneSignal player ID" });
  }

  const message = `${senderName} is typing...`;

  await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Basic ${ONE_SIGNAL_API_KEY}`
    },
    body: JSON.stringify({
      app_id: ONE_SIGNAL_APP_ID,
      include_player_ids: [user.onesignal_player_id],
      headings: { en: "Chat update" },
      contents: { en: message },
      priority: 10,
    })
  });

  res.json({ success: true });
});

app.listen(3000, () => console.log("🚀 Typing notification API running on port 3000"));
