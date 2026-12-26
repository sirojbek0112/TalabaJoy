import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SmartImage({ src, alt, className = '', loading = 'lazy' }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#121A2B] via-[#182238] to-[#0E1424] text-[#94A3B8] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="h-8 w-8 text-[#A78BFA]/70 mb-2" />
        <span className="px-4 text-center text-xs line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
