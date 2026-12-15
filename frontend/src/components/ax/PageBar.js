import React from 'react';
import * as Popover from '@radix-ui/react-popover';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal, SlidersHorizontal } from 'lucide-react';

/**
 * The one header row every page uses: title (+ short meta), then the page's controls on the right.
 * No subtitles — the controls explain themselves.
 */
export function PageBar({ title, meta, children, className = '' }) {
  return (
    <div className={`ax-pagebar ${className}`.trim()}>
      <div className="ax-pagebar-title">
        <h1 className="ax-h1">{title}</h1>
        {meta ? <span className="ax-pagebar-meta">{meta}</span> : null}
      </div>
      {children ? <div className="ax-pagebar-controls">{children}</div> : null}
    </div>
  );
}

/** "⋯" menu for secondary page actions (copy link, save preset, export, Google Sheets). */
export function ActionsMenu({ items = [], label = 'More actions' }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className="ax-btn is-icon" aria-label={label} title={label}>
          <MoreHorizontal size={16} aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="ax-pop" align="end" sideOffset={6} collisionPadding={12}>
          {visible.map((it) => (
            <DropdownMenu.Item key={it.label} className="ax-pop-item" disabled={it.disabled} onSelect={it.onSelect}>
              {it.icon ? <it.icon size={15} strokeWidth={1.75} aria-hidden /> : null}
              <span className="ax-pop-item-text">{it.label}</span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Pickers inside the panel (MultiSelect, date inputs) open their lists in <body>; clicks there must not close it. */
const KEEP_OPEN = '.ms-menu-portal, .ax-keep-open, [data-radix-popper-content-wrapper]';
function keepOpenForPortals(e) {
  const t = e.target;
  if (t && typeof t.closest === 'function' && t.closest(KEEP_OPEN)) e.preventDefault();
}

/**
 * One "Filters" button with an active-count badge; the page puts its grouped filter fields inside.
 * Apply / Clear sit in the panel footer and close it.
 */
export function FiltersMenu({
  count = 0, children, onApply, onClear, disabled = false, applyDisabled = false, open, onOpenChange,
}) {
  const [inner, setInner] = React.useState(false);
  const isOpen = open ?? inner;
  const setOpen = onOpenChange ?? setInner;
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" className="ax-btn" disabled={disabled}>
          <SlidersHorizontal size={15} aria-hidden />
          Filters
          {count > 0 ? <span className="ax-count">{count}</span> : null}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="ax-pop ax-filters-pop"
          align="end"
          sideOffset={6}
          collisionPadding={12}
          onInteractOutside={keepOpenForPortals}
        >
          <div className="ax-filters-body">{children}</div>
          {(onApply || onClear) && (
            <div className="ax-filters-foot">
              {onClear && <button type="button" className="ax-btn is-ghost" onClick={() => { onClear(); setOpen(false); }}>Clear all</button>}
              {onApply && <button type="button" className="ax-btn is-primary" disabled={applyDisabled} onClick={() => { onApply(); setOpen(false); }}>Apply</button>}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Group heading + fields inside FiltersMenu. */
export function FilterGroup({ title, children }) {
  return (
    <div className="ax-filter-group" role="group" aria-label={title}>
      <div className="ax-pop-label">{title}</div>
      {children}
    </div>
  );
}
