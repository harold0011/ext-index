// Second independent Z-style slot; its search template can differ in Yorin settings.
import { createBookPlugin } from "../../shared.js";

export default createBookPlugin({
  id: "configurableZLibraryCatalogAlt",
  name: "Configurable Z-Style Catalog 2",
  shape: "zlibrary",
  searchPath: "/s/{query}?page={page}",
});
