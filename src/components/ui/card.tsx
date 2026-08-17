import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-(--radius-card) border border-sand/60 bg-white/55 p-6 shadow-cozy backdrop-blur-sm",
        className,
      )}
      {...props}
    />
  );
}
