import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import AgoraRTC from 'agora-rtc-sdk-ng';

const APP_ID = process.env.REACT_APP_AGORA_APP_ID;

const WatchStream = () => {
  const { id } = useParams();

  const videoRef = useRef(null);
  const clientRef = useRef(null);

  const [isLive, setIsLive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streamData, setStreamData] = useState(null);

  // 🔥 Fetch video / stream info
  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await fetch(`/api/videos/${id}`);
        const data = await res.json();

        setStreamData(data);
        setIsLive(data?.is_live);
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };

    fetchStream();
  }, [id]);

  // 🎥 INIT AGORA (for live only)
  useEffect(() => {
    if (!isLive) return;

    const initAgora = async () => {
      try {
        const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
        clientRef.current = client;

        await client.join(APP_ID, id, null, null);

        client.on('user-published', async (user, mediaType) => {
          await client.subscribe(user, mediaType);

          if (mediaType === 'video') {
            user.videoTrack.play(videoRef.current);
          }

          if (mediaType === 'audio') {
            user.audioTrack.play();
          }
        });

      } catch (err) {
        console.error("Agora error:", err);
      }
    };

    initAgora();

    return () => {
      if (clientRef.current) {
        clientRef.current.leave();
      }
    };
  }, [isLive, id]);

  // 💬 Fake chat (replace with socket later)
  const sendMessage = () => {
    if (!input.trim()) return;

    setMessages(prev => [
      ...prev,
      { id: Date.now(), text: input }
    ]);

    setInput('');
  };

  if (!streamData) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="watch-container">
      
      {/* 🎥 VIDEO PLAYER */}
      <div className="video-section">
        {isLive ? (
          <div ref={videoRef} className="video-player live-player"></div>
        ) : (
          <video
            src={streamData.video_url}
            controls
            className="video-player"
          />
        )}

        {isLive && <div className="live-badge">🔴 LIVE</div>}
      </div>

      {/* 📄 INFO */}
      <div className="video-info">
        <h2>{streamData.title}</h2>
        <p>{streamData.views} views</p>
      </div>

      {/* 💬 CHAT */}
      <div className="chat-box">
        <div className="chat-messages">
          {messages.map(msg => (
            <div key={msg.id} className="chat-msg">
              {msg.text}
            </div>
          ))}
        </div>

        <div className="chat-input">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Say something..."
          />
          <button onClick={sendMessage}>Send</button>
        </div>
      </div>

    </div>
  );
};

export default WatchStream;
