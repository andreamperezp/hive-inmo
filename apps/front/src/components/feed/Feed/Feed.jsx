"use client";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./Feed.module.scss";
import PostCard from "../PostCard/PostCard";
import PostForm from "../PostForm/PostForm";
import useAccountStatus from "@/hooks/useAccountStatus";
import { PENDING_MESSAGE } from "@/constants/accountReview";
import { Button } from "@/components/ui";
import { getAllPosts, createPost, getPostById } from "@/actions";
import { usePosts } from "@/contexts/PostsContext";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import Image from "next/image";
import SponsoredPost from "@/components/ads/SponsoredPost/SponsoredPost";

/**
 * Feed component. Los anuncios del feed llegan desde page.jsx (cargados por el
 * equipo de hive en el panel) y se intercalan cada `feedEvery` publicaciones.
 */
const Feed = ({ user, feedAds = [], feedEvery = 5 }) => {
  const {
    posts,
    appendPostsWithPagination,
    hasMore,
    setHasMorePosts,
    setPosts,
    pagination,
  } = usePosts();
  const [isPostFormOpen, setIsPostFormOpen] = useState(false);
  const { isPending: accountPending } = useAccountStatus();
  const [loading, setLoading] = useState(false);
  const [focusedPostId, setFocusedPostId] = useState(null);
  const searchParams = useSearchParams();
  const processedPostIdRef = useRef(null);
  const postIdParam = useMemo(() => searchParams.get("post"), [searchParams]);
  useEffect(() => {
    const id = postIdParam;
    if (!id || processedPostIdRef.current === id) return;
    (async () => {
      try {
        const data = await getPostById(id);
        const post = data?.data || data;
        if (!post?.id) return;
        setPosts((prev) => {
          const without = prev.filter((p) => p.id !== post.id);
          return [post, ...without];
        });
        setFocusedPostId(post.id);
        processedPostIdRef.current = id;
      } catch (error) {
        console.error("Error fetching post by id:", error);
      }
    })();
  }, [postIdParam, setPosts]);
  const handleCreatePost = async (postData) => {
    try {
      const result = await createPost(postData);
      if (result?.blocked) {
        throw new Error("You are blocked from this community");
      }
      if (result?.redirectTo) {
        window.location.href = result.redirectTo;
        return;
      }
      const newPost = result?.data || result;
      // Add new post to the beginning of the list
      setPosts((prev) => [newPost, ...prev]);
    } catch (error) {
      console.error("Error creating post:", error);
      if (error?.redirectTo) {
        window.location.href = error.redirectTo;
        return;
      }
      throw error;
    }
  };

  const loadMorePosts = useCallback(async () => {
    if (!hasMore || loading) return;

    try {
      setLoading(true);
      const nextPage = pagination.page + 1;
      const data = await getAllPosts(nextPage, 10);

      if (
        data &&
        data.data &&
        Array.isArray(data.data) &&
        data.data.length > 0
      ) {
        appendPostsWithPagination(data);
      } else {
        setHasMorePosts(false);
      }
    } catch (error) {
      console.error("Error loading more posts:", error);
    } finally {
      setLoading(false);
    }
  }, [
    hasMore,
    loading,
    pagination.page,
    appendPostsWithPagination,
    setHasMorePosts,
  ]);

  // Infinite scroll hook
  const { lastElementRef } = useInfiniteScroll({
    loadMore: loadMorePosts,
    hasMore,
    isLoading: loading,
    threshold: 100,
  });

  const adEvery = Number(feedEvery) > 0 ? Number(feedEvery) : 5;
  const adFor = (index) => {
    if (!feedAds.length || (index + 1) % adEvery !== 0) return null;
    return feedAds[Math.floor(index / adEvery) % feedAds.length];
  };

  return (
    <div className={styles.feedContainer}>
      <div className={styles.feedHeader}>
        <div className={styles.userPrompt}>
          <Image
            width={40}
            height={40}
            src={user?.avatarUrl ?? "/images/profile.svg"}
            alt="User avatar"
            className={styles.userAvatar}
            priority
            fetchPriority="high"
          />
          <button
            className={styles.promptButton}
            onClick={() => setIsPostFormOpen(true)}
            disabled={accountPending}
            title={accountPending ? PENDING_MESSAGE : undefined}
          >
            {accountPending
              ? "Vas a poder publicar cuando aprueben tu cuenta"
              : "¿Qué vas a compartir?"}
          </button>
        </div>

        <div className={styles.actionButtons}>
          <Button
            onClick={() => setIsPostFormOpen(true)}
            style={{ padding: "10px" }}
            disabled={accountPending}
            title={accountPending ? PENDING_MESSAGE : undefined}
          >
            Crear publicación
          </Button>
        </div>
      </div>

      <div className={styles.postsContainer}>
        {/* <span className={styles.postsTitle}>Publicaciones</span> */}
        {posts.map((post, index) => {
          const showActionsDisabled = post?.communityId && !post?.statusMember;
          const ad = adFor(index);

          return (
            <div key={post.id}>
              <PostCard
                post={post}
                forceOpenComments={post.id === focusedPostId}
                showActionsDisabled={showActionsDisabled}
              />
              {ad && <SponsoredPost ad={ad} />}
            </div>
          );
        })}

        {posts.length > 0 && hasMore && (
          <div
            ref={lastElementRef}
            className={styles.infiniteScrollTrigger}
            style={{ height: "1px", marginTop: "20px" }}
          ></div>
        )}

        {/* Show message when no more posts */}
        {posts.length > 0 && !hasMore && (
          <div className={styles.noMorePosts}>
            <span>No hay más publicaciones</span>
          </div>
        )}
      </div>

      <PostForm
        isOpen={isPostFormOpen}
        onClose={() => setIsPostFormOpen(false)}
        onSubmit={handleCreatePost}
      />
    </div>
  );
};

export default Feed;
