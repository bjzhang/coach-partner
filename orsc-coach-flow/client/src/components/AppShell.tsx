import { Link, useLocation } from "wouter";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Home, Settings } from "lucide-react";
import { useEffect, useState } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const [isDark, setIsDark] = useState(() =>
    typeof window !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false,
  );

  useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <button
            onClick={() => setLocation("/")}
            className="hover-elevate -mx-2 rounded-md px-2 py-1"
            data-testid="link-home"
          >
            <Logo />
          </button>
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-nav-home">
                <Home className="mr-1.5 h-4 w-4" />
                所有访谈
              </Button>
            </Link>
            <Link href="/settings">
              <Button variant="ghost" size="sm" data-testid="button-nav-settings">
                <Settings className="mr-1.5 h-4 w-4" />
                教练档案
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="切换主题"
              data-testid="button-toggle-theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mx-auto mt-16 max-w-6xl px-6 py-8 text-xs text-muted-foreground">
        <p>
          基于 <span className="font-medium text-foreground/80">ORSC</span>
          （组织关系系统教练）框架与{" "}
          <span className="font-medium text-foreground/80">Co-Active</span> 共创式教练原则。
          访谈数据保存在本地服务器，可随时导出 Markdown。
        </p>
      </footer>
    </div>
  );
}
