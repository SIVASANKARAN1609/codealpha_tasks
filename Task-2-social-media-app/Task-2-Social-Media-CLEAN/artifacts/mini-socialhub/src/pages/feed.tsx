import { useGetPosts } from "@workspace/api-client-react";
import { PostCard } from "@/components/post/post-card";
import { CreatePost } from "@/components/post/create-post";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useGetFeedStats, getGetFeedStatsQueryKey } from "@workspace/api-client-react";

export function Feed() {
  const { data: posts, isLoading } = useGetPosts();
  const { data: stats } = useGetFeedStats({
    query: {
      queryKey: getGetFeedStatsQueryKey()
    }
  });

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Campus Feed</h1>
        {stats && (
          <div className="flex gap-4 text-sm text-muted-foreground font-medium">
            <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-1 rounded-full">
              <span className="text-foreground">{stats.totalUsers}</span> Students
            </div>
            <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-1 rounded-full">
              <span className="text-foreground">{stats.totalPosts}</span> Posts
            </div>
          </div>
        )}
      </div>

      <CreatePost />

      <div className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts?.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl border border-dashed">
            <p className="text-muted-foreground">No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          posts?.map((post) => (
            <PostCard key={post.id} post={post} />
          ))
        )}
      </div>
    </div>
  );
}
