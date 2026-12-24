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
  ['View', new Set(['react-native', 'react-native-reanimated'])],
  ['SafeAreaView', new Set(['react-native', 'react-native-safe-area-context'])],
  ['ScrollView', new Set(['react-native', 'react-native-reanimated', 'react-native-gesture-handler'])],
  ['KeyboardAvoidingView', new Set(['react-native', 'react-native-keyboard-controller'])],
  ['LinearGradient', new Set(['expo-linear-gradient', 'react-native-linear-gradient'])],
  ['BlurView', new Set(['expo-blur', '@react-native-community/blur'])],
  ['Fragment', new Set(['react'])],
])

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
      (from.imported === 'default' && (from.source === 'react-native-reanimated' || from.source === 'react'))
    return isNamespace && Boolean(LAYOUT_PACKAGES.get(members[0])?.has(from.source))
  }
  if (members.length === 2 && from.imported === '*' && from.source === 'react-native' && members[0] === 'Animated') {
    return Boolean(LAYOUT_PACKAGES.get(members[1])?.has(from.source))
  }
  return false
}

/** Resolves a JSX element name through createAnimatedComponent and imports to its pressable identity. */
function resolveElement(name, custom, imports, animated) {
  const raw = unwrapAnimated(name, animated)
  const dot = raw.indexOf('.')
  if (dot === -1) {
    const from = imports.get(raw)
    const exported = from && from.imported !== 'default' && from.imported !== '*' ? from.imported : raw
    const isCustom = custom.has(exported)
    const isBuiltIn = PRESSABLE_SET.has(exported)
    const isFromRN = Boolean(from) && PRESSABLE_PACKAGES.has(from.source)
    const isAppOwn = Boolean(from) && !PRESSABLE_PACKAGES.has(from.source)
    return { isPressable: isCustom || isBuiltIn, isCustom, isBuiltIn, isFromRN, isAppOwn, nativeName: exported }
  }
  const root = raw.slice(0, dot)
  const rest = raw.slice(dot + 1)
  const leaf = baseName(raw)
  const from = imports.get(root)
  const canonical = from && from.imported !== 'default' && from.imported !== '*' ? `${from.imported}.${rest}` : raw
  const isCustom = custom.has(canonical) || custom.has(leaf)
  const isBuiltIn = PRESSABLE_SET.has(leaf)
  const isFromRN = Boolean(from) && PRESSABLE_PACKAGES.has(from.source)
  const isAppOwn = Boolean(from) && !PRESSABLE_PACKAGES.has(from.source)
  return { isPressable: isCustom || isBuiltIn, isCustom, isBuiltIn, isFromRN, isAppOwn, nativeName: leaf }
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
      const resolve = (name) => resolveElement(name, custom, imports, animated)
      const isLayout = (name) => isLayoutElement(name, imports, animated, locals)
      const unwrap = (name) => unwrapAnimated(name, animated)
      check(elements, resolve, { imports, isLayout, unwrap })
    },
  }
}

module.exports = {
  COMPONENTS_SCHEMA,
  baseName,
  elementName,
  isHidden,
  isInsideHidden,
  pressableVisitor,
  readProps,
}
