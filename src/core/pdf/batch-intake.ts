/** A reason to refuse a selection that is not the fault of one particular file. */
export class BatchError extends Error {}

function rejected(reason: string, existingPages: number) {
  return new Error(`${reason} No new files were added.${existingPages ? " Your existing pages are unchanged." : ""}`);
}

/**
 * Prepares a new selection as one transaction. The first failure refuses the whole selection and
 * names the file, so callers only change the workspace after every file has succeeded.
 * The message is for on-screen display only. It contains a filename and must never be tracked.
 */
export async function prepareBatch<T>(
  files: readonly File[], existingPages: number, signal: AbortSignal,
  prepare: (file: File, index: number) => Promise<T>, precheck?: () => void,
): Promise<T[]> {
  try {
    precheck?.();
  } catch (cause) {
    throw rejected((cause as Error).message, existingPages);
  }
  const prepared: T[] = [];
  for (const [index, file] of files.entries()) {
    signal.throwIfAborted();
    try {
      prepared.push(await prepare(file, index));
    } catch (cause) {
      signal.throwIfAborted();
      const reason = cause instanceof Error ? cause.message : "This file could not be read.";
      if (cause instanceof BatchError) throw rejected(reason, existingPages);
      const position = files.length > 1 ? ` (file ${index + 1} of ${files.length})` : "";
      throw rejected(`Could not add “${file.name}”${position}. ${reason}`, existingPages);
    }
  }
  return prepared;
}
