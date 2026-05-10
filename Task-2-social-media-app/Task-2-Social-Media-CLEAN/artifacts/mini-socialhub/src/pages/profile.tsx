import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetUserProfile, useGetUserPosts, useUpdateUserProfile, useToggleFollow, useGetFollowers, useGetFollowing, getGetUserProfileQueryKey, getGetUserPostsQueryKey, getGetFollowersQueryKey, getGetFollowingQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { PostCard } from "@/components/post/post-card";
import { Loader2, Edit2, UserPlus, UserMinus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

const editProfileSchema = z.object({
  bio: z.string().max(160).optional().or(z.literal("")),
  profilePic: z.string().url().optional().or(z.literal("")),
});

type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export function Profile() {
  const [match, params] = useRoute("/profile/:userId");
  const { currentUser } = useAuth();
  const [_, setLocation] = useLocation();

  if (params?.userId === "me" && currentUser) {
    setLocation(`/profile/${currentUser.id}`);
    return null;
  }

  const userId = params?.userId ? Number(params.userId) : currentUser?.id;

  if (!userId) return null;

  return <ProfileContent userId={userId} />;
}

function ProfileContent({ userId }: { userId: number }) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(userId, {
    query: {
      enabled: !!userId,
      queryKey: getGetUserProfileQueryKey(userId),
    }
  });

  const { data: posts, isLoading: isPostsLoading } = useGetUserPosts(userId, {
    query: {
      enabled: !!userId,
      queryKey: getGetUserPostsQueryKey(userId),
    }
  });

  const isOwnProfile = currentUser?.id === userId;

  const toggleFollow = useToggleFollow({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(userId) });
        if (currentUser) {
          queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(currentUser.id) });
        }
      }
    }
  });

  if (isProfileLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) return <div className="text-center py-12 text-muted-foreground">User not found</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-card rounded-2xl p-6 md:p-8 border shadow-sm text-center md:text-left">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-background shadow-lg">
            <AvatarImage src={profile.profilePic || undefined} />
            <AvatarFallback className="text-3xl">{profile.username[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 space-y-4 w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold">{profile.username}</h1>
                <p className="text-muted-foreground">{profile.email}</p>
              </div>
              
              <div className="flex justify-center md:justify-end">
                {isOwnProfile ? (
                  <EditProfileModal profile={profile} />
                ) : (
                  <Button 
                    variant={profile.isFollowing ? "outline" : "default"}
                    onClick={() => toggleFollow.mutate({ userId })}
                    disabled={toggleFollow.isPending}
                    className="w-full md:w-auto font-medium"
                  >
                    {profile.isFollowing ? (
                      <><UserMinus className="w-4 h-4 mr-2" /> Unfollow</>
                    ) : (
                      <><UserPlus className="w-4 h-4 mr-2" /> Follow</>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {profile.bio && <p className="text-foreground">{profile.bio}</p>}

            <div className="flex justify-center md:justify-start gap-6 border-t pt-4">
              <div className="text-center">
                <span className="block font-bold text-xl">{profile.postsCount}</span>
                <span className="text-sm text-muted-foreground">Posts</span>
              </div>
              <FollowersModal userId={userId} count={profile.followersCount} type="followers" />
              <FollowersModal userId={userId} count={profile.followingCount} type="following" />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight">Posts</h2>
        {isPostsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts?.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl border border-dashed">
            <p className="text-muted-foreground">No posts yet.</p>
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

function EditProfileModal({ profile }: { profile: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      bio: profile.bio || "",
      profilePic: profile.profilePic || "",
    },
  });

  const updateProfile = useUpdateUserProfile({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(profile.id) });
        setOpen(false);
        toast({ title: "Profile updated" });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full md:w-auto font-medium">
          <Edit2 className="w-4 h-4 mr-2" /> Edit Profile
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => updateProfile.mutate({ userId: profile.id, data }))} className="space-y-4">
            <FormField
              control={form.control}
              name="profilePic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Profile Picture URL</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bio</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Tell us about yourself..." className="resize-none" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function FollowersModal({ userId, count, type }: { userId: number, count: number, type: "followers" | "following" }) {
  const [open, setOpen] = useState(false);
  
  const { data: users, isLoading } = type === "followers" 
    ? useGetFollowers(userId, { query: { enabled: open, queryKey: getGetFollowersQueryKey(userId) } })
    : useGetFollowing(userId, { query: { enabled: open, queryKey: getGetFollowingQueryKey(userId) } });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="text-center hover:opacity-80 transition-opacity">
          <span className="block font-bold text-xl">{count}</span>
          <span className="text-sm text-muted-foreground capitalize">{type}</span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="capitalize">{type}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto space-y-4 pt-4">
          {isLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : users?.length === 0 ? (
            <div className="text-center text-muted-foreground py-4">No {type} yet.</div>
          ) : (
            users?.map((user) => (
              <Link key={user.id} href={`/profile/${user.id}`} onClick={() => setOpen(false)}>
                <div className="flex items-center gap-3 p-2 hover:bg-muted rounded-lg transition-colors cursor-pointer">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={user.profilePic || undefined} />
                    <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <div className="font-medium truncate">{user.username}</div>
                    {user.bio && <div className="text-xs text-muted-foreground truncate">{user.bio}</div>}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
