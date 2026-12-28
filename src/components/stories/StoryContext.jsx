
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";

import { BACKEND } from "../../utils/api";

const StoryContext = createContext(null);

export function StoryProvider({ children }) {
  const [stories, setStories] = useState([]);
  const [currentStoryId, setCurrentStoryId] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const formatStories = useCallback((items) => {
    return (items || []).map((item) => ({
      id: String(item.id),

      user: {
        id: String(item.user_id),
        username: item.username || item.display_name || "User",
        avatar: item.profile_url || "",
      },

      media: {
        type: item.media_type || "text",
        url: item.media_url || "",
      },

      textContent: item.text_content || "",
      caption: item.caption || "",
      createdAt: new Date(item.created_at).getTime(),
      expiresAt: new Date(item.expires_at).getTime(),
      duration: item.duration || 15,
      privacy: item.visibility || "private",
      viewed: false,

      music: null,
      mood: null,
      stickers: [],
      mentions: [],
      hashtags: [],
      interactive: null,
      effects: [],
    }));
  }, []);

  const loadStories = useCallback(async () => {
    const token = localStorage.getItem("mintza_token");

    if (!token) {
      setStories([]);
      setLoading(false);
      setError("Please sign in to view Stories.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${BACKEND.replace(/\/$/, "")}/api/stories/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load Stories.");
      }

      setStories(formatStories(data.stories));
      setError("");
    } catch (err) {
      console.error("[STORIES] Load error:", err);
      setError(err.message || "Unable to load Stories.");
    } finally {
      setLoading(false);
    }
  }, [formatStories]);

  const loadUserStories = useCallback(async (userId) => {
    const token = localStorage.getItem("mintza_token");

    if (!token) {
      setError("Please sign in to view Stories.");
      return false;
    }

    setLoading(true);
    setError("");
    setCurrentStoryId(null);

    try {
      const response = await fetch(
        `${BACKEND.replace(/\/$/, "")}/api/stories/user/${encodeURIComponent(userId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load Stories.");
      }

      const formattedStories = formatStories(data.stories);

      setStories((current) => {
        const otherUsersStories = current.filter(
          (story) => story.user.id !== String(userId)
        );

        return [
          ...otherUsersStories,
          ...formattedStories,
        ];
      });

      return formattedStories.length > 0;
    } catch (err) {
      console.error("[STORIES] User Stories error:", err);
      setError(err.message || "Unable to load Stories.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [formatStories]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const activeStories = useMemo(() => {
    const now = Date.now();

    return stories.filter(
      (story) => !story.expiresAt || story.expiresAt > now
    );
  }, [stories]);

  const createDraft = useCallback((values = {}) => {
    setDraft({
      id: `draft-${Date.now()}`,
      media: null,
      caption: "",
      privacy: "followers",
      music: null,
      mood: null,
      stickers: [],
      mentions: [],
      hashtags: [],
      interactive: null,
      effects: [],
      ...values,
    });

    setComposerOpen(true);
  }, []);

  const updateDraft = useCallback((updates) => {
    setDraft((current) => ({
      ...current,
      ...updates,
    }));
  }, []);

  const publishStory = useCallback(async () => {
    await loadStories();
    setDraft(null);
    setComposerOpen(false);
    return true;
  }, [loadStories]);

  const deleteStory = useCallback((storyId) => {
    setStories((current) =>
      current.filter((story) => story.id !== String(storyId))
    );

    setCurrentStoryId((current) =>
      current === String(storyId) ? null : current
    );
  }, []);

  const markViewed = useCallback((storyId) => {
    setStories((current) =>
      current.map((story) =>
        story.id === String(storyId)
          ? { ...story, viewed: true }
          : story
      )
    );
  }, []);

  const openStory = useCallback((storyId) => {
    setCurrentStoryId(String(storyId));
    markViewed(storyId);
  }, [markViewed]);

  const closeStory = useCallback(() => {
    setCurrentStoryId(null);
  }, []);

  const value = {
    stories: activeStories,
    currentStoryId,
    composerOpen,
    draft,
    loading,
    error,
    loadStories,
    loadUserStories,
    setComposerOpen,
    setDraft,
    createDraft,
    updateDraft,
    publishStory,
    deleteStory,
    markViewed,
    openStory,
    closeStory,
  };

  return (
    <StoryContext.Provider value={value}>
      {children}
    </StoryContext.Provider>
  );
}

export function useStories() {
  const context = useContext(StoryContext);

  if (!context) {
    throw new Error("useStories must be used inside StoryProvider");
  }

  return context;
}
