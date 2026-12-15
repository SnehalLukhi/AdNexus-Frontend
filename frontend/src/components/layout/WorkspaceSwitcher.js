import React from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { PRODUCT_LIST, getProduct } from '../../utils/productWorkspace';

/**
 * Sidebar workspace switcher: one place for product, network (or AdMob account), currency and timezone.
 * Presentation only — product, network and account changes call the handlers Layout already had.
 *
 * `scope` = { label, options: [{ id, label }], value, onChange, disabled } or null; when it has more than
 * one option it is offered as a list, otherwise its label is shown as the workspace subtitle.
 */
export default function WorkspaceSwitcher({
  productId,
  allowedProductIds = [],
  onProductChange,
  scope = null,
  currency,
  timezone,
  collapsed = false,
}) {
  const [open, setOpen] = React.useState(false);
  const product = getProduct(productId);
  const products = PRODUCT_LIST.filter((p) => allowedProductIds.includes(p.id));
  const scopeOptions = scope?.options || [];
  const canPickScope = scopeOptions.length > 1 && typeof scope?.onChange === 'function';
  const canOpen = products.length > 1 || canPickScope;
  const scopeLabel = scope?.label || '';
  const meta = [currency, timezone].filter(Boolean).join(' · ');

  const face = (
    <>
      <span className={`ax-ws-badge ax-ws-badge--${product.id}`} aria-hidden>{product.badge}</span>
      {!collapsed && (
        <span className="ax-ws-text">
          <span className="ax-ws-name">{product.fullLabel}</span>
          <span className="ax-ws-sub" title={scopeLabel || undefined}>
            {[scopeLabel, meta].filter(Boolean).join(' · ')}
          </span>
        </span>
      )}
      {!collapsed && canOpen && <ChevronsUpDown size={14} className="ax-ws-caret" aria-hidden />}
    </>
  );

  if (!canOpen) {
    return (
      <div className="ax-ws" title={`${product.fullLabel}${meta ? ` · ${meta}` : ''}`}>
        {face}
      </div>
    );
  }

  const pickProduct = (id) => {
    setOpen(false);
    if (id !== productId) onProductChange(id);
  };
  const pickScope = (id) => {
    setOpen(false);
    if (id !== scope.value) scope.onChange(id);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="ax-ws is-button"
          aria-label={`Workspace: ${product.fullLabel}${scopeLabel ? `, ${scopeLabel}` : ''}. Change`}
          title={collapsed ? product.fullLabel : undefined}
        >
          {face}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ax-pop ax-ws-pop" side={collapsed ? 'right' : 'bottom'} align="start" sideOffset={6}>
          {products.length > 1 && (
            <div className="ax-pop-group" role="group" aria-label="Product">
              <div className="ax-pop-label">Product</div>
              {products.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={`ax-pop-item${p.id === productId ? ' is-on' : ''}`}
                  onClick={() => pickProduct(p.id)}
                >
                  <span className={`ax-ws-badge ax-ws-badge--${p.id} is-sm`} aria-hidden>{p.badge}</span>
                  <span className="ax-pop-item-text">{p.fullLabel}</span>
                  {p.id === productId && <Check size={14} aria-hidden />}
                </button>
              ))}
            </div>
          )}
          {canPickScope && (
            <div className="ax-pop-group" role="group" aria-label={scope.title || 'Account'}>
              <div className="ax-pop-label">{scope.title || 'Account'}</div>
              <div className="ax-pop-scroll">
                {scopeOptions.map((o) => (
                  <button
                    type="button"
                    key={o.id}
                    className={`ax-pop-item${o.id === scope.value ? ' is-on' : ''}`}
                    disabled={scope.disabled}
                    onClick={() => pickScope(o.id)}
                  >
                    <span className="ax-pop-item-text">{o.label}</span>
                    {o.id === scope.value && <Check size={14} aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {meta && <div className="ax-pop-foot">{meta}</div>}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
