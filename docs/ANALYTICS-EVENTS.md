# Analytics events

Google Analytics runs only after a visitor accepts it. Everything below is sent from `src/lib/analytics.ts`, which checks
every name and value against a fixed list. Free text, filenames, sizes and results cannot be sent.

| Event | Sent when | Never sent for |
| --- | --- | --- |
| `tool_page_viewed` | A tool or converter page is shown | Use of the tool. A view is only a view |
| `tool_file_added` | The visitor's own files are accepted | Rejected files, samples, Shotexa's own results |
| `tool_processing_started` | The visitor asks for a result | Automatic previews, analysis and checks |
| `tool_processing_completed` | That work produced a result | A batch in which every file failed |
| `tool_processing_failed` | That work ended in an error | |
| `tool_processing_cancelled` | The visitor stopped it, or cleared the workspace | |
| `tool_result_downloaded` | A result is saved. One per action, however many files | Saving the untouched original |
| `tool_result_copied` | A result reached the clipboard | A copy the browser refused |
| `tool_transition` | The visitor goes straight from one tool to a different one | Going through a page that is not a tool |
| `page_view`, `workflow_completed`, `batch_started` | Unchanged | |

Extra values, all from fixed lists: `tool_id`, `operation` (type of work), `duration` (`under_2s`, `2_to_10s`, `over_10s`),
`reason` for a failure (`too_large`, `unsupported_file`, `engine_load`, `verification`, `other`), and `from_tool`.

## Rules

1. **Never give an existing name a new meaning.** Google keeps history under the name. Add a new name and retire the old one.
   Retired: `tool_opened` (meant "viewed"), `upload_completed`, `export_completed` (counted every file), `processing_*`,
   `related_tool_opened`.
2. **One action, one start, at most one ending.** An ending is sent only if its start was. A start without an ending means the
   visitor left midway.
3. **A new tool must be mapped** in `src/lib/track-jobs.ts`. It does not compile otherwise, and
   `src/tests/e2e/analytics-tool-events.spec.ts` fails until the tool has a journey.
4. Update the privacy page in the same change as any new event or value.

## Reading the numbers

Group by page path, because it works without extra setup in Google. Count people for use and events for outcomes.

| Question | Calculation |
| --- | --- |
| Interest | People with `tool_page_viewed`. For a continuous history, add people with `tool_opened` before Phase 2. The six converter pages had no `tool_opened` |
| Actual use | People with `started` ÷ people with `tool_page_viewed` |
| Completion rate | `completed` ÷ `started` |
| Left midway | `started` − `completed` − `failed` − `cancelled` |
| Kept the result | People with `downloaded` or `copied` ÷ people with `started` |

`tool_result_downloaded` means the save began. Browsers do not say whether the visitor kept the file. The QR generator redraws
with every keystroke, so it reports its first working code of a visit as one start and one completion.
