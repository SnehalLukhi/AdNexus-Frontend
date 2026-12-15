import React from 'react';
import { PageBar } from '../ax/PageBar';

/** Longest subtitle still shown (as short meta next to the title); longer explanatory sentences are dropped. */
const META_MAX = 60;

/**
 * Legacy page header API, rendered as the design system's single header row (PageBar):
 * title + short meta on the left, the page's controls on the right. No explanatory subtitles.
 */
export default function PageHeader({
  title,
  subtitle,
  summary,
  children,
  className = '',
}) {
  const sub = typeof subtitle === 'string' && subtitle.length <= META_MAX ? subtitle : null;
  const meta = summary || sub;
  return (
    <PageBar title={title} meta={meta} className={`page-head ${className}`.trim()}>
      {children}
    </PageBar>
  );
}
