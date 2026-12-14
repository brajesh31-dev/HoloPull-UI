# Installation and integration

## Static sites

Serve the ZIP contents from one directory over HTTPS or loopback HTTP. Load `holopull.js` as a module. The wrapper registers 14 tags on import. The [component guide](API.md) lists each command and event. For a standalone page, open the component directory directly.

## Local archives

Run `npm run dist` in the checkout. The directory `dist/1.2.0/` contains a ZIP, a package tarball, `SHA256SUMS` and `installer.json`. Verify the hashes before use. In a separate project run `npm install /absolute/path/to/holopull-1.2.0.tgz`. TypeScript discovers the root declarations and the DOM tag map automatically.

To install through the project registry, obtain the SHA-256 of `installer.json` from a trusted build. Run the command below from the repository, replacing HASH with the digest. The destination must be new.

```sh
python tools/install.py dist/1.2.0 HASH holopull-orbit-dial ./tmp/demo
```

An approved HTTPS registry directory can replace the local directory. The installer verifies each file and installs the complete static tree so every shared dependency and relative asset path remains intact. The selected tag determines the entry route. This format is specific to HoloPull.

## Bundlers and server rendering

Copy the whole static tree to a public directory such as `/ui/`. The server can import the metadata without a DOM. Register elements in the browser before calling methods.

```js
if (typeof window !== 'undefined') {
  const ui = await import('holopull');
  ui.setHoloPullBaseUrl('/ui/');
  ui.registerHoloPullElements();
}
```

Use a `base="/ui/"` attribute on markup rendered before hydration. A bundler may relocate the module without its scene files. The shared engine export `holopull/engine` also requires a browser resolver for `three` at 0.187.0.

| Host | Mount strategy |
| --- | --- |
| Vanilla | Create a tag with document.createElement and append it to the page. |
| React | Render the tag with createElement and access it through a ref after mount. |
| Vue | Use h with the tag name, or configure isCustomElement for templates. |
| Svelte | Include the tag in component markup and use bind:this for commands. |
| Angular | Include CUSTOM_ELEMENTS_SCHEMA in the standalone component metadata. |
| Lit | Place the tag in an html template and read it after updateComplete. |

Subscribe to `holopull-event` before issuing a command. Remove global listeners on teardown. Removing the element disconnects its frame. The automated consumer suite exercises Orbit Dial in each host. The full component contracts run separately.

## Troubleshooting

- If the scene reports an invalid address, check the directory URL and avoid query strings, credentials and fragments.
- For a blank frame, check the scene route, JavaScript MIME types, frame policy and CDN access. Use HTTP instead of opening files directly.
- If WebGL is unavailable, offer a CSS control or a native form input. Retry after restoring graphics support.
- If a command returns false, inspect `getSnapshot().reason` and await the current instance's readiness.
