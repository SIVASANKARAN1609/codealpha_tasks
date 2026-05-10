import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";
import { useToggleLike, useDeletePost, getGetPostsQueryKey, getGetUserPostsQueryKey, type Post } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, MoreHorizontal, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CommentSection } from "./comment-section";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const [isLikedLocally, setIsLikedLocally] = useState(post.isLiked);
  const [likesCountLocally, setLikesCountLocally] = useState(post.likesCount);

  const toggleLike = useToggleLike({
    mutation: {
      onMutate: async () => {
        // Optimistic update
        setIsLikedLocally(!isLikedLocally);
        setLikesCountLocally(prev => isLikedLocally ? prev - 1 : prev + 1);
      },
      onSuccess: (data) => {
        setIsLikedLocally(data.liked);
        setLikesCountLocally(data.likesCount);
      },
      onError: () => {
        // Revert on error
        setIsLikedLocally(post.isLiked);
        setLikesCountLocally(post.likesCount);
      }
    }
  });

  const deletePost = useDeletePost({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPostsQueryKey() });
        if (currentUser) {
          queryClient.invalidateQueries({ queryKey: getGetUserPostsQueryKey(currentUser.id) });
        }
        toast({ title: "Post deleted" });
      }
    }
  });

  const handleLike = () => {
    if (!currentUser) return;
    toggleLike.mutate({ postId: post.id });
  };

  const handleDelete = () => {
    if (!currentUser || post.userId !== currentUser.id) return;
    if (confirm("Are you sure you want to delete this post?")) {
      deletePost.mutate({ postId: post.id });
    }
  };

  const isOwnPost = currentUser?.id === post.userId;

  return (
    <div className="bg-card border rounded-xl shadow-sm mb-4 overflow-hidden hover-elevate transition-all duration-200">
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <Link href={`/profile/${post.userId}`} className="flex items-center gap-3 group">
            <Avatar className="w-10 h-10 border border-primary/10 transition-transform group-hover:scale-105">
              <AvatarImage src={post.author.profilePic || undefined} />
              <AvatarFallback>{post.author.username[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                {post.author.username}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
              </span>
            </div>
          </Link>

          {isOwnPost && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <p className="text-foreground whitespace-pre-wrap mb-4">{post.caption}</p>

        {post.image && (
          <div className="rounded-lg overflow-hidden border bg-muted mb-4 max-h-[500px]">
            <img 
              src={post.image} 
              alt="Post attachment" 
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        <div className="flex items-center gap-6 pt-2 border-t">
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "gap-2 rounded-full hover:bg-primary/10 transition-colors",
              isLikedLocally ? "text-primary font-medium" : "text-muted-foreground hover:text-primary"
            )}
            onClick={handleLike}
            disabled={toggleLike.isPending}
          >
            <Heart className={cn("w-5 h-5", isLikedLocally && "fill-current")} />
            <span>{likesCountLocally}</span>
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "gap-2 rounded-full hover:bg-secondary/20 transition-colors",
              showComments ? "text-secondary-foreground font-medium bg-secondary/10" : "text-muted-foreground hover:text-secondary-foreground"
            )}
            onClick={() => setShowComments(!showComments)}
          >
            <MessageCircle className={cn("w-5 h-5", showComments && "fill-current")} />
            <span>{post.commentsCount}</span>
          </Button>
        </div>
      </div>

      {showComments && (
        <div className="bg-muted/30 border-t p-4 sm:p-5">
          <CommentSection postId={post.id} />
        </div>
      )}
    </div>
  );
}
