// WHY: Centralizing internal object tag literals avoids repeating fragile
// string constants and keeps cross-realm built-in checks consistent.
// WHY: Pure IIFE preserves the captured toString intrinsic while allowing
// unused tag helpers to drop this property read when tree-shaken.
const objectToString = /* @__PURE__ */ (() => Object.prototype.toString)();

export const OBJECT_TAG_ERROR = '[object Error]';

/**
 * Returns the internal object tag for a value.
 * @param value Value to inspect with `Object.prototype.toString`.
 * @returns Stable built-in tag such as `[object Date]`.
 */
export const getTag = (value: unknown) => objectToString.call(value);
