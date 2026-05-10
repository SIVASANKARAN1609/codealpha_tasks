import { useState } from "react";
import { useSearchUsers, useToggleFollow, getSearchUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Search as SearchIcon, UserMinus, UserPlus } from "lucide-react";
import { Link } from "wouter";

export function Search() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useSearchUsers({ q: debouncedQuery }, {
    query: {
      enabled: debouncedQuery.length > 0,
      queryKey: getSearchUsersQueryKey({ q: debouncedQuery }),
    }
  });

  const toggleFollow = useToggleFollow({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getSearchUsersQueryKey({ q: debouncedQuery }) });
      }
    }
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <SearchIcon className="h-5 w-5 text-muted-foreground" />
        </div>
        <Input
          type="search"
          placeholder="Search for students..."
          className="pl-12 h-14 text-lg rounded-2xl bg-card border-none shadow-sm focus-visible:ring-1 focus-visible:ring-primary"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div>
        {query.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Enter a username to find people on campus.
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : users?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No students found matching "{query}".
          </div>
        ) : (
          <div className="grid gap-4">
            {users?.map((user) => (
              <div key={user.id} className="bg-card border rounded-xl p-4 flex items-center justify-between shadow-sm">
                <Link href={`/profile/${user.id}`} className="flex items-center gap-4 flex-1 overflow-hidden group">
                  <Avatar className="w-12 h-12 border border-primary/10 transition-transform group-hover:scale-105">
                    <AvatarImage src={user.profilePic || undefined} />
                    <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">{user.username}</h3>
                    {user.bio && <p className="text-sm text-muted-foreground truncate">{user.bio}</p>}
                  </div>
                </Link>
                
                <Button 
                  variant={user.isFollowing ? "outline" : "default"}
                  size="sm"
                  onClick={() => toggleFollow.mutate({ userId: user.id })}
                  disabled={toggleFollow.isPending}
                  className="ml-4 shrink-0 font-medium"
                >
                  {user.isFollowing ? (
                    <><UserMinus className="w-4 h-4 mr-2" /> Unfollow</>
                  ) : (
                    <><UserPlus className="w-4 h-4 mr-2" /> Follow</>
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
