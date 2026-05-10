import { useGetTrendingPosts, getGetTrendingPostsQueryKey } from "@workspace/api-client-react";
import { PostCard } from "@/components/post/post-card";
import { Loader2, TrendingUp } from "lucide-react";

export function Trending() {
  const { data: posts, isLoading } = useGetTrendingPosts({
    query: {
      queryKey: getGetTrendingPostsQueryKey(),
    }
  });

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <TrendingUp className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trending</h1>
          <p className="text-muted-foreground">The most popular posts on campus right now.</p>
        </div>
      </div>

      <div className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts?.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl border border-dashed">
            <p className="text-muted-foreground">Nothing trending right now. Be the first to start a trend!</p>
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
