"use client";
import { cn } from "./utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center font-medium rounded-xl transition-all active:scale-[0.97]",
        variant === "primary" && "bg-brand-500 text-white hover:bg-brand-600 shadow-md shadow-brand-500/20",
        variant === "secondary" && "bg-surface-100 text-surface-900 hover:bg-surface-200 dark:bg-surface-800 dark:text-white dark:hover:bg-surface-900",
        variant === "ghost" && "text-surface-800 hover:bg-surface-100 dark:text-surface-200 dark:hover:bg-surface-800",
        variant === "danger" && "bg-red-500 text-white hover:bg-red-600",
        size === "sm" && "px-3 py-1.5 text-sm",
        size === "md" && "px-5 py-2.5 text-sm",
        size === "lg" && "px-7 py-3.5 text-base",
        "disabled:opacity-50 disabled:pointer-events-none",
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
