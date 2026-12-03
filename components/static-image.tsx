import { createElement, type ImgHTMLAttributes } from 'react';

export default function StaticImage({
  unoptimized: _unoptimized,
  alt,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt'> & {
  alt: string;
  unoptimized?: boolean;
}) {
  return createElement('img', { ...props, alt });
}
