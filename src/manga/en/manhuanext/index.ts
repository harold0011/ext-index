// Port of src/en/manhuanext @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension, SwitchPreferenceCompat, type PreferenceScreen } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

const HIDE_PREMIUM = "hide_premium_chapters";
const HIDE_PREMIUM_TITLE = "Hide premium chapters";
const HIDE_PREMIUM_SUM = "Restart the app to apply changes";

class Manhuanext extends Madara {
  readonly name = "Manhuanext";
  readonly lang = "en";
  readonly baseUrl = "https://manhuanext.com";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }

  protected override chapterListSelector(): string {
    return this.preferences.getBoolean(HIDE_PREMIUM, true)
      ? `${super.chapterListSelector()}:not(.premium-block)`
      : super.chapterListSelector();
  }

  override setupPreferenceScreen(screen: PreferenceScreen): void {
    screen.addPreference(
      new SwitchPreferenceCompat({
        key: HIDE_PREMIUM,
        title: HIDE_PREMIUM_TITLE,
        summary: HIDE_PREMIUM_SUM,
        defaultValue: true,
      }),
    );
  }
}

export default defineExtension([new Manhuanext()]);
