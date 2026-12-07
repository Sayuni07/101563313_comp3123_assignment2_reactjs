import { useState } from 'react';
import { pictureUrl } from '../api/client';

const PLACEHOLDER = '/placeholder-avatar.svg';

// Shows the stored picture, or a placeholder when there is none / it fails to load
export default function Avatar({ path, name, size = 44 }) {
  const [failed, setFailed] = useState(false);
  const src = path && !failed ? pictureUrl(path) : PLACEHOLDER;
  return (
    <img
      className="avatar"
      src={src}
      alt={path ? `Profile picture of ${name}` : `No picture for ${name}`}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
