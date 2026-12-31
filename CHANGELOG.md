# 0.9.3 · local candidate

- Reset request feedback when disabling a control or changing its contextKey. Ignore responses from an earlier context. Added optional labels for request and connection states.
- Added onpreview and oncommit to Fader and Knob alongside their existing live onchange handler.
- Included the workspace, file preview, media, signal and monitoring components in the source distribution. Added the Industrial and Professional styles and full appearance import/export. Existing theme and archive formats are preserved.
- Updated Safari navigation and theme checks, added session and input regression tests and verified package contents against the public API index.
- The demo version comes from package metadata. No settings namespace change is required.

When upgrading, use a new contextKey for a new session if the button stays enabled. Keep historical confirmations in a separate log. Existing live handlers can remain unchanged.
