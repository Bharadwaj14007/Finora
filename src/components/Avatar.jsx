import { useState } from 'react';
import { initialsFromName } from '../utils/format.js';

export function Avatar({ src, name, size = 36, style }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className="avatar avatar-fallback"
        style={{ width: size, height: size, fontSize: size <= 32 ? 11 : 13, ...style }}
        aria-label={name}
      >
        {initialsFromName(name)}
      </div>
    );
  }

  return (
    <img
      className="avatar"
      src={src}
      alt={name}
      style={{ width: size, height: size, ...style }}
      onError={() => setFailed(true)}
    />
  );
}
