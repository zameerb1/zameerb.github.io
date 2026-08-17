"use client";

import { useState } from "react";
import { MAX_TASKS_PER_SESSION, useTaskStore } from "@/lib/tasks/store";
import { cn } from "@/lib/utils";

/**
 * The session checklist. Rendered inside the dusk timer card and the room
 * HUD popover, so it's styled for dark surfaces.
 */
export function TaskChecklist({ className }: { className?: string }) {
  const { items, add, toggle, remove } = useTaskStore();
  const [draft, setDraft] = useState("");

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    await add(draft);
    setDraft("");
  }

  return (
    <div className={cn("w-full text-left", className)}>
      {items.length > 0 ? (
        <ul className="space-y-1.5">
          {items.map((task) => (
            <li key={task.id} className="group flex items-center gap-2.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                aria-label={`${task.done ? "Uncheck" : "Check off"} ${task.label}`}
                onClick={() => void toggle(task.id)}
                className={cn(
                  "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors",
                  task.done
                    ? "border-moss bg-moss text-night"
                    : "border-night-line hover:border-moss",
                )}
              >
                {task.done ? (
                  <svg
                    viewBox="0 0 10 10"
                    className="size-2.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M1.5 5.5 4 8l4.5-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : null}
              </button>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  task.done ? "text-linen/35 line-through" : "text-linen/85",
                )}
              >
                {task.label}
              </span>
              <button
                type="button"
                onClick={() => void remove(task.id)}
                aria-label={`Remove ${task.label}`}
                className="cursor-pointer text-linen/25 opacity-0 transition-opacity group-hover:opacity-100 hover:text-clay focus-visible:opacity-100"
              >
                <svg
                  viewBox="0 0 10 10"
                  className="size-2.5"
                  aria-hidden="true"
                >
                  <path
                    d="m1.5 1.5 7 7m0-7-7 7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-linen/40">
          Break the session into steps and check them off as you go.
        </p>
      )}

      {items.length < MAX_TASKS_PER_SESSION ? (
        <form onSubmit={handleAdd} className="mt-2.5 flex items-center gap-2">
          <label htmlFor="task-draft" className="sr-only">
            Add a task
          </label>
          <input
            id="task-draft"
            value={draft}
            maxLength={80}
            placeholder="Add a step…"
            onChange={(e) => setDraft(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-full border-2 border-night-line bg-night-soft px-3.5 text-sm text-linen placeholder:text-linen/35 focus:border-honey focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="h-9 cursor-pointer rounded-full bg-honey px-3.5 text-sm font-semibold text-espresso transition-opacity disabled:opacity-40"
          >
            Add
          </button>
        </form>
      ) : null}
    </div>
  );
}
