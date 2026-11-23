import type { SVGProps } from "react";

// Category markers for tags. Distinction is by SHAPE (layers vs. target), never
// by hue — tag color stays neutral so belt-accent reads only as "selected".

// Position — stacked layers (a body configuration / control state).
export function PositionIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3 3 7.5l9 4.5 9-4.5L12 3Z" />
      <path d="m3 12 9 4.5L21 12" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </svg>
  );
}

// Technique — concentric target (an identifiable action / attempt).
export function TechniqueIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TagCategoryIcon({
  category,
  ...props
}: { category: "position" | "technique" } & SVGProps<SVGSVGElement>) {
  return category === "position" ? (
    <PositionIcon {...props} />
  ) : (
    <TechniqueIcon {...props} />
  );
}
