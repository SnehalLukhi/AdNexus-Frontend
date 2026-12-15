import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Settings, Users, UserRound, Table2, LogOut, Sun, Moon,
} from 'lucide-react';

/** Sidebar account menu: profile, admin/team links, Google Sheets, theme and sign out (same actions as before). */
export default function UserMenu({
  username,
  roleLabel,
  collapsed = false,
  darkMode,
  onToggleTheme,
  onProfile,
  links = [],
  onLogout,
}) {
  const initial = (username || 'U').charAt(0).toUpperCase();
  const icons = { admin: Settings, team: Users, profile: UserRound, sheets: Table2 };
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className="ax-user" title={collapsed ? username : undefined} aria-label={`Account menu for ${username || 'user'}`}>
          <span className="ax-avatar" aria-hidden>{initial}</span>
          {!collapsed && (
            <span className="ax-user-text">
              <span className="ax-user-name">{username}</span>
              <span className="ax-user-role">{roleLabel}</span>
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="ax-pop ax-user-pop" side={collapsed ? 'right' : 'top'} align="start" sideOffset={6}>
          <DropdownMenu.Item className="ax-pop-item ax-user-head" disabled={!onProfile} onSelect={() => onProfile && onProfile()}>
            <span className="ax-avatar is-lg" aria-hidden>{initial}</span>
            <span className="ax-user-text">
              <span className="ax-user-name">{username}</span>
              <span className="ax-user-role">{roleLabel}</span>
            </span>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="ax-pop-sep" />
          {links.map((l) => {
            const Icon = icons[l.icon] || Settings;
            return (
              <DropdownMenu.Item key={l.label} className="ax-pop-item" onSelect={l.onSelect}>
                <Icon size={15} strokeWidth={1.75} aria-hidden />
                <span className="ax-pop-item-text">{l.label}</span>
              </DropdownMenu.Item>
            );
          })}
          <DropdownMenu.Item className="ax-pop-item" onSelect={(e) => { e.preventDefault(); onToggleTheme(); }}>
            {darkMode ? <Sun size={15} strokeWidth={1.75} aria-hidden /> : <Moon size={15} strokeWidth={1.75} aria-hidden />}
            <span className="ax-pop-item-text">{darkMode ? 'Light theme' : 'Dark theme'}</span>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="ax-pop-sep" />
          <DropdownMenu.Item className="ax-pop-item" onSelect={onLogout}>
            <LogOut size={15} strokeWidth={1.75} aria-hidden />
            <span className="ax-pop-item-text">Sign out</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
