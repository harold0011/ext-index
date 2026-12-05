// Port of src/en/s2manga @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension, type Element } from "@sdk";
import { Madara } from "@sdk/themes/madara";

class S2Manga extends Madara {
  readonly name = "S2Manga";
  readonly lang = "en";
  readonly baseUrl = "https://s2read.com";

  protected override imageFromElement(element: Element): string | null {
    return super.imageFromElement(element)?.trim() ?? null;
  }
}

export default defineExtension([new S2Manga()]);
