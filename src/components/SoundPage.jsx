import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";

import axios from "axios";

import {
  ArrowLeft,
  Play,
  Music,
  Plus,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  ChevronDown,
  Disc3,
  Users,
  Film,
  Volume2,
  VolumeX,
} from "lucide-react";

const API_BASE =
  process.env.REACT_APP_API_URL ||
  "https://quick-production-b60d.up.railway.app";

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");

  return {
    "Content-Type": "application/json",
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
  };
};

const formatCount = (n) => {
  if (!n || n <= 0) return "0";

  if (n >= 1000000) {
    return (
      (n / 1000000).toFixed(1).replace(/\.0$/, "") +
      "M"
    );
  }

  if (n >= 1000) {
    return (
      (n / 1000).toFixed(1).replace(/\.0$/, "") +
      "K"
    );
  }

  return n.toString();
};

const REAL_VIDEO_URLS = [
  "https://media.w3.org/2010/05/sintel/trailer.mp4",
  "https://media.w3.org/2010/05/bunny/trailer.mp4",
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://www.w3schools.com/html/mov_bbb.mp4",
  "https://media.w3.org/2010/05/video/movie_300.mp4",
];

const MOCK_SOUNDS = {
  "golden-hour-jvke": {
    id: "snd_1",
    name: "Golden Hour",
    artist: "JVKE",
    cover:
      "https://picsum.photos/seed/goldenhour/300/300",
    duration: "3:29",
    is_original: false,
    videos_count: 284000,
    uses_count: 1420000,
    audio_url: null,
    created_by: {
      id: "user_jvke",
      username: "jvke",
      avatar:
        "https://i.pravatar.cc/150?img=33",
    },
  },

  default: {
    id: "snd_def",
    name: "Trending Sound",
    artist: "Original Creator",
    cover:
      "https://picsum.photos/seed/defaultsound/300/300",
    duration: "0:30",
    is_original: true,
    videos_count: 52300,
    uses_count: 210000,
    audio_url: null,
    created_by: {
      id: "user_def",
      username: "creator",
      avatar:
        "https://i.pravatar.cc/150?img=1",
    },
  },
};

const MOCK_USERS = [
  {
    username: "sarah.creates",
    avatar:
      "https://i.pravatar.cc/150?img=1",
    user_id: "u1",
  },
  {
    username: "jake.visuals",
    avatar:
      "https://i.pravatar.cc/150?img=11",
    user_id: "u2",
  },
  {
    username: "luna.dances",
    avatar:
      "https://i.pravatar.cc/150?img=5",
    user_id: "u3",
  },
  {
    username: "mark.w",
    avatar:
      "https://i.pravatar.cc/150?img=7",
    user_id: "u4",
  },
  {
    username: "mia.art",
    avatar:
      "https://i.pravatar.cc/150?img=9",
    user_id: "u5",
  },
  {
    username: "alex.explores",
    avatar:
      "https://i.pravatar.cc/150?img=8",
    user_id: "u6",
  },
  {
    username: "jessica.m",
    avatar:
      "https://i.pravatar.cc/150?img=5",
    user_id: "u7",
  },
  {
    username: "dev_omar",
    avatar:
      "https://i.pravatar.cc/150?img=12",
    user_id: "u8",
  },
  {
    username: "sunny_days",
    avatar:
      "https://i.pravatar.cc/150?img=20",
    user_id: "u9",
  },
  {
    username: "filmfan99",
    avatar:
      "https://i.pravatar.cc/150?img=15",
    user_id: "u10",
  },
];

const MOCK_CAPTIONS = [
  "Golden hour vibes 🌅",
  "Cinematic transitions",
  "Learned this in 2 days 💃",
  "POV: you finally get it right",
  "Painting with coffee ☕🎨",
  "Found this hidden spot 🏔️",
  "Outfit check ✨",
  "Code to this beat 💻",
  "Morning routine",
  "This edit took 6 hours",
];

const MOCK_SOUND_VIDEOS = MOCK_USERS.map(
  (u, i) => ({
    id: "sv_" + (i + 1),
    video_url:
      REAL_VIDEO_URLS[
        i % REAL_VIDEO_URLS.length
      ],
    username: u.username,
    avatar: u.avatar,
    user_id: u.user_id,
    caption:
      MOCK_CAPTIONS[
        i % MOCK_CAPTIONS.length
      ],
    likes:
      Math.floor(Math.random() * 300000) +
      5000,
    comments_count:
      Math.floor(Math.random() * 5000) +
      50,
    shares:
      Math.floor(Math.random() * 10000) +
      100,
    saves:
      Math.floor(Math.random() * 20000) +
      200,
    views:
      Math.floor(Math.random() * 2000000) +
      50000,
  })
);

