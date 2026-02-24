

## Fix: Horizontal overflow in Business AI Assistant on mobile

### Problem
When the mobile keyboard opens on the Business Dashboard's AI chat, the page width expands beyond the viewport. This is the same issue previously fixed in the Customer AI Assistant but never applied to the Business variant.

### Root Cause
Three missing overflow constraints in `src/components/business/BusinessAIAssistant.tsx`:

1. **Input container** -- the `div` wrapping the textarea and send button is missing `w-full overflow-hidden` and the textarea itself is missing `min-w-0`
2. **Inline wrapper** -- the top-level flex container for the inline variant is missing `overflow-hidden`
3. **Suggestion buttons area** -- the outer container for messages/suggestions lacks width constraints

### Changes

**File: `src/components/business/BusinessAIAssistant.tsx`**

1. **renderInput()** (line 265): Add `w-full overflow-hidden` to the flex container, and `min-w-0` to the textarea class list
   - Before: `<div className="flex gap-3 items-end">`
   - After: `<div className="flex gap-3 items-end w-full overflow-hidden">`
   - Before: `className="flex-1 resize-none ..."`
   - After: `className="flex-1 min-w-0 resize-none ..."`

2. **Inline variant container** (line 289): Add `overflow-hidden`
   - Before: `<div className="flex-1 flex flex-col min-h-0">`
   - After: `<div className="flex-1 flex flex-col min-h-0 overflow-hidden">`

3. **Messages scroll area** (line 290-291): Add `min-w-0` to prevent content from forcing width
   - Before: `<div className="flex-1 overflow-y-auto">`
   - After: `<div className="flex-1 overflow-y-auto min-w-0">`

These are the exact same patterns used in the Customer AI Assistant fix.

