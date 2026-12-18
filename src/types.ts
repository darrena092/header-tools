// The shape of what the popup saves. Fields added after version 1 are optional
// so that rules saved by version 1 remain valid as they are.

export interface Header {
  name: string;
  value: string;
  /** Defaults to 'set'. */
  operation?: 'set' | 'remove';
  /** Defaults to 'request'. */
  target?: 'request' | 'response';
}

export type MatchType = 'regex' | 'domain';

export interface RuleData {
  id: number;
  title: string;
  /** Regular expressions, or plain domains when matchType is 'domain'. */
  domains: string[];
  headers: Header[];
  /** Defaults to true. */
  enabled?: boolean;
  /** Defaults to 'regex', which is all version 1 had. */
  matchType?: MatchType;
  /** Empty or missing means every request type. */
  resourceTypes?: string[];
  /** Empty or missing means every method. */
  methods?: string[];
}
