import React, { useState } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ListPlus, Pencil, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';
import { Button } from '../../../components/ui/button.jsx';

export function WatchlistCategoryTabs({
  lists = [],
  activeListId,
  onSelectList,
  getListCount,
  onCreateList,
  onRenameList,
  onDeleteList
}) {
  const [manageOpen, setManageOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const activeList = lists.find((l) => l.id === activeListId) || lists[0];
  const activeCount = activeList ? getListCount(activeList) : 0;

  const handleCreate = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateList(trimmed);
    setNewName('');
  };

  const handleSaveRename = (id) => {
    const trimmed = editingName.trim();
    if (trimmed) onRenameList(id, trimmed);
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div className="inline-flex items-center gap-2">
      {/* Custom Radix Select Dropdown */}
      <SelectPrimitive.Root value={activeListId} onValueChange={onSelectList}>
        <SelectPrimitive.Trigger
          aria-label="Select watchlist category"
          className="inline-flex h-9 items-center justify-between gap-2.5 rounded-full border border-[rgba(24,17,16,0.10)] bg-surface px-3.5 text-[12.5px] font-normal text-ink shadow-[0_1px_2px_rgba(24,17,16,0.03)] transition-colors hover:bg-subtle/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 cursor-pointer"
        >
          <span className="truncate max-w-[160px]">
            {activeList?.name || 'All Stocks'}{' '}
            <span className="ds-num text-ink-muted">({activeCount})</span>
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-secondary" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="z-50 min-w-[220px] overflow-hidden rounded-2xl border border-[rgba(24,17,16,0.09)] bg-surface p-1.5 shadow-[0_14px_34px_rgba(24,17,16,0.12)]"
          >
            <SelectPrimitive.Viewport>
              {lists.map((list) => {
                const count = getListCount(list);
                return (
                  <SelectPrimitive.Item
                    key={list.id}
                    value={list.id}
                    className="relative flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-[12.5px] font-normal text-ink outline-none select-none cursor-pointer data-[highlighted]:bg-subtle/60 data-[state=checked]:text-accent"
                  >
                    <SelectPrimitive.ItemText>
                      <span>{list.name}</span>
                    </SelectPrimitive.ItemText>
                    <span className="flex items-center gap-2">
                      <span className="ds-num text-[11px] text-ink-muted">{count}</span>
                      <SelectPrimitive.ItemIndicator>
                        <Check className="h-3.5 w-3.5 text-accent" />
                      </SelectPrimitive.ItemIndicator>
                    </span>
                  </SelectPrimitive.Item>
                );
              })}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>

      {/* Manage Watchlists Icon Button */}
      <button
        type="button"
        onClick={() => setManageOpen(true)}
        title="Manage Watchlists"
        aria-label="Manage Watchlists"
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(24,17,16,0.10)] bg-surface text-ink-secondary shadow-[0_1px_2px_rgba(24,17,16,0.03)] hover:bg-subtle/50 hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 cursor-pointer"
      >
        <ListPlus className="h-4 w-4" />
      </button>

      {/* Manage Watchlists Modal */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent title="Manage Watchlists" className="max-w-md">
          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category name (e.g. Momentum Picks)"
              maxLength={36}
              className="flex-1 min-w-0 h-10 rounded-full border border-[rgba(24,17,16,0.12)] bg-canvas px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60"
            />
            <Button type="submit" variant="primary" size="sm" disabled={!newName.trim()}>
              Create
            </Button>
          </form>

          <div className="mt-4 divide-y divide-[rgba(24,17,16,0.06)] max-h-[45vh] overflow-y-auto">
            {lists
              .filter((l) => !l.system)
              .map((list) => {
                const isEditing = editingId === list.id;
                const count = getListCount(list);

                return (
                  <div
                    key={list.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-1.5">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          autoFocus
                          maxLength={36}
                          className="flex-1 min-w-0 h-8 rounded-lg border border-[rgba(24,17,16,0.14)] bg-canvas px-2.5 text-[13px] text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(list.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-bull hover:bg-subtle cursor-pointer"
                          aria-label="Save category name"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle cursor-pointer"
                          aria-label="Cancel rename"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <span className="text-[13.5px] font-normal text-ink truncate block">
                            {list.name}
                          </span>
                          <span className="ds-num text-[11px] text-ink-muted">
                            {count} {count === 1 ? 'stock' : 'stocks'}
                            {list.defaultGroup ? ' · Default' : ''}
                          </span>
                        </div>

                        {!list.defaultGroup && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(list.id);
                                setEditingName(list.name);
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
                              aria-label={`Rename ${list.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteList(list.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-[#c44536]/10 hover:text-bear cursor-pointer"
                              aria-label={`Delete ${list.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
