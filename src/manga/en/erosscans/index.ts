// Port of src/en/erosscans @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension, type ClientBuilder } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";

class ScytheScans extends MangaThemesia {
  readonly name = "Scythe Scans";
  readonly lang = "en";
  readonly baseUrl = "https://scythescans.com";
  override readonly id = "1124131000360667434";

  protected override configureClient(builder: ClientBuilder): void {
    builder.rateLimit(3);
  }
}

export default defineExtension([new ScytheScans()]);
