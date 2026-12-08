// Configurable Anna-style novel source for authorized sites using the same public HTML theme.
import { createBookPlugin } from "../../shared.js";

export default createBookPlugin({
  id: "configurableAnnaCatalog",
  name: "Configurable Anna-Style Catalog",
  shape: "anna",
  waitingSeconds: 15,
});
