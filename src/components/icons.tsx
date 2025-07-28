import type { SVGProps } from "react";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M14.5 2.5a2.5 2.5 0 0 0-5 0V6a2.5 2.5 0 0 0 5 0V2.5z" />
      <path d="M12 12.5a2.5 2.5 0 0 0-5 0V16a2.5 2.5 0 0 0 5 0v-3.5z" />
      <path d="M9.5 21.5a2.5 2.5 0 0 0 5 0V18a2.5 2.5 0 0 0-5 0v3.5z" />
      <path d="M12 6V4" />
      <path d="M12 16v-2" />
      <path d="M12 20v-2" />
    </svg>
  );
}
