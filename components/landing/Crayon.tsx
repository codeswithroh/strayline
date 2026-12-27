type Props = { colour?: string; className?: string };

export function Crayon({ colour = "#1c1b1f", className }: Props) {
  return (
    <svg viewBox="0 0 40 190" className={className} aria-hidden>
      <path d="M15 184q5 7 10 0l7-30H8z" fill={colour} />
      <path d="M2 20q0-16 18-16t18 16v136H2z" fill={colour} />
      <path d="M2 34h36v98H2z" fill="#ff5b3a" />
      <path d="M2 44h36M2 122h36" stroke="#18342f" strokeWidth="4" />
      <path d="M12 58q16 12 0 25t0 26" fill="none" stroke="#fffdf6" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
