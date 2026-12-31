/** An object managed by the soft-focus system. */
export interface Focusable {
  /** Runs after this object becomes the active focus. */
  onFocus(): void;
  /** Runs after this object stops being the active focus. */
  onBlur(): void;
}

/** Two independent direction names that identify one focus group. */
export type DirectionPair = readonly [
  first: string,
  second: string,
];

/** A non-empty list of direction groups supported by a soft-focus manager. */
export type DirectionMap = readonly [
  DirectionPair,
  ...DirectionPair[],
];

/** The union of direction names declared in a direction map. */
export type DirectionOf<Map extends DirectionMap> = Map[number][number];

/** The union of direction groups declared in a direction map. */
export type DirectionGroup<Directions extends DirectionMap> = Directions[number];

/** Public contract implemented by soft-focus managers. */
export interface SoftFocusContract<Directions extends DirectionMap> {
  /** The current focus target, or `null` when nothing is focused. */
  readonly focused: Focusable | null;
  /** The direction group used for the current focus, or `null` if unset. */
  readonly activeGroup: DirectionGroup<Directions> | null;

  /**
   * Registers an object and optionally joins it to a direction group.
   * Register the same object again with another group to join multiple groups.
   * @returns `true` if the object or membership was added.
   */
  register(item: Focusable, group?: DirectionGroup<Directions>): boolean;

  /** Returns all direction groups currently joined by the object. */
  getGroups(item: Focusable): readonly DirectionGroup<Directions>[];

  /**
   * Gets the explicit predecessor and successor links for an object in a group.
   * @returns `previous` follows the group's first direction; `next` follows its second.
   */
  getNeighbors(
    item: Focusable,
    group: DirectionGroup<Directions>,
  ): { previous: Focusable | null; next: Focusable | null };

  /**
   * Removes the object from the manager and all its groups, bridging its neighbors.
   * @returns `true` if the object was registered.
   */
  removeFromAllGroups(item: Focusable): boolean;

  /** Alias of `removeFromAllGroups`. */
  remove(item: Focusable): boolean;

  /** Alias of `removeFromAllGroups`. */
  unregister(item: Focusable): boolean;

  /**
   * Registers a one-way move from `from` to `to`.
   * Both objects must belong to the group containing `direction`.
   */
  registerDirection(
    from: Focusable,
    to: Focusable,
    direction: DirectionOf<Directions>,
  ): boolean;

  /** Removes the outgoing link for the given direction. */
  unregisterDirection(from: Focusable, direction: DirectionOf<Directions>): boolean;

  /**
   * Makes a registered object the current focus, optionally selecting one of its groups.
   * @returns `false` if the object is not registered or does not belong to `group`.
   */
  focus(item: Focusable, group?: DirectionGroup<Directions>): boolean;

  /**
   * Follows the current object's registered link and switches focus and active group.
   * @returns `false` if no object is focused or no link exists for `direction`.
   */
  move(direction: DirectionOf<Directions>): boolean;

  /** Clears the current focus and invokes its `onBlur` callback if present. */
  clear(): void;
}
