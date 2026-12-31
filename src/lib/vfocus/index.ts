import type {
  DirectionMap,
  DirectionOf,
  DirectionGroup,
  Focusable,
} from "./types";
import type { SoftFocusContract } from "./types";

export type {
  DirectionMap,
  DirectionOf,
  DirectionPair,
  DirectionGroup,
  Focusable,
  SoftFocusContract,
} from "./types";
export { DefaultSoftFocus as SoftFocus };

/** Default graph-based implementation of the soft-focus contract. */
export class DefaultSoftFocus<Directions extends DirectionMap>
  implements SoftFocusContract<Directions>
{
  private readonly items = new Set<Focusable>();
  private readonly links = new Map<
    Focusable,
    Map<DirectionOf<Directions>, Focusable>
  >();
  private readonly groups = new Map<string, DirectionGroup<Directions>>();
  private readonly itemGroups = new Map<Focusable, Set<string>>();
  private readonly directions: ReadonlySet<DirectionOf<Directions>>;
  private currentItem: Focusable | null = null;
  private currentGroup: string | null = null;

  /**
   * Creates a manager for the supplied direction groups.
   * @throws {TypeError} If the groups are empty or contain duplicate direction names.
   */
  constructor(directionGroups: Directions) {
    const directions = new Set<DirectionOf<Directions>>();
    for (const [first, second] of directionGroups) {
      if (first === second || directions.has(first) || directions.has(second)) {
        throw new TypeError("SoftFocus directions must be unique.");
      }
      directions.add(first);
      directions.add(second);
      this.groups.set(this.groupKey(first, second), [first, second] as DirectionGroup<Directions>);
    }
    if (directions.size === 0) {
      throw new TypeError("SoftFocus requires at least one direction group.");
    }

    this.directions = directions;
  }

  /** The object that currently has focus, or `null`. */
  get focused(): Focusable | null {
    return this.currentItem;
  }

  /** The direction group used for the current focus, or `null`. */
  get activeGroup(): DirectionGroup<Directions> | null {
    return this.currentGroup ? this.groups.get(this.currentGroup) ?? null : null;
  }

  /**
   * Registers an object and optionally joins it to a direction group.
   * Calling this again with another group adds a separate membership.
   * @returns `true` when the object or group membership is newly registered.
   * @throws {TypeError} If `group` is not part of this manager's direction map.
   */
  register(item: Focusable, group?: DirectionGroup<Directions>): boolean {
    const canonicalGroup = group === undefined ? undefined : this.assertGroup(group);
    const isNewItem = !this.items.has(item);
    if (isNewItem) {
      this.items.add(item);
      this.links.set(item, new Map());
      this.itemGroups.set(item, new Set());
    }

    if (canonicalGroup === undefined) return isNewItem;

    const itemGroups = this.itemGroups.get(item)!;
    if (itemGroups.has(canonicalGroup)) return false;
    itemGroups.add(canonicalGroup);
    return true;
  }

  /** Returns the direction groups joined by `item`, or an empty list if it is unknown. */
  getGroups(item: Focusable): readonly DirectionGroup<Directions>[] {
    const itemGroups = this.itemGroups.get(item);
    if (!itemGroups) return [];
    return [...itemGroups]
      .map((group) => this.groups.get(group))
      .filter((group): group is DirectionGroup<Directions> => group !== undefined);
  }

  /**
   * Returns the explicit predecessor and successor of `item` in `group`.
   * @throws {TypeError} If `group` is not part of this manager's direction map.
   */
  getNeighbors(
    item: Focusable,
    group: DirectionGroup<Directions>,
  ): { previous: Focusable | null; next: Focusable | null } {
    const canonicalGroup = this.assertGroup(group);
    if (!this.itemGroups.get(item)?.has(canonicalGroup)) {
      return { previous: null, next: null };
    }

    const [backward, forward] = this.groups.get(canonicalGroup)!;
    return {
      previous: this.links.get(item)?.get(backward) ?? null,
      next: this.links.get(item)?.get(forward) ?? null,
    };
  }

  /**
   * Removes `item` from all groups and the manager, bridging each group's neighbors.
   * @returns `true` if `item` was registered.
   */
  removeFromAllGroups(item: Focusable): boolean {
    if (!this.items.has(item)) return false;

    const memberships = this.itemGroups.get(item) ?? new Set<string>();
    for (const groupKey of memberships) {
      const [backward, forward] = this.groups.get(groupKey)!;
      const previous = this.links.get(item)?.get(backward);
      const next = this.links.get(item)?.get(forward);
      if (previous && next) {
        this.links.get(previous)?.set(forward, next);
        this.links.get(next)?.set(backward, previous);
      } else if (previous) {
        this.links.get(previous)?.delete(forward);
      } else if (next) {
        this.links.get(next)?.delete(backward);
      }
    }

    const wasFocused = this.currentItem === item;
    if (wasFocused) {
      this.currentItem = null;
      this.currentGroup = null;
    }
    this.items.delete(item);
    this.links.delete(item);
    this.itemGroups.delete(item);
    for (const directions of this.links.values()) {
      for (const [direction, target] of directions) {
        if (target === item) directions.delete(direction);
      }
    }
    if (wasFocused) item.onBlur();
    return true;
  }

  /** Alias of `removeFromAllGroups`. */
  unregister(item: Focusable): boolean {
    return this.removeFromAllGroups(item);
  }

  /** Alias of `removeFromAllGroups`. */
  remove(item: Focusable): boolean {
    return this.removeFromAllGroups(item);
  }

  /**
   * Registers a one-way move from `from` to `to`.
   * Both endpoints must belong to the group containing `direction`.
   * @returns `false` if either endpoint is unregistered or missing that membership.
   * @throws {TypeError} If `direction` is not declared in the direction map.
   */
  registerDirection(
    from: Focusable,
    to: Focusable,
    direction: DirectionOf<Directions>,
  ): boolean {
    this.assertDirection(direction);
    if (!this.items.has(from) || !this.items.has(to)) return false;
    const group = [...this.groups].find(([, pair]) => pair.includes(direction))?.[0];
    if (!group || !this.itemGroups.get(from)?.has(group) || !this.itemGroups.get(to)?.has(group)) {
      return false;
    }
    this.links.get(from)?.set(direction, to);
    return true;
  }

  /**
   * Removes the outgoing link for `direction`.
   * @throws {TypeError} If `direction` is not declared in the direction map.
   */
  unregisterDirection(from: Focusable, direction: DirectionOf<Directions>): boolean {
    this.assertDirection(direction);
    return this.links.get(from)?.delete(direction) ?? false;
  }

  /**
   * Sets the current focus and optionally selects one of the object's groups.
   * @returns `false` if the object is not registered or does not belong to `group`.
   * @throws {TypeError} If `group` is not declared in the direction map.
   */
  focus(item: Focusable, group?: DirectionGroup<Directions>): boolean {
    if (!this.items.has(item)) return false;
    const requestedGroup = group === undefined ? undefined : this.assertGroup(group);
    if (requestedGroup && !this.itemGroups.get(item)?.has(requestedGroup)) return false;
    if (this.currentItem === item) {
      if (requestedGroup) this.currentGroup = requestedGroup;
      return true;
    }

    const previous = this.currentItem;
    const previousGroup = this.currentGroup;
    this.currentItem = null;
    this.currentGroup = null;
    previous?.onBlur();
    item.onFocus();
    this.currentItem = item;
    this.currentGroup =
      requestedGroup ??
      (previousGroup && this.itemGroups.get(item)?.has(previousGroup)
        ? previousGroup
        : this.itemGroups.get(item)?.values().next().value ?? null);
    return true;
  }

  /**
   * Follows the current object's outgoing link and updates focus and active group.
   * @returns `false` if there is no current focus or no link for `direction`.
   * @throws {TypeError} If `direction` is not declared in the direction map.
   */
  move(direction: DirectionOf<Directions>): boolean {
    this.assertDirection(direction);
    if (!this.currentItem) return false;

    const target = this.links.get(this.currentItem)?.get(direction);
    if (!target) return false;
    const group = [...this.groups].find(([, pair]) => pair.includes(direction))?.[0];
    return this.focus(target, group ? this.groups.get(group) : undefined);
  }

  /** Clears the current focus and invokes `onBlur` when an object was focused. */
  clear(): void {
    const previous = this.currentItem;
    this.currentItem = null;
    this.currentGroup = null;
    previous?.onBlur();
  }

  /** Checks that a direction belongs to this manager's configuration. */
  private assertDirection(direction: DirectionOf<Directions>): void {
    if (!this.directions.has(direction)) {
      throw new TypeError(`Unknown soft-focus direction: ${direction}`);
    }
  }

  /** Resolves a configured direction group to its canonical key. */
  private assertGroup(group: DirectionGroup<Directions>): string {
    const [first, second] = group;
    const key = this.groupKey(first, second);
    if (!this.groups.has(key)) {
      throw new TypeError(`Unknown soft-focus direction group: ${first},${second}`);
    }
    return key;
  }

  /** Creates a stable key for a pair of direction names. */
  private groupKey(first: string, second: string): string {
    return JSON.stringify([first, second]);
  }
}
