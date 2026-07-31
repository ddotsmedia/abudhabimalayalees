'use client';

import { useEffect, useState } from 'react';

interface RegisterNowButtonProps {
  targetId: string;
  className: string;
}

export function RegisterNowButton({ targetId, className }: RegisterNowButtonProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const targetElement = document.getElementById(targetId);
    if (!targetElement) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(targetElement);
    return () => observer.disconnect();
  }, [targetId]);

  if (!isVisible) return null;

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
