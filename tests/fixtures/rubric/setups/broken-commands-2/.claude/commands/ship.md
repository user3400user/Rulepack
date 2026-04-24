# /ship

Package the current branch for release.

Example invocation:

    /ship v1.2.3
    /ship --dry-run

When invoked, the assistant bumps the version in package.json, builds the
artifact, and pushes a tag to the remote. If the branch is not main, it
aborts with a message asking the user to merge first.
