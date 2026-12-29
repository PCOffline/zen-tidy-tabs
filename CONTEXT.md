# Zen Tidy Tabs

Groups the open tabs of a Zen Browser workspace by what the user is doing, with a language
model deciding which tab belongs where.

## Language

### Tidying

**Tidy control**:
The "🧹 Tidy" element in the sidebar that starts a run.
_Avoid_: button, tidy button

**Run**:
One tidy from activation to its closing notification. Only one is ever in progress.
_Avoid_: job, request, session

**Eligible tab**:
A tab that a run considers: in the active workspace, and not pinned, hidden, closing, in a
split view, or one of Zen's empty or glance tabs. Being in a group doesn't matter.
_Avoid_: normal tab, loose tab, candidate

**Snapshot**:
What the model is shown of the eligible tabs.
_Avoid_: payload, tab list

**Plan**:
The model's answer once checked: named groups that together hold every eligible tab exactly
once.
_Avoid_: response, grouping, layout

**Realized group**:
A planned group that now exists in the sidebar, whether newly created or kept in place.
_Avoid_: created group, applied group

**Kept group**:
An existing group that the plan reuses, recognised by its name or else by its tabs. It keeps
its position and colour.
_Avoid_: matched group, reused group

**Abandoned group**:
An existing group that the plan doesn't reuse. Its tabs move out and it is dissolved.
_Avoid_: stale group, old group, husk

**Other**:
The trailing group for tabs that fit nowhere else. There is never more than one.
_Avoid_: misc, leftovers, catch-all

**Dissolve**:
Remove a group while its tabs stay open.
_Avoid_: delete, close (both also close the tabs)

### Sidebar

**Clear**:
Zen's own control for closing unpinned tabs. The Tidy control sits beside it.

**Twin**:
A Tidy control built to look like Clear.
_Avoid_: clone, copy

**Group badge**:
A group's label in the sidebar.
_Avoid_: group header, title

**Inline edit**:
Renaming a group in place, in an input that stands in for its badge.
_Avoid_: inline rename mode, contenteditable

**Native panel**:
Zen's own popup for editing a group.
_Avoid_: edit modal, context menu

### Script

**Load**:
One evaluation of the script in a window. A new load replaces the previous one.
_Avoid_: instance, injection
