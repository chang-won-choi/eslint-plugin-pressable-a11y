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

const COMPONENTS_SCHEMA = [
  {
    type: 'object',
    properties: { components: { type: 'array', items: { type: 'string' }, uniqueItems: true } },
    additionalProperties: false,
  },
]

/** Elements that only lay out what is inside them, so a screen reader sees straight through to the children. */
const LAYOUT = new Set([
  'View',
  'SafeAreaView',
  'ScrollView',
  'KeyboardAvoidingView',
  'LinearGradient',
  'BlurView',
  'Fragment',
])

/** "Pressable" or "RN.Pressable"; null for names these rules never match (namespaces like svg:path). */
function elementName(node) {
  if (node.type === 'JSXIdentifier') return node.name
  if (node.type !== 'JSXMemberExpression') return null
  const object = elementName(node.object)
  return object ? `${object}.${node.property.name}` : null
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
  const source = init.arguments[0]
  if (source?.type === 'Identifier') return source.name
  return source?.type === 'MemberExpression' && source.property.type === 'Identifier' ? source.property.name : null
}

/**
 * Collects the elements and names of one file. A component is often used above the line that makes it, so
 * `check(elements, isPressable)` runs once the whole file has been read.
 */
function pressableVisitor(components, check) {
  const watched = new Set([...PRESSABLES, ...components])
  const animated = []
  const elements = []
  return {
    ImportSpecifier(node) {
      if (watched.has(node.imported.name)) watched.add(node.local.name)
    },
    VariableDeclarator(node) {
      const source = node.id.type === 'Identifier' ? animatedSource(node.init) : null
      if (source) animated.push({ name: node.id.name, source })
    },
    JSXElement(node) {
      const name = elementName(node.openingElement.name)
      if (name) elements.push({ node, name })
    },
    'Program:exit'() {
      const made = animated.filter(({ source }) => watched.has(source)).map(({ name }) => name)
      const pressables = new Set([...watched, ...made])
      check(elements, (name) => pressables.has(name) || pressables.has(baseName(name)))
    },
  }
}

module.exports = {
  COMPONENTS_SCHEMA,
  LAYOUT,
  baseName,
  elementName,
  isHidden,
  isInsideHidden,
  pressableVisitor,
  readProps,
}
