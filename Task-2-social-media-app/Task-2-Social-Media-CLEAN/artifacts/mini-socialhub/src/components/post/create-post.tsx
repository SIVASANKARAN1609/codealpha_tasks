import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCreatePost, getGetPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Image as ImageIcon, Loader2 } from "lucide-react";

const createPostSchema = z.object({
  caption: z.string().min(1, "Caption is required").max(500, "Caption is too long"),
  image: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type CreatePostFormValues = z.infer<typeof createPostSchema>;

export function CreatePost() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showImageInput, setShowImageInput] = useState(false);

  const form = useForm<CreatePostFormValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      caption: "",
      image: "",
    },
  });

  const createPost = useCreatePost({
    mutation: {
      onSuccess: () => {
        form.reset();
        setShowImageInput(false);
        queryClient.invalidateQueries({ queryKey: getGetPostsQueryKey() });
        toast({ title: "Post created successfully!" });
      },
      onError: (error) => {
        toast({ title: "Failed to create post", description: error.message, variant: "destructive" });
      },
    },
  });

  const onSubmit = (data: CreatePostFormValues) => {
    createPost.mutate({ data });
  };

  if (!currentUser) return null;

  return (
    <div className="bg-card border rounded-xl p-4 shadow-sm mb-6">
      <div className="flex gap-4">
        <Avatar className="w-10 h-10 border-2 border-primary/20 shrink-0">
          <AvatarImage src={currentUser.profilePic || undefined} />
          <AvatarFallback>{currentUser.username[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="caption"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        placeholder="What's happening on campus?"
                        className="min-h-[80px] resize-none border-none focus-visible:ring-0 px-0 py-2 text-lg bg-transparent"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {showImageInput && (
                <FormField
                  control={form.control}
                  name="image"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          placeholder="Paste an image URL..."
                          {...field}
                          className="bg-muted/50"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div className="flex items-center justify-between pt-2 border-t">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-primary rounded-full"
                  onClick={() => setShowImageInput(!showImageInput)}
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Photo
                </Button>
                
                <Button 
                  type="submit" 
                  disabled={!form.formState.isValid || createPost.isPending}
                  className="rounded-full px-6 font-semibold"
                >
                  {createPost.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Post
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
