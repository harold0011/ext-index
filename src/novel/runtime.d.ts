declare function require(name: string): any;
declare class URL {
  constructor(input: string, base?: string);
  readonly pathname: string;
  readonly search: string;
  toString(): string;
}
