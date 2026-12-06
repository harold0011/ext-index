// Port of src/en/gourmetscans @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { Madara } from "@sdk/themes/madara";

class GourmetScans extends Madara {
  readonly name = "Gourmet Scans";
  readonly lang = "en";
  readonly baseUrl = "https://gourmetsupremacy.com";

  protected override get mangaSubString() {
    return "project";
  }

  protected override get genreDirectory() {
    return "genre";
  }

  protected override get ajaxTemplate() {
    return "wp-manga/content/content-archive";
  }
}

export default defineExtension([new GourmetScans()]);
