import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatDistanceToNow } from "date-fns";
import { useGetComments, useAddComment, getGetCommentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Loader2, Send } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface CommentSectionProps {
  postId: number;
}

const commentSchema = z.object({
  text: z.string().min(1).max(200),
});

type CommentFormValues = z.infer<typeof commentSchema>;

export function CommentSection({ postId }: CommentSectionProps) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { data: comments = [], isLoading } = useGetComments(postId, {
    query: {
      enabled: !!postId,
      queryKey: getGetCommentsQueryKey(postId),
    }
  });

  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: "" },
  });

  const addComment = useAddComment({
    mutation: {
      onSuccess: () => {
        form.reset();
        queryClient.invalidateQueries({ queryKey: getGetCommentsQueryKey(postId) });
      }
    }
  });

  const onSubmit = (data: CommentFormValues) => {
    addComment.mutate({ postId, data });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">No comments yet. Be the first!</p>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="flex gap-3">
              <Link href={`/profile/${comment.userId}`} className="shrink-0">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={comment.author.profilePic || undefined} />
                  <AvatarFallback>{comment.author.username[0].toUpperCase()}</AvatarFallback>
                </Avatar>
              </Link>
              <div className="flex flex-col flex-1">
                <div className="bg-card border rounded-2xl rounded-tl-none px-4 py-2">
                  <Link href={`/profile/${comment.userId}`} className="font-semibold text-sm hover:underline">
                    {comment.author.username}
                  </Link>
                  <p className="text-sm text-foreground mt-0.5">{comment.text}</p>
                </div>
                <span className="text-[10px] text-muted-foreground mt-1 ml-1">
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {currentUser && (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2 mt-4 pt-4 border-t">
            <Avatar className="w-8 h-8 shrink-0">
              <AvatarImage src={currentUser.profilePic || undefined} />
              <AvatarFallback>{currentUser.username[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <FormField
              control={form.control}
              name="text"
              render={({ field }) => (
                <FormItem className="flex-1 space-y-0">
                  <FormControl>
                    <Input 
                      placeholder="Write a comment..." 
                      className="rounded-full bg-background border-muted-foreground/20 focus-visible:ring-primary/50"
                      autoComplete="off"
                      {...field} 
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!form.formState.isValid || addComment.isPending}
              className="rounded-full shrink-0 h-10 w-10"
            >
              {addComment.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </Form>
      )}
    </div>
  );
}
