import { useCallback } from 'react';
import { useEffect, useState } from 'react';
import { getAttachmentPreviewUrl, getAttachmentThumbnailUrl } from '../api/attachments';

function revokeObjectUrl(url: string | null): void {
  if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
}

interface AsyncImageProps {
  getSrc: () => Promise<string>;
  alt: string;
  className?: string;
  onClick?: () => void;
  placeholderClassName?: string;
}

export function AsyncImage({
  getSrc,
  alt,
  className,
  onClick,
  placeholderClassName,
}: AsyncImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    // Clear any previous URL: it may be a blob URL revoked below, and
    // rendering it again would show a broken image while the new one loads.
    setSrc(null);
    getSrc()
      .then((url) => {
        if (!active) {
          revokeObjectUrl(url);
          return;
        }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
      revokeObjectUrl(objectUrl);
    };
  }, [getSrc]);

  if (src === null) {
    return <div className={placeholderClassName || className} />;
  }

  if (src === '') {
    return null;
  }

  return <img src={src} alt={alt} className={className} onClick={onClick} />;
}

interface AttachmentImageProps {
  binderId: string;
  transactionId: string;
  attachmentId: string;
  kind?: 'thumbnail' | 'preview';
  alt: string;
  className?: string;
  onClick?: () => void;
  placeholderClassName?: string;
}

export function AttachmentImage({
  binderId,
  transactionId,
  attachmentId,
  kind = 'thumbnail',
  alt,
  className,
  onClick,
  placeholderClassName,
}: AttachmentImageProps) {
  const getSrc = useCallback(() => {
    if (kind === 'preview') {
      return getAttachmentPreviewUrl(binderId, transactionId, attachmentId);
    }
    return getAttachmentThumbnailUrl(binderId, transactionId, attachmentId);
  }, [binderId, transactionId, attachmentId, kind]);

  return (
    <AsyncImage
      getSrc={getSrc}
      alt={alt}
      className={className}
      onClick={onClick}
      placeholderClassName={placeholderClassName}
    />
  );
}
