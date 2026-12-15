# Scene data and external requests

HoloPull is a static gallery and a collection of browser components, not an account service or an upload endpoint. A consuming site owns the data, logging, consent and retention behavior it adds around a component.

| Surface | What to expect |
| --- | --- |
| Local media preview | The Dropzone scene handles locally selected media in the browser. Do not treat selecting or seeing a preview as an upload or storage guarantee. Test with synthetic or approved sample media. |
| Scene code and appearance | The WebGL scene import maps point to pinned Three.js on jsDelivr. Some scenes load optional Google Fonts. A browser makes those requests separately from the static origin. |
| Gallery and hosted files | GitHub Pages serves the standalone gallery; the host can process routine HTTP information independently from the component. |
| App-specific state | A host that listens to HoloPull events or persists a form value decides what is collected. Use the minimal state needed for the interaction. |

No claim here applies to a host's external services or analytics. If a browser policy must block external requests, test your intended deployment without those requests; do not weaken the policy just to make an optional scene run. For a defect use the [public support route](../SUPPORT.md) with safe fixtures, or [security reporting](../SECURITY.md) for sensitive concerns.
