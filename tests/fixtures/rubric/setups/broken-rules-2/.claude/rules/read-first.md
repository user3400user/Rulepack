# Read Files Before Editing

Always read a file before you edit it. If you are going to run the Edit tool
on a file, you must first read the file using the Read tool. This ensures
your edits apply to the current version of the file.

The Edit tool will fail if you have not read the file. This is standard
Claude Code behavior. You should also re-read the file after edits to
verify the change was applied correctly.

When using Write to create a new file, you do not need to read it first
because it does not exist yet. However, if the file already exists, you
must read it before overwriting it with Write.
