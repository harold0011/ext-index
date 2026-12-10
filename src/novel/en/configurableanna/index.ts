// Configurable Anna-style novel source for authorized sites using the same public HTML theme.
import { createBookPlugin } from "../../shared.js";

export default createBookPlugin({
  id: "configurableAnnaCatalog",
  name: "Anna",
  shape: "anna",
  waitingSeconds: 15,
});
