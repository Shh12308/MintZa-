import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BACKEND } from "../utils/api";

function getVideoUrl(video) {
  return (
    video?.video_url ||
    video?.file_url ||
    video?.src ||
    video?.videoUrl ||
    ""
  );
}

function getThumbnail(video) {
  return (
    video?.thumbnail_url ||
    video?.thumbnail ||
    video?.poster ||
    video?.image_url ||
    ""
  );
}

function formatViews(value) {
  const views = Number(value || 0);

  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M views`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K views`;
  return `${views.toLocaleString()} views`;
}

function RecommendedVideo({ video }) {
  return (
    <Link
      to={`/kids/watch/${video.id}`}
      className="kids-recommendation"
    >
      <div className="kids-recommendation-image">
        {getThumbnail(video) ? (
          <img src={getThumbnail(video)} alt="" loading="lazy" />
        ) : (
          <div className="kids-no-thumbnail">Video</div>
        )}
      </div>

      <div className="kids-recommendation-details">
        <h3>{video.title || "Kids video"}</h3>
        {video.duration && <p>{video.duration}</p>}
      </div>
    </Link>
  );
}

export default function KidsWatch() {
  const { id } = useParams();
  const [videos, setVideos] = useState([]);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadVideos() {
      setLoading(true);
      setError("");
      setAuthRequired(false);

      try {
        const kidsToken = localStorage.getItem("kids_token");
        if (!kidsToken) {
          if (!cancelled) {
            setAuthRequired(true);
            setError("Please sign in with your Kids account to watch videos.");
            setCurrentVideo(null);
            setVideos([]);
          }
          return;
        }

        const headers = { Authorization: `Bearer ${kidsToken}` };

        const [detailResponse, browseResponse] = await Promise.all([
          fetch(`${BACKEND}/api/kids/videos/${encodeURIComponent(id)}`, {
            credentials: "include",
            headers,
          }),
          fetch(`${BACKEND}/api/kids/videos`, {
            credentials: "include",
            headers,
          }),
        ]);

        if (!detailResponse.ok || !browseResponse.ok) {
          const statuses = [detailResponse.status, browseResponse.status];
          const authStatus = statuses.includes(401)
            ? 401
            : statuses.includes(403)
              ? 403
              : null;

          if (authStatus) {
            if (authStatus === 401) {
              localStorage.removeItem("kids_token");
            }

            if (!cancelled) {
              setAuthRequired(true);
              setError(
                authStatus === 401
                  ? "Your Kids session has expired. Please sign in again."
                  : "This Kids account cannot access videos right now. Please sign in or ask a parent or guardian for help."
              );
              setCurrentVideo(null);
              setVideos([]);
            }
            return;
          }

          throw new Error("Unable to load Kids video information");
        }

        const [detailData, browseData] = await Promise.all([
          detailResponse.json(),
          browseResponse.json(),
        ]);

        if (!cancelled) {
          setCurrentVideo(detailData.video || null);
          setVideos(Array.isArray(browseData.videos) ? browseData.videos : []);
        }
      } catch (err) {
        console.error("Kids watch page failed:", err);
        if (!cancelled) {
          setError("We couldn't load this video right now.");
          setCurrentVideo(null);
          setVideos([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVideos();
    return () => { cancelled = true; };
  }, [id]);

  const recommendations = useMemo(
    () => videos.filter((video) => String(video.id) !== String(id)),
    [videos, id]
  );

  if (loading) {
    return (
      <main className="kids-watch-state" aria-live="polite">
        <p>Loading video…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="kids-watch-state">
        <p>{error}</p>
        {authRequired ? (
          <Link to="/auth" className="kids-back-link">Kids sign in</Link>
        ) : (
          <Link to="/kids" className="kids-back-link">Back to Kids videos</Link>
        )}
      </main>
    );
  }

  if (!currentVideo) {
    return (
      <main className="kids-watch-state">
        <h1>Video unavailable</h1>
        <p>This video may no longer be available in Kids.</p>
        <Link to="/kids" className="kids-back-link">Back to Kids videos</Link>
      </main>
    );
  }

  const videoUrl = getVideoUrl(currentVideo);

  return (
    <main className="kids-watch-page">
      <style>{`
        .kids-watch-page {
          box-sizing: border-box;
          min-height: 100vh;
          width: 100%;
          padding: 20px;
          background: #10131b;
          color: #fff;
          font-family: Arial, sans-serif;
        }

        .kids-watch-page *,
        .kids-watch-page *::before,
        .kids-watch-page *::after {
          box-sizing: border-box;
        }

        .kids-watch-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          max-width: 1700px;
          margin: 0 auto 22px;
        }

        .kids-watch-brand {
          color: #fff;
          font-size: 23px;
          font-weight: 800;
          text-decoration: none;
        }

        .kids-back-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 10px 17px;
          border-radius: 24px;
          background: #292f40;
          color: #fff;
          font-weight: 700;
          text-decoration: none;
        }

        .kids-watch-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(260px, 360px);
          gap: 26px;
          max-width: 1700px;
          margin: 0 auto;
          align-items: start;
        }

        .kids-player {
          width: 100%;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border-radius: 16px;
          background: #000;
        }

        .kids-player video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: #000;
        }

        .kids-video-title {
          margin: 20px 0 10px;
          font-size: clamp(22px, 2.4vw, 32px);
          line-height: 1.25;
          overflow-wrap: anywhere;
        }

        .kids-video-views {
          margin: 0 0 16px;
          color: #b9c0d0;
          font-size: 15px;
        }

        .kids-video-description {
          padding: 17px;
          border-radius: 12px;
          background: #202636;
          color: #e3e7f0;
          font-size: 16px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .kids-recommendations h2 {
          margin: 0 0 16px;
          font-size: 21px;
        }

        .kids-recommendation {
          display: grid;
          grid-template-columns: 145px minmax(0, 1fr);
          gap: 12px;
          margin-bottom: 15px;
          color: #fff;
          text-decoration: none;
          border-radius: 10px;
        }

        .kids-recommendation-image {
          width: 100%;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border-radius: 9px;
          background: #292f40;
        }

        .kids-recommendation-image img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .kids-no-thumbnail {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          color: #d5d9e4;
        }

        .kids-recommendation-details h3 {
          margin: 2px 0 7px;
          font-size: 15px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        .kids-recommendation-details p {
          margin: 0;
          color: #b9c0d0;
          font-size: 13px;
        }

        .kids-recommendation:hover h3 {
          text-decoration: underline;
        }

        .kids-watch-page a:focus-visible,
        .kids-watch-page video:focus-visible {
          outline: 4px solid #ffd45c;
          outline-offset: 4px;
        }

        .kids-watch-state {
          min-height: 60vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 24px;
          background: #10131b;
          color: #fff;
          text-align: center;
          font-family: Arial, sans-serif;
        }

        @media (max-width: 900px) {
          .kids-watch-layout {
            grid-template-columns: minmax(0, 1fr);
          }

          .kids-recommendations {
            margin-top: 10px;
          }

          .kids-recommendation {
            grid-template-columns: minmax(130px, 34%) minmax(0, 1fr);
          }
        }

        @media (max-width: 600px) {
          .kids-watch-page {
            padding: 12px;
          }

          .kids-watch-topbar {
            margin-bottom: 14px;
          }

          .kids-watch-brand {
            font-size: 20px;
          }

          .kids-player {
            border-radius: 9px;
          }

          .kids-video-title {
            margin-top: 15px;
          }

          .kids-video-description {
            padding: 14px;
            font-size: 15px;
          }

          .kids-recommendation {
            grid-template-columns: 42% minmax(0, 1fr);
          }
        }

        @media (min-width: 1500px) {
          .kids-watch-page {
            padding: 30px;
          }

          .kids-watch-layout {
            grid-template-columns: minmax(0, 1fr) 420px;
            gap: 34px;
          }

          .kids-recommendations h2 {
            font-size: 26px;
          }

          .kids-recommendation-details h3 {
            font-size: 19px;
          }

          .kids-video-description {
            font-size: 19px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kids-watch-page * {
            scroll-behavior: auto !important;
            transition: none !important;
          }
        }
      `}</style>

      <header className="kids-watch-topbar">
        <Link to="/kids" className="kids-watch-brand">MintZa Kids</Link>
        <Link to="/kids" className="kids-back-link">Back to videos</Link>
      </header>

      <div className="kids-watch-layout">
        <section className="kids-main-video" aria-label="Video player">
          <div className="kids-player">
            {videoUrl ? (
              <video
                key={videoUrl}
                src={videoUrl}
                poster={getThumbnail(currentVideo) || undefined}
                controls
                playsInline
                preload="metadata"
                aria-label={currentVideo.title || "Kids video"}
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <div className="kids-watch-state">
                <p>Video playback is not available for this item.</p>
              </div>
            )}
          </div>

          <h1 className="kids-video-title">
            {currentVideo.title || "Kids video"}
          </h1>

          <p className="kids-video-views">
            {formatViews(currentVideo.views)}
            {currentVideo.duration ? ` · ${currentVideo.duration}` : ""}
          </p>

          {currentVideo.description && (
            <div className="kids-video-description">
              {currentVideo.description}
            </div>
          )}
        </section>

        <aside className="kids-recommendations" aria-label="More Kids videos">
          <h2>More Kids videos</h2>

          {recommendations.length > 0 ? (
            recommendations.map((video) => (
              <RecommendedVideo key={video.id} video={video} />
            ))
          ) : (
            <p>No other videos are available right now.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
