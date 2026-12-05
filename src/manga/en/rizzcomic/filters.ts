// Port of src/en/rizzcomic/.../Filters.kt @ 75042c1e.
import { checkedValues, type Filter, FormBody, Group, type FilterList, ValueCheckBox, ValueSelect } from "@sdk";

export interface FormBodyFilter {
  addFormParameter(form: FormBody): void;
}

abstract class SelectFilter extends ValueSelect implements FormBodyFilter {
  protected abstract get formParameter(): string;

  addFormParameter(form: FormBody): void {
    form.add(this.formParameter, this.selectedValue());
  }
}

const STATUS_OPTIONS: [string, string][] = [
  ["All", "all"],
  ["Ongoing", "ongoing"],
  ["Complete", "completed"],
  ["Hiatus", "hiatus"],
];

export class StatusFilter extends SelectFilter {
  constructor() {
    super("Status", STATUS_OPTIONS);
  }

  protected override get formParameter(): string {
    return "StatusValue";
  }
}

const TYPE_OPTIONS: [string, string][] = [
  ["All", "all"],
  ["Manga", "manga"],
  ["Manhwa", "manhwa"],
  ["Manhua", "manhua"],
  ["Comic", "comic"],
];

export class TypeFilter extends SelectFilter {
  constructor() {
    super("Type", TYPE_OPTIONS);
  }

  protected override get formParameter(): string {
    return "TypeValue";
  }
}

const SORT_OPTIONS: [string, string][] = [
  ["Default", "all"],
  ["A-Z", "title"],
  ["Z-A", "titlereverse"],
  ["Latest Update", "update"],
  ["Latest Added", "latest"],
  ["Popular", "popular"],
];

export class SortFilter extends SelectFilter {
  constructor(defaultOrder?: string) {
    super("Sort By", SORT_OPTIONS, defaultOrder);
  }

  protected override get formParameter(): string {
    return "OrderValue";
  }
}

export const SORT_POPULAR: FilterList = [new StatusFilter(), new TypeFilter(), new SortFilter("popular")];
export const SORT_LATEST: FilterList = [new StatusFilter(), new TypeFilter(), new SortFilter("update")];

export const GENRES: [string, string][] = [
  ["Abilities", "2"],
  ["Action", "3"],
  ["Adaptation", "4"],
  ["Adventure", "5"],
  ["Another Chance", "6"],
  ["Apocalypse", "7"],
  ["Based On A Novel", "8"],
  ["Cheat", "9"],
  ["Comedy", "10"],
  ["Conspiracy", "11"],
  ["Cultivation", "12"],
  ["Demon", "13"],
  ["Demon King", "14"],
  ["Dragon", "15"],
  ["Drama", "16"],
  ["Drop", "17"],
  ["Dungeon", "18"],
  ["Dungeons", "19"],
  ["Fantasy", "20"],
  ["Game", "21"],
  ["Genius", "22"],
  ["Ghosts", "23"],
  ["Harem", "24"],
  ["Hero", "25"],
  ["Hidden Identity", "26"],
  ["HighFantasy", "27"],
  ["Historical", "28"],
  ["Horror", "29"],
];

export class GenreFilter extends Group<ValueCheckBox> implements FormBodyFilter {
  constructor() {
    super("Genre", GENRES.map(([name, value]) => new ValueCheckBox(name, value)));
  }

  addFormParameter(form: FormBody): void {
    for (const value of checkedValues(this)) form.add("genres_checked[]", value);
  }
}

export function isFormBodyFilter(filter: Filter<unknown>): filter is Filter<unknown> & FormBodyFilter {
  return typeof (filter as Partial<FormBodyFilter>).addFormParameter === "function";
}
