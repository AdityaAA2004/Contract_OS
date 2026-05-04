"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const resolved = mounted ? theme : "system";
  const next = resolved === "dark" ? "light" : resolved === "light" ? "system" : "dark";
  const Icon = resolved === "dark" ? Moon : resolved === "light" ? Sun : Monitor;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(next)}
      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-zinc-700"
      title={`Theme: ${resolved}`}
    >
      <Icon className="h-3.5 w-3.5" />
    </Button>
  );
}
