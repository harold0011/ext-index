// First configurable Z-style novel-source slot for an authorized site.
import { createBookPlugin } from "../../shared.js";

export default createBookPlugin({
  id: "configurableZLibraryCatalog",
  name: "Z-style",
  shape: "zlibrary",
  searchPath: "/s/{query}?page={page}",
});
