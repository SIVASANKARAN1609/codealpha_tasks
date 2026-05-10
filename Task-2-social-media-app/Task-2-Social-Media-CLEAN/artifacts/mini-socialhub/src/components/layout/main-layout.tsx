import { useEffect } from "react";
import { Link, Route, Switch, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  Home, 
  TrendingUp, 
  Search as SearchIcon, 
  User as UserIcon,
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, logout, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isAuthenticated && location !== "/login" && location !== "/register") {
      setLocation("/login");
    }
  }, [isAuthenticated, location, setLocation]);

  if (!isAuthenticated) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const NavLinks = ({ className }: { className?: string }) => (
    <div className={cn("flex flex-col gap-2 p-4", className)}>
      <Link href="/feed" className={cn("flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground font-medium", location === "/feed" ? "bg-accent text-accent-foreground" : "text-foreground")}>
        <Home className="w-5 h-5" /> Feed
      </Link>
      <Link href="/trending" className={cn("flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground font-medium", location === "/trending" ? "bg-accent text-accent-foreground" : "text-foreground")}>
        <TrendingUp className="w-5 h-5" /> Trending
      </Link>
      <Link href="/search" className={cn("flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground font-medium", location === "/search" ? "bg-accent text-accent-foreground" : "text-foreground")}>
        <SearchIcon className="w-5 h-5" /> Search
      </Link>
      {currentUser && (
        <Link href="/profile/me" className={cn("flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground font-medium", location.startsWith("/profile") ? "bg-accent text-accent-foreground" : "text-foreground")}>
          <UserIcon className="w-5 h-5" /> Profile
        </Link>
      )}
      <div className="flex-1" />
      <Button variant="ghost" onClick={logout} className="justify-start gap-3 mt-4 text-destructive hover:text-destructive hover:bg-destructive/10">
        <LogOut className="w-5 h-5" /> Logout
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background md:flex">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b bg-card sticky top-0 z-50">
        <div className="font-bold text-xl text-primary">MiniSocial</div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <div className="p-4 border-b">
              <div className="font-bold text-xl text-primary">MiniSocial</div>
            </div>
            <NavLinks />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card h-screen sticky top-0 shrink-0">
        <div className="p-6">
          <Link href="/feed" className="font-bold text-3xl text-primary tracking-tight block">
            MiniSocial
          </Link>
        </div>
        
        {currentUser && (
          <div className="px-6 py-4 flex items-center gap-3 mb-4">
            <Avatar className="w-10 h-10 border-2 border-primary/20">
              <AvatarImage src={currentUser.profilePic || undefined} />
              <AvatarFallback>{currentUser.username[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
              <span className="font-medium truncate">{currentUser.username}</span>
              <span className="text-xs text-muted-foreground truncate">Student</span>
            </div>
          </div>
        )}
        
        <NavLinks className="flex-1" />
      </aside>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full md:px-8 py-6">
        {children}
      </main>
      
      {/* Right Sidebar Placeholder (e.g. for Who to follow, trends preview) */}
      <aside className="hidden xl:block w-80 shrink-0 border-l bg-card/50 h-screen sticky top-0 p-6">
        <div className="bg-card rounded-xl p-4 border shadow-sm">
          <h3 className="font-bold text-lg mb-2">Campus Noticeboard</h3>
          <p className="text-sm text-muted-foreground mb-4">Stay updated with the latest events and discussions happening around campus.</p>
          <div className="space-y-3">
            <div className="p-3 bg-primary/10 rounded-lg text-primary text-sm font-medium">
              Hackathon 2024 Registration Open!
            </div>
            <div className="p-3 bg-secondary/20 rounded-lg text-secondary-foreground text-sm font-medium">
              Spring Fest Lineup Announced
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