export default function SoundPage() {
  const navigate = useNavigate();

  const { soundId } = useParams();

  const location = useLocation();

  const containerRef = useRef(null);
  const videoRefs = useRef([]);
  const slideRefs = useRef([]);
  const loadMoreRef = useRef(null);
  const lastTapRef = useRef(0);
  const isMountedRef = useRef(true);

  const [sound, setSound] = useState(null);
  const [videos, setVideos] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] =
    useState(false);

  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const [activeVideoIndex, setActiveVideoIndex] =
    useState(-1);

  const [isMuted, setIsMuted] = useState(true);
  const [needsTap, setNeedsTap] = useState(true);

  const [showTopBar, setShowTopBar] =
    useState(false);

  const [isSoundSaved, setIsSoundSaved] =
    useState(false);

  const [heartAnimation, setHeartAnimation] =
    useState(null);

  const [floatingHearts, setFloatingHearts] =
    useState([]);

  const [likeAnimating, setLikeAnimating] =
    useState({});

  const [saveAnimating, setSaveAnimating] =
    useState({});

  const [likedVideos, setLikedVideos] =
    useState({});

  const [savedVideos, setSavedVideos] =
    useState({});

  const incomingSound =
    location.state?.sound;

  useEffect(() => {
    isMountedRef.current = true;

    const loadSound = async () => {
      try {
        if (incomingSound) {
          setSound(incomingSound);
          return;
        }

        if (soundId) {
          const response =
            await axios.get(
              `${API_BASE}/api/sounds/${soundId}`,
              {
                headers: getAuthHeaders(),
                timeout: 6000,
              }
            );

          if (response.data) {
            setSound(response.data);
          } else {
            setSound(
              MOCK_SOUNDS[soundId] ||
                MOCK_SOUNDS.default
            );
          }
        } else {
          setSound(MOCK_SOUNDS.default);
        }
      } catch (error) {
        console.error(
          "Sound fetch failed:",
          error
        );

        setSound(
          MOCK_SOUNDS[soundId] ||
            MOCK_SOUNDS.default
        );
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    };

    loadSound();

    return () => {
      isMountedRef.current = false;
    };
  }, [soundId, incomingSound]);

  const fetchVideos = useCallback(
    async (pageNumber, append) => {
      if (pageNumber === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const response =
          await axios.get(
            `${API_BASE}/api/sounds/${
              sound?.id || soundId
            }/videos`,
            {
              headers: getAuthHeaders(),
              params: {
                page: pageNumber,
                limit: 16,
              },
              timeout: 8000,
            }
          );

        const data =
          response.data;

        const fetchedVideos =
          data?.videos || data;

        if (
          Array.isArray(fetchedVideos) &&
          fetchedVideos.length > 0
        ) {
          setVideos((previous) =>
            append
              ? [
                  ...previous,
                  ...fetchedVideos,
                ]
              : fetchedVideos
          );

          setHasMore(
            fetchedVideos.length >= 16
          );

          setPage(pageNumber);

          return;
        }

        throw new Error(
          "No videos returned"
        );
      } catch (error) {
        await new Promise((resolve) =>
          setTimeout(resolve, 250)
        );

        const start =
          (pageNumber - 1) * 10;

        const mockPage =
          MOCK_SOUND_VIDEOS.slice(
            start,
            start + 10
          );

        setVideos((previous) =>
          append
            ? [...previous, ...mockPage]
            : mockPage
        );

        setHasMore(
          start + mockPage.length <
            MOCK_SOUND_VIDEOS.length
        );

        setPage(pageNumber);
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [sound, soundId]
  );

  useEffect(() => {
    if (sound) {
      fetchVideos(1, false);
    }
  }, [sound, fetchVideos]);

  useEffect(() => {
    if (!videos.length) return;

    const container =
      containerRef.current;

    if (!container) return;

    const videoObserver =
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (
              entry.isIntersecting &&
              entry.intersectionRatio > 0.55
            ) {
              const index = parseInt(
                entry.target.dataset.vi
              );

              if (!Number.isNaN(index)) {
                setActiveVideoIndex(index);
              }
            }
          });
        },
        {
          root: container,
          threshold: [0.55],
        }
      );

    slideRefs.current.forEach((element) => {
      if (element) {
        videoObserver.observe(element);
      }
    });

    const loadObserver =
      new IntersectionObserver(
        (entries) => {
          if (
            entries[0].isIntersecting &&
            hasMore &&
            !loadingMore &&
            !loading
          ) {
            fetchVideos(
              page + 1,
              true
            );
          }
        },
        {
          root: container,
          rootMargin: "600px",
        }
      );

    if (loadMoreRef.current) {
      loadObserver.observe(
        loadMoreRef.current
      );
    }

    return () => {
      videoObserver.disconnect();
      loadObserver.disconnect();
    };
  }, [
    videos,
    hasMore,
    loadingMore,
    loading,
    page,
    fetchVideos,
  ]);

  useEffect(() => {
    const container =
      containerRef.current;

    if (!container) return;

    const handleScroll = () => {
      setShowTopBar(
        container.scrollTop > 200
      );
    };

    container.addEventListener(
      "scroll",
      handleScroll,
      {
        passive: true,
      }
    );

    return () => {
      container.removeEventListener(
        "scroll",
        handleScroll
      );
    };
  }, []);

  useEffect(() => {
    videoRefs.current.forEach(
      (video, index) => {
        if (!video) return;

        if (
          index === activeVideoIndex &&
          !needsTap
        ) {
          video.currentTime = 0;
          video.muted = isMuted;

          video
            .play()
            .catch(() => {});
        } else {
          video.pause();
        }
      }
    );
  }, [
    activeVideoIndex,
    needsTap,
    isMuted,
  ]);

  const createSoundState = () => ({
    id: sound.id,
    name: sound.name,
    artist: sound.artist,
    cover: sound.cover,
    duration: sound.duration,
    is_original: sound.is_original,
    audio_url: sound.audio_url || null,
  });

  const useSound = () => {
    navigate("/uploads", {
      state: {
        sound: createSoundState(),
      },
    });
  };

  const scrollToTop = () => {
    containerRef.current?.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleVideoTap = useCallback(
    (event, video, index) => {
      event.preventDefault();

      if (needsTap) {
        setNeedsTap(false);

        const currentVideo =
          videoRefs.current[index];

        if (currentVideo) {
          currentVideo.muted = isMuted;

          currentVideo
            .play()
            .catch(() => {});
        }

        return;
      }

      const now = Date.now();

      if (
        now - lastTapRef.current <
        300
      ) {
        lastTapRef.current = 0;

        const id = Date.now();

        setHeartAnimation({
          id,
          x: event.clientX,
          y: event.clientY,
        });

        setTimeout(() => {
          setHeartAnimation(null);
        }, 900);

        handleLike(
          null,
          video,
          index
        );
      } else {
        lastTapRef.current = now;

        const currentVideo =
          videoRefs.current[index];

        if (currentVideo) {
          if (currentVideo.paused) {
            currentVideo.play().catch(
              () => {}
            );
          } else {
            currentVideo.pause();
          }
        }
      }
    },
    [needsTap, isMuted]
  );

  const handleLike = (
    event,
    video
  ) => {
    event?.stopPropagation();

    const wasLiked =
      likedVideos[video.id];

    setLikedVideos((previous) => ({
      ...previous,
      [video.id]: !wasLiked,
    }));

    setVideos((previous) =>
      previous.map((item) =>
        item.id === video.id
          ? {
              ...item,
              likes:
                item.likes +
                (wasLiked ? -1 : 1),
            }
          : item
      )
    );

    if (!wasLiked) {
      setLikeAnimating((previous) => ({
        ...previous,
        [video.id]: true,
      }));

      setTimeout(() => {
        setLikeAnimating(
          (previous) => ({
            ...previous,
            [video.id]: false,
          })
        );
      }, 500);

      const hearts = Array.from(
        {
          length:
            6 +
            Math.floor(
              Math.random() * 4
            ),
        },
        (_, index) => ({
          id:
            Date.now() + index,
          x:
            15 +
            Math.random() * 30,
          delay: index * 70,
          emoji: [
            "❤️",
            "💕",
            "💗",
            "💖",
            "♥️",
          ][
            Math.floor(
              Math.random() * 5
            )
          ],
        })
      );

      setFloatingHearts(hearts);

      setTimeout(() => {
        setFloatingHearts([]);
      }, 1800);

      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
    }
  };

  const handleSave = (video) => {
    const wasSaved =
      savedVideos[video.id];

    setSavedVideos((previous) => ({
      ...previous,
      [video.id]: !wasSaved,
    }));

    if (!wasSaved) {
      setSaveAnimating((previous) => ({
        ...previous,
        [video.id]: true,
      }));

      setTimeout(() => {
        setSaveAnimating(
          (previous) => ({
            ...previous,
            [video.id]: false,
          })
        );
      }, 550);

      if (navigator.vibrate) {
        navigator.vibrate(20);
      }
    }
  };

  if (loading) {
    return (
      <div className="sp">
        <style>{SP_STYLES}</style>

        <div className="sp-loading">
          <Disc3
            size={40}
            className="spin-slow"
          />

          <p>
            Loading sound...
          </p>
        </div>
      </div>
    );
  }

  if (!sound) {
    return (
      <div className="sp">
        <style>{SP_STYLES}</style>

        <div className="sp-loading">
          <Music size={40} />

          <p>
            Sound not found
          </p>

          <button
            className="sp-back-button"
            onClick={() =>
              navigate(-1)
            }
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sp">
      <style>{SP_STYLES}</style>

      {heartAnimation && (
        <div
          className="sp-heart-pop"
          style={{
            left:
              heartAnimation.x,
            top:
              heartAnimation.y,
          }}
        >
          ❤️
        </div>
      )}

      {/* TOP BAR */}

      <div
        className={`sp-topbar ${
          showTopBar
            ? "sp-topbar-show"
            : ""
        }`}
      >
        <button
          className="sp-round-button"
          onClick={() =>
            navigate(-1)
          }
        >
          <ArrowLeft size={18} />
        </button>

        <div
          className="sp-topbar-info"
          onClick={scrollToTop}
        >
          <img
            src={sound.cover}
            alt=""
            className="sp-topbar-cover"
          />

          <div>
            <p>
              {sound.name}
            </p>

            <span>
              {sound.artist}
            </span>
          </div>
        </div>

        <button
          className="sp-topbar-mute"
          onClick={() =>
            setIsMuted(
              (value) => !value
            )
          }
        >
          {isMuted ? (
            <VolumeX size={18} />
          ) : (
            <Volume2 size={18} />
          )}
        </button>
      </div>

      {/* SCROLL */}

      <div
        ref={containerRef}
        className="sp-scroll"
      >
        {/* SOUND HEADER */}

        <section className="sp-info-section">
          <div className="sp-info-inner">

            <button
              className="sp-round-button sp-header-back"
              onClick={() =>
                navigate(-1)
              }
            >
              <ArrowLeft size={20} />
            </button>

            <div className="sp-cover-wrap">
              <div className="sp-cover-ring" />

              <div className="sp-cover">
                <img
                  src={sound.cover}
                  alt={sound.name}
                />
              </div>

              <button
                className="sp-cover-play"
                onClick={() => {
                  setNeedsTap(false);

                  const video =
                    videoRefs.current[0];

                  if (video) {
                    video.muted =
                      isMuted;

                    video.play().catch(
                      () => {}
                    );
                  }

                  containerRef.current?.scrollTo(
                    {
                      top:
                        containerRef.current
                          .scrollHeight,
                      behavior:
                        "smooth",
                    }
                  );
                }}
              >
                <Play
                  size={20}
                  fill="#fff"
                />
              </button>
            </div>

            <h1>
              {sound.name}
            </h1>

            <p className="sp-artist">
              {sound.artist}
            </p>

            {sound.is_original && (
              <span className="sp-original">
                <Disc3 size={10} />
                Original Sound
              </span>
            )}

            {/* STATS */}

            <div className="sp-stats">
              <div>
                <Film size={13} />

                <b>
                  {formatCount(
                    sound.videos_count
                  )}
                </b>

                <span>
                  videos
                </span>
              </div>

              <i />

              <div>
                <Users size={13} />

                <b>
                  {formatCount(
                    sound.uses_count
                  )}
                </b>

                <span>
                  uses
                </span>
              </div>
            </div>

            {/* CREATOR */}

            {sound.created_by && (
              <div
                className="sp-creator"
                onClick={() =>
                  navigate(
                    `/viewprofile/${sound.created_by.id}`
                  )
                }
              >
                <img
                  src={
                    sound.created_by.avatar
                  }
                  alt=""
                />

                <div>
                  <small>
                    Created by
                  </small>

                  <strong>
                    @
                    {
                      sound.created_by
                        .username
                    }
                  </strong>
                </div>

                <button
                  onClick={(event) =>
                    event.stopPropagation()
                  }
                >
                  <Plus size={15} />
                </button>
              </div>
            )}

            {/* ACTIONS */}

            <div className="sp-actions">
              <button
                className="sp-use-button"
                onClick={useSound}
              >
                <Disc3 size={17} />
                Use this sound
              </button>

              <button
                className={`sp-save-button ${
                  isSoundSaved
                    ? "saved"
                    : ""
                }`}
                onClick={() =>
                  setIsSoundSaved(
                    (value) => !value
                  )
                }
              >
                <Bookmark
                  size={17}
                  fill={
                    isSoundSaved
                      ? "currentColor"
                      : "none"
                  }
                />

                {isSoundSaved
                  ? "Saved"
                  : "Save"}
              </button>

              <button
                className="sp-share-button"
                onClick={() => {
                  if (
                    navigator.clipboard
                  ) {
                    navigator.clipboard.writeText(
                      window.location
                        .href
                    );
                  }
                }}
              >
                <Share2 size={17} />
              </button>
            </div>

            <div className="sp-scroll-hint">
              <ChevronDown size={16} />

              <span>
                Scroll to see videos
              </span>

              <ChevronDown size={16} />
            </div>
          </div>
        </section>

        {/* VIDEOS */}

        {videos.map(
          (video, index) => {
            const isActive =
              index ===
              activeVideoIndex;

            return (
              <section
                key={video.id}
                className="sp-video-slide"
                data-vi={index}
                ref={(element) => {
                  slideRefs.current[
                    index
                  ] = element;
                }}
              >
                <video
                  ref={(element) => {
                    videoRefs.current[
                      index
                    ] = element;
                  }}
                  src={video.video_url}
                  className="sp-video"
                  loop
                  playsInline
                  muted={
                    needsTap ||
                    isMuted
                  }
                  preload="auto"
                  onClick={(event) =>
                    handleVideoTap(
                      event,
                      video,
                      index
                    )
                  }
                />

                <div className="sp-gradient" />

                {needsTap &&
                  isActive && (
                    <div
                      className="sp-tap-overlay"
                      onClick={(event) =>
                        handleVideoTap(
                          event,
                          video,
                          index
                        )
                      }
                    >
                      <div>
                        <Play
                          size={26}
                          fill="#fff"
                        />
                      </div>
                    </div>
                  )}

                {isActive &&
                  floatingHearts.map(
                    (heart) => (
                      <div
                        key={heart.id}
                        className="sp-floating-heart"
                        style={{
                          left:
                            heart.x +
                            "%",
                          bottom:
                            "60%",
                          animationDelay:
                            heart.delay +
                            "ms",
                        }}
                      >
                        {
                          heart.emoji
                        }
                      </div>
                    )
                  )}

                <div className="sp-caption">
                  <button
                    onClick={() =>
                      navigate(
                        `/viewprofile/${video.user_id}`
                      )
                    }
                  >
                    @{video.username}
                  </button>

                  <p>
                    {video.caption}
                  </p>

                  <div>
                    <Music size={11} />

                    <span>
                      {sound.name} —{" "}
                      {sound.artist}
                    </span>
                  </div>
                </div>

                <div className="sp-video-actions">
                  <button
                    onClick={(event) =>
                      handleLike(
                        event,
                        video
                      )
                    }
                    className={
                      likeAnimating[
                        video.id
                      ]
                        ? "bounce"
                        : ""
                    }
                  >
                    <Heart
                      size={28}
                      fill={
                        likedVideos[
                          video.id
                        ]
                          ? "#ff2d55"
                          : "none"
                      }
                      color={
                        likedVideos[
                          video.id
                        ]
                          ? "#ff2d55"
                          : "#fff"
                      }
                    />

                    <span>
                      {formatCount(
                        video.likes
                      )}
                    </span>
                  </button>

                  <button>
                    <MessageCircle
                      size={28}
                    />

                    <span>
                      {formatCount(
                        video.comments_count
                      )}
                    </span>
                  </button>

                  <button
                    onClick={() =>
                      handleSave(video)
                    }
                    className={
                      saveAnimating[
                        video.id
                      ]
                        ? "bounce"
                        : ""
                    }
                  >
                    <Bookmark
                      size={28}
                      fill={
                        savedVideos[
                          video.id
                        ]
                          ? "#ffd700"
                          : "none"
                      }
                    />

                    <span>
                      {formatCount(
                        video.saves
                      )}
                    </span>
                  </button>

                  <button>
                    <Share2 size={27} />

                    <span>
                      {formatCount(
                        video.shares
                      )}
                    </span>
                  </button>

                  <div
                    className="sp-avatar"
                    onClick={() =>
                      navigate(
                        `/viewprofile/${video.user_id}`
                      )
                    }
                  >
                    <img
                      src={video.avatar}
                      alt=""
                    />

                    <span>
                      <Plus size={10} />
                    </span>
                  </div>
                </div>

                <div className="sp-video-number">
                  {index + 1} /{" "}
                  {videos.length}
                </div>
              </section>
            );
          }
        )}

        <div
          ref={loadMoreRef}
          style={{
            height: 1,
          }}
        />

        {loadingMore && (
          <div className="sp-load-more">
            <div className="sp-spinner" />
            Loading more...
          </div>
        )}

        {!hasMore &&
          videos.length > 0 && (
            <div className="sp-end">
              You've seen all videos
            </div>
          )}

        <div
          style={{
            height: 80,
          }}
        />
      </div>

      {/* BOTTOM SOUND BAR */}

      <div className="sp-bottom-bar">
        <div
          className="sp-bottom-left"
          onClick={scrollToTop}
        >
          <div className="sp-bottom-cover">
            <img
              src={sound.cover}
              alt=""
            />
          </div>

          <div>
            <strong>
              {sound.name}
            </strong>

            <span>
              {sound.artist}
            </span>
          </div>
        </div>

        <button
          className="sp-bottom-use"
          onClick={useSound}
        >
          <Disc3 size={15} />
          Use
        </button>
      </div>
    </div>
  );
}

const SP_STYLES = `
  * {
    box-sizing: border-box;
  }

  @keyframes spinSlow {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes heartPop {
    0% {
      opacity: 0;
      transform:
        translate(-50%,-50%)
        scale(.3);
    }

    20% {
      opacity: 1;
      transform:
        translate(-50%,-50%)
        scale(1.4)
        rotate(20deg);
    }

    100% {
      opacity: 0;
      transform:
        translate(-50%,-180%)
        scale(.6);
    }
  }

  @keyframes floatHeart {
    0% {
      opacity: 1;
      transform:
        translateY(0)
        scale(.5);
    }

    100% {
      opacity: 0;
      transform:
        translateY(-180px)
        translateX(40px)
        scale(1.3);
    }
  }

  @keyframes bounce {
    0% {
      transform: scale(1);
    }

    40% {
      transform: scale(1.4);
    }

    70% {
      transform: scale(.9);
    }

    100% {
      transform: scale(1);
    }
  }

  .sp {
    position: fixed;
    inset: 0;

    overflow: hidden;

    background:
      var(--bg-primary, #0b0b0d);

    color:
      var(--text-primary, #fff);
  }

  .sp-scroll {
    width: 100%;
    height: 100%;

    overflow-y: auto;
    overflow-x: hidden;

    scroll-snap-type:
      y proximity;

    -webkit-overflow-scrolling:
      touch;
  }

  .sp-scroll::-webkit-scrollbar {
    display: none;
  }

  .sp-loading {
    width: 100%;
    height: 100%;

    display: flex;
    flex-direction: column;

    align-items: center;
    justify-content: center;

    gap: 15px;

    color:
      var(--text-muted, #888);
  }

  .spin-slow {
    animation:
      spinSlow 3s linear infinite;
  }

  .sp-round-button {
    width: 40px;
    height: 40px;

    border: 0;
    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    color: #fff;
    background: rgba(0,0,0,.4);

    cursor: pointer;
  }

  .sp-header-back {
    position: absolute;
    left: 0;
    top: 0;
  }

  .sp-info-section {
    min-height: 100vh;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 25px;

    scroll-snap-align: start;
  }

  .sp-info-inner {
    position: relative;

    width: 100%;
    max-width: 380px;

    display: flex;
    flex-direction: column;

    align-items: center;

    gap: 12px;
  }

  .sp-cover-wrap {
    position: relative;

    width: 145px;
    height: 145px;

    margin-top: 20px;
  }

  .sp-cover-ring {
    position: absolute;
    inset: -5px;

    border-radius: 50%;

    background:
      conic-gradient(
        #ff2d55,
        #ff6b35,
        #ffd700,
        #00f2ea,
        #ff2d55
      );

    animation:
      spinSlow 4s linear infinite;
  }

  .sp-cover {
    position: relative;

    width: 100%;
    height: 100%;

    overflow: hidden;

    border-radius: 50%;

    border:
      4px solid
      var(--bg-primary, #0b0b0d);
  }

  .sp-cover img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .sp-cover-play {
    position: absolute;

    right: -3px;
    bottom: -3px;

    width: 43px;
    height: 43px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 3px solid
      var(--bg-primary, #0b0b0d);

    border-radius: 50%;

    background:
      var(--accent-color, #ff2d55);

    color: #fff;

    cursor: pointer;
  }

  .sp-info-inner h1 {
    margin: 5px 0 0;

    color:
      var(--text-primary, #fff);

    font-size: 23px;
    font-weight: 800;

    text-align: center;
  }

  .sp-artist {
    margin: 0;

    color:
      var(--text-muted, #999);

    font-size: 14px;
  }

  .sp-original {
    display: inline-flex;
    align-items: center;
    gap: 5px;

    padding: 4px 10px;

    border-radius: 20px;

    color:
      var(--accent-color, #ff2d55);

    background:
      var(--accent-glow,
      rgba(255,45,85,.1));

    font-size: 10px;
    font-weight: 700;
  }

  .sp-stats {
    display: flex;
    align-items: center;
    gap: 20px;

    padding: 10px 22px;

    border-radius: 20px;

    background:
      var(--bg-tertiary,
      rgba(255,255,255,.05));

    border:
      1px solid
      var(--border-color,
      rgba(255,255,255,.08));
  }

  .sp-stats > div {
    display: flex;
    align-items: center;
    gap: 5px;

    color:
      var(--text-muted, #999);
  }

  .sp-stats b {
    color: #fff;
    font-size: 14px;
  }

  .sp-stats span {
    font-size: 11px;
  }

  .sp-stats i {
    width: 1px;
    height: 20px;

    background:
      rgba(255,255,255,.12);
  }

  .sp-creator {
    width: 100%;

    display: flex;
    align-items: center;
    gap: 10px;

    padding: 10px 13px;

    border-radius: 15px;

    background:
      rgba(255,255,255,.05);

    border:
      1px solid
      rgba(255,255,255,.08);

    cursor: pointer;
  }

  .sp-creator img {
    width: 38px;
    height: 38px;

    border-radius: 50%;

    object-fit: cover;
  }

  .sp-creator > div {
    flex: 1;
  }

  .sp-creator small {
    display: block;

    color:
      rgba(255,255,255,.35);

    font-size: 9px;
  }

  .sp-creator strong {
    color: #fff;
    font-size: 12px;
  }

  .sp-creator button {
    width: 32px;
    height: 32px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;
    border-radius: 50%;

    color: #fff;

    background:
      var(--accent-color, #ff2d55);

    cursor: pointer;
  }

  .sp-actions {
    width: 100%;

    display: flex;
    gap: 8px;
  }

  .sp-use-button {
    flex: 1;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;

    padding: 12px;

    border: 0;
    border-radius: 12px;

    color: #fff;

    background:
      linear-gradient(
        135deg,
        #ff2d55,
        #ff6b35
      );

    font-size: 13px;
    font-weight: 800;

    cursor: pointer;
  }

  .sp-save-button,
  .sp-share-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;

    padding: 12px;

    border:
      1px solid
      rgba(255,255,255,.1);

    border-radius: 12px;

    color:
      rgba(255,255,255,.65);

    background:
      rgba(255,255,255,.05);

    cursor: pointer;
  }

  .sp-save-button.saved {
    color:
      var(--accent-color, #ff2d55);

    border-color:
      var(--accent-color, #ff2d55);
  }

  .sp-share-button {
    width: 47px;
  }

  .sp-scroll-hint {
    display: flex;
    align-items: center;
    gap: 7px;

    margin-top: 12px;

    color:
      rgba(255,255,255,.3);

    font-size: 11px;
  }

  .sp-video-slide {
    position: relative;

    width: 100%;
    height: 100vh;

    overflow: hidden;

    scroll-snap-align: start;
  }

  .sp-video {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: cover;

    background: #000;
  }

  .sp-gradient {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;

    height: 55%;

    pointer-events: none;

    background:
      linear-gradient(
        to top,
        rgba(0,0,0,.75),
        transparent
      );
  }

  .sp-tap-overlay {
    position: absolute;
    inset: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    background:
      rgba(0,0,0,.2);

    cursor: pointer;
  }

  .sp-tap-overlay > div {
    width: 65px;
    height: 65px;

    display: flex;
    align-items: center;
    justify-content: center;

    border-radius: 50%;

    background:
      rgba(255,255,255,.15);

    backdrop-filter:
      blur(10px);
  }

  .sp-heart-pop {
    position: fixed;

    z-index: 999;

    pointer-events: none;

    font-size: 90px;

    animation:
      heartPop .9s ease forwards;
  }

  .sp-floating-heart {
    position: absolute;

    z-index: 5;

    pointer-events: none;

    font-size: 20px;

    animation:
      floatHeart 1.4s linear forwards;
  }

  .sp-caption {
    position: absolute;

    z-index: 5;

    left: 14px;
    right: 90px;
    bottom: 88px;
  }

  .sp-caption button {
    padding: 0;

    border: 0;

    color: #fff;
    background: transparent;

    font-size: 15px;
    font-weight: 800;

    cursor: pointer;
  }

  .sp-caption p {
    margin: 5px 0;

    color:
      rgba(255,255,255,.9);

    font-size: 13px;
  }

  .sp-caption > div {
    display: flex;
    align-items: center;
    gap: 5px;

    color:
      rgba(255,255,255,.55);

    font-size: 11px;
  }

  .sp-video-actions {
    position: absolute;

    z-index: 6;

    right: 10px;
    bottom: 90px;

    display: flex;
    flex-direction: column;
    align-items: center;

    gap: 18px;

    padding: 10px 6px;

    border-radius: 23px;

    background:
      rgba(0,0,0,.12);
  }

  .sp-video-actions button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;

    padding: 0;

    border: 0;

    color: #fff;
    background: transparent;

    cursor: pointer;
  }

  .sp-video-actions button span {
    font-size: 10px;
    font-weight: 700;
  }

  .bounce {
    animation:
      bounce .45s ease;
  }

  .sp-avatar {
    position: relative;

    width: 44px;
    height: 44px;

    border-radius: 50%;

    border:
      2px solid
      rgba(255,255,255,.4);

    cursor: pointer;
  }

  .sp-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;

    border-radius: 50%;
  }

  .sp-avatar span {
    position: absolute;

    left: 50%;
    bottom: -7px;

    transform:
      translateX(-50%);

    width: 18px;
    height: 18px;

    display: flex;
    align-items: center;
    justify-content: center;

    border-radius: 50%;

    color: #fff;

    background:
      var(--accent-color, #ff2d55);
  }

  .sp-video-number {
    position: absolute;

    z-index: 5;

    top: 16px;
    left: 50%;

    transform:
      translateX(-50%);

    padding: 5px 13px;

    border-radius: 20px;

    background:
      rgba(0,0,0,.4);

    color:
      rgba(255,255,255,.8);

    font-size: 11px;
    font-weight: 700;
  }

  .sp-topbar {
    position: fixed;

    z-index: 50;

    top: 0;
    left: 0;
    right: 0;

    display: flex;
    align-items: center;
    gap: 9px;

    padding: 9px 13px;

    background:
      rgba(0,0,0,.88);

    backdrop-filter:
      blur(20px);

    transform:
      translateY(-100%);

    transition:
      transform .25s ease;
  }

  .sp-topbar-show {
    transform:
      translateY(0);
  }

  .sp-topbar-cover {
    width: 36px;
    height: 36px;

    border-radius: 50%;

    object-fit: cover;
  }

  .sp-topbar-info {
    flex: 1;

    display: flex;
    align-items: center;
    gap: 9px;

    min-width: 0;

    cursor: pointer;
  }

  .sp-topbar-info p {
    margin: 0;

    color: #fff;

    font-size: 12px;
    font-weight: 800;
  }

  .sp-topbar-info span {
    color:
      rgba(255,255,255,.5);

    font-size: 10px;
  }

  .sp-topbar-mute {
    width: 36px;
    height: 36px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;
    border-radius: 50%;

    color: #fff;

    background:
      rgba(255,255,255,.1);

    cursor: pointer;
  }

  .sp-bottom-bar {
    position: fixed;

    z-index: 50;

    left: 0;
    right: 0;
    bottom: 0;

    display: flex;
    align-items: center;
    justify-content: space-between;

    padding:
      9px 13px
      max(9px, env(safe-area-inset-bottom));

    background:
      rgba(0,0,0,.9);

    backdrop-filter:
      blur(20px);

    border-top:
      1px solid
      rgba(255,255,255,.07);
  }

  .sp-bottom-left {
    min-width: 0;

    display: flex;
    align-items: center;
    gap: 9px;

    cursor: pointer;
  }

  .sp-bottom-cover {
    width: 36px;
    height: 36px;

    overflow: hidden;

    border-radius: 50%;
  }

  .sp-bottom-cover img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .sp-bottom-left strong {
    display: block;

    max-width: 200px;

    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    color: #fff;

    font-size: 12px;
  }

  .sp-bottom-left span {
    display: block;

    color:
      rgba(255,255,255,.45);

    font-size: 10px;
  }

  .sp-bottom-use {
    display: flex;
    align-items: center;
    gap: 5px;

    padding: 8px 16px;

    border: 0;
    border-radius: 10px;

    color: #fff;

    background:
      var(--accent-color, #ff2d55);

    font-size: 12px;
    font-weight: 800;

    cursor: pointer;
  }

  .sp-load-more {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    padding: 25px;

    color:
      rgba(255,255,255,.5);

    font-size: 12px;
  }

  .sp-spinner {
    width: 17px;
    height: 17px;

    border: 2px solid
      rgba(255,255,255,.15);

    border-top-color:
      var(--accent-color, #ff2d55);

    border-radius: 50%;

    animation:
      spinSlow .8s linear infinite;
  }

  .sp-end {
    padding: 30px;

    text-align: center;

    color:
      rgba(255,255,255,.3);

    font-size: 11px;
  }

  .sp-back-button {
    padding: 10px 18px;

    border: 0;
    border-radius: 10px;

    color: #fff;

    background:
      var(--accent-color, #ff2d55);

    cursor: pointer;
  }

  @media (max-width: 600px) {
    .sp-info-section {
      padding: 18px;
    }

    .sp-cover-wrap {
      width: 125px;
      height: 125px;
    }

    .sp-info-inner h1 {
      font-size: 21px;
    }

    .sp-caption {
      right: 80px;
    }
  }
`;
