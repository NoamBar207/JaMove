export function LiveCenterMessage({
  message,
  variant = "muted",
}: {
  message: string;
  variant?: "muted" | "error";
}) {
  return (
    <div className="live-page live-page--center">
      <p
        className={variant === "error" ? "live-page-error" : "live-page-muted"}
        {...(variant === "error" ? { role: "alert" as const } : {})}
      >
        {message}
      </p>
    </div>
  );
}
