// Configurable Libgen-style novel source for authorized sites using the same HTML structure.
import { createBookPlugin } from "../../shared.js";

export default createBookPlugin({
  id: "configurableLibgenCatalog",
  name: "Libgen-style",
  shape: "libgen",
  searchPath: "/index.php?req={query}&page={page}&res=100",
});
