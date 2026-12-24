'use strict'
/**
 * What the newer rules share: which elements are pressables, and what their attributes say.
 * pressable-role.cjs keeps its own copy of the parts it needs, because it is also used on its own as one file.
 */

const PRESSABLES = [
  'Pressable',
  'TouchableOpacity',
  'TouchableHighlight',
  'TouchableWithoutFeedback',
  'TouchableNativeFeedback',
]

const PRESSABLE_SET = new Set(PRESSABLES)

/** Where the plain pressables come from. One imported from anywhere else is an app's own, with the same name. */
const PRESSABLE_PACKAGES = new Set(['react-native', 'react-native-gesture-handler'])

const COMPONENTS_SCHEMA = [
  {
    type: 'object',
    properties: { components: { type: 'array', items: { type: 'string' }, uniqueItems: true } },
    additionalProperties: false,
  },
]

/** Elements that only lay out what is inside them, so a screen reader sees straight through to the children. */
const LAYOUT_PACKAGES = new Map([
  ['View', new Set(['react-native', 'react-native-reanimated', 'tamagui', '@tamagui/core'])],
  ['SafeAreaView', new Set(['react-native', 'react-native-safe-area-context'])],
  ['ScrollView', new Set(['react-native', 'react-native-reanimated', 'react-native-gesture-handler', 'tamagui'])],
  ['KeyboardAvoidingView', new Set(['react-native', 'react-native-keyboard-controller'])],
  [
    'LinearGradient',
    new Set(['expo-linear-gradient', 'react-native-linear-gradient', 'tamagui/linear-gradient', '@tamagui/linear-gradient']),
  ],
  ['BlurView', new Set(['expo-blur', '@react-native-community/blur'])],
  ['Fragment', new Set(['react'])],
])
/** Packages whose default export holds their components: Animated.View, React.Fragment. */
const DEFAULT_HOLDS_ALL = new Set(['react', 'react-native', 'react-native-reanimated'])

/** The exported name of an ImportSpecifier, whether an identifier or an ES2022 string literal. */
const importName = (node) => (node.type === 'Literal' ? node.value : node.name)

/** "Pressable" or "RN.Pressable"; null for names these rules never match (namespaces like svg:path). */
function elementName(node) {
  if (node.type === 'JSXIdentifier') return node.name
  if (node.type !== 'JSXMemberExpression') return null
  const object = elementName(node.object)
  return object ? `${object}.${node.property.name}` : null
}

/** "Pressable" or "UI.KeyCap" from a JS expression; null for computed or other expressions. */
function memberName(node) {
  if (!node) return null
  if (node.type === 'Identifier') return node.name
  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const object = memberName(node.object)
    return object ? `${object}.${node.property.name}` : null
  }
  return null
}

/** The last part of the name, so <RN.Pressable> counts as a Pressable. */
const baseName = (name) => name.slice(name.lastIndexOf('.') + 1)

/** What an attribute says: true for the bare form, the literal inside, undefined when it is worked out at run time. */
function staticValue(attribute) {
  const value = attribute.value
  if (value === null) return true
  if (value.type === 'Literal') return value.value
  return value.type === 'JSXExpressionContainer' && value.expression.type === 'Literal' ? value.expression.value : undefined
}

/** The attributes of an element by name, and whether a spread may add or replace some. */
function readProps(element) {
  const { attributes } = element.openingElement
  const plain = attributes.filter((attribute) => attribute.type === 'JSXAttribute')
  return {
    hasSpread: plain.length < attributes.length,
    nodes: new Map(plain.map((attribute) => [attribute.name.name, attribute])),
    values: new Map(plain.map((attribute) => [attribute.name.name, staticValue(attribute)])),
  }
}

/** Hidden with everything inside it. One of the two older props alone covers only iOS or only Android. */
function isHidden({ values }) {
  return (
    values.get('aria-hidden') === true ||
    (values.get('accessibilityElementsHidden') === true &&
      values.get('importantForAccessibility') === 'no-hide-descendants')
  )
}

/** True when the element hands its props to its child and draws nothing itself, or may do so. */
const isAsChild = ({ nodes, values }) => nodes.has('asChild') && values.get('asChild') !== false

/** What an element that stands in a condition is a child of: <Link asChild>{ready && <Pressable />}</Link>. */
const CONDITIONS = new Set(['JSXExpressionContainer', 'LogicalExpression', 'ConditionalExpression'])

/** The parent with asChild that hands its props to this element, or null. */
function asChildParent(element) {
  let { parent } = element
  while (CONDITIONS.has(parent.type)) parent = parent.parent
  return parent.type === 'JSXElement' && isAsChild(readProps(parent)) ? parent : null
}

function isInsideHidden(element, hides = isHidden) {
  for (let node = element.parent; node; node = node.parent) {
    if (node.type === 'JSXElement' && hides(readProps(node))) return true
  }
  return false
}

