'use client';

interface RegisterNowButtonProps {
  targetId: string;
  className: string;
}

export function RegisterNowButton({ targetId, className }: RegisterNowButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }}
      className={className}
    >
      Register now
    </button>
  );
}