/** The component in Animated.createAnimatedComponent(Pressable), or null for any other expression. */
function animatedSource(init) {
  if (init?.type !== 'CallExpression') return null
  const called = init.callee.type === 'MemberExpression' ? init.callee.property : init.callee
  if (called.type !== 'Identifier' || called.name !== 'createAnimatedComponent') return null
  return memberName(init.arguments[0])
}

/** Unwraps local createAnimatedComponent wrappers back to the underlying component name. */
function unwrapAnimated(name, animated) {
  let current = name
  const seen = new Set()
  while (!current.includes('.') && animated.has(current) && !seen.has(current)) {
    seen.add(current)
    current = animated.get(current)
  }
  return current
}

/** True when the element is a known layout box (from React Native or a known layout package, not an app's own View). */
function isLayoutElement(name, imports, animated, locals) {
  const raw = unwrapAnimated(name, animated)
  const [root, ...members] = raw.split('.')
  const from = imports.get(root)
  if (!from) return !locals.has(root) && LAYOUT_PACKAGES.has(baseName(raw))
  if (members.length === 0) {
    if (from.imported === 'default') return from.source === 'react-native-linear-gradient'
    return Boolean(LAYOUT_PACKAGES.get(from.imported)?.has(from.source))
  }
  if (members.length === 1) {
    const isNamespace =
      from.imported === '*' ||
      (from.imported === 'Animated' && from.source === 'react-native') ||
      (from.imported === 'default' && DEFAULT_HOLDS_ALL.has(from.source))
    return isNamespace && Boolean(LAYOUT_PACKAGES.get(members[0])?.has(from.source))
  }
  if (members.length === 2 && from.imported === '*' && from.source === 'react-native' && members[0] === 'Animated') {
    return Boolean(LAYOUT_PACKAGES.get(members[1])?.has(from.source))
  }
  return false
}

/**
 * What a JSX name stands for, seen through createAnimatedComponent and imports. `components` may list a component by
 * the name in the JSX or by the name it is exported under. <Table.Row> is not a listed Row, because it is a part of
 * Table; <UI.Row> is, when UI is everything a file exports (import * as UI). `isOwn` is false only for React Native's
 * own pressables: any other component may do more than its name says.
 */
function resolveElement(name, { custom, imports, animated, locals }) {
  const raw = unwrapAnimated(name, animated)
  const [root, ...members] = raw.split('.')
  const from = imports.get(root)
  const exportedRoot = from && from.imported !== 'default' && from.imported !== '*' ? from.imported : root
  const nativeName = members.at(-1) ?? exportedRoot
  const exported = from?.imported === '*' && members.length === 1 ? nativeName : [exportedRoot, ...members].join('.')
  const isCustom = [name, raw, exported].some((known) => custom.has(known))
  const isPlainName = PRESSABLE_SET.has(nativeName)
  const isAppOwn = from ? !PRESSABLE_PACKAGES.has(from.source) : members.length === 0 && locals.has(root)
  return { isPressable: isCustom || isPlainName, isCustom, isOwn: isAppOwn || !isPlainName, nativeName }
}

/**
 * Collects the elements and names of one file. A component is often used above the line that makes it, so
 * `check(elements, resolve, helpers)` runs once the whole file has been read. `imports` says, for each imported
 * name, which package it is from and what it is called there ('default' or '*' for a whole package).
 */
function pressableVisitor(components, check) {
  const custom = new Set(components)
  const animated = new Map()
  const locals = new Set()
  const elements = []
  const imports = new Map()
  return {
    ImportDeclaration({ source, specifiers }) {
      for (const { type, local, imported } of specifiers) {
        const from =
          type === 'ImportDefaultSpecifier'
            ? 'default'
            : type === 'ImportNamespaceSpecifier'
              ? '*'
              : importName(imported)
        imports.set(local.name, { source: source.value, imported: from })
      }
    },
    FunctionDeclaration(node) {
      if (node.id) locals.add(node.id.name)
    },
    ClassDeclaration(node) {
      if (node.id) locals.add(node.id.name)
    },
    VariableDeclarator(node) {
      if (node.id.type !== 'Identifier') return
      const source = animatedSource(node.init)
      if (source) animated.set(node.id.name, source)
      else locals.add(node.id.name)
    },
    JSXElement(node) {
      const name = elementName(node.openingElement.name)
      if (name) elements.push({ node, name })
    },
    'Program:exit'() {
      const resolve = (name) => resolveElement(name, { custom, imports, animated, locals })
      const isLayout = (name) => isLayoutElement(name, imports, animated, locals)
      const unwrap = (name) => unwrapAnimated(name, animated)
      check(elements, resolve, { imports, isLayout, unwrap })
    },
  }
}

module.exports = {
  COMPONENTS_SCHEMA,
  asChildParent,
  elementName,
  isAsChild,
  isHidden,
  isInsideHidden,
  pressableVisitor,
  readProps,
}
