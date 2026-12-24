'use strict'
/**
 * Every pressable has something for a screen reader to say.
 *
 * A pressable takes its name from accessibilityLabel (or aria-label), or else from the text inside it. One that holds
 * only an icon or an image has neither, so VoiceOver and TalkBack say "button" or nothing.
 *
 * It reports only when everything inside is known to have no words: layout views, images from known packages, icons
 * from known packages, and components named Icon or SomethingIcon. Anything else may hold text, so it is left alone.
 *
 * Options: [{ components: ['KeyCap'] }] adds an app's own pressable wrappers to the list.
 */

const {
  COMPONENTS_SCHEMA,
  elementName,
  isHidden,
  isInsideHidden,
  pressableVisitor,
  readProps,
} = require('./lib/pressables.cjs')

const LABEL_PROPS = ['accessibilityLabel', 'aria-label']
const IMAGE_LABEL_PROPS = [...LABEL_PROPS, 'alt']
/** These name the element, or are read aloud with it, in ways this rule can't check. */
const OTHER_NAME_PROPS = ['accessibilityLabelledBy', 'aria-labelledby', 'accessibilityValue', 'aria-valuetext']
/** An app's own component that is handed words may draw or say them. */
const WORDS_PROP = /label|title|text|name$|children/i
const ICON_WORDS_PROP = /label|title|text|children/i
/** Styling and layout props are not words, even when their name includes "text", "label" or "name". */
const STYLE_PROP =
  /(?:(?:class|style)Names?$|Styles?$|Colors?$|Sizes?$|Font(?:Size|Weight|Family)?$|Align(?:Vertical)?$|Weight$|Lines$|Transform$|Decoration(?:Line|Style|Color)?$|Position$|Placement$|Variant$|Gap$|Padding$|Margin$|Opacity$|Width$|Height$)/i

const IMAGES = new Map([
  ['react-native', new Set(['Image', 'ImageBackground'])],
  ['expo-image', new Set(['Image', 'ImageBackground'])],
])
const ICON_PACKAGES = [
  '@expo/vector-icons',
  'react-native-vector-icons',
  '@react-native-vector-icons',
  'lucide-react-native',
  'phosphor-react-native',
  'react-native-heroicons',
  'react-native-feather',
  '@tabler/icons-react-native',
  '@fortawesome/react-native-fontawesome',
  'expo-symbols',
]
const SVG_PARTS = new Set([
  ...['Svg', 'G', 'Path', 'Circle', 'Ellipse', 'Rect', 'Line', 'Polygon', 'Polyline'],
  ...['Defs', 'ClipPath', 'Mask', 'LinearGradient', 'RadialGradient', 'Stop'],
])
/** CloseIcon is an icon. TextWithIcon, RowWithIcon and LabelIcon probably hold words too. */
const isIconName = (name) => /Icon$/.test(name) && !/(With|And)Icon$|Text|Label|Title/.test(name)

/**
 * What a screen reader finds inside:
 *  - EMPTY: nothing
 *  - PICTURE: an icon or image without words
 *  - SOMETIMES: a picture without words in one state, perhaps words in another
 *  - UNKNOWN: words, or something this rule can't see into
 */
const EMPTY = 'empty'
const PICTURE = 'picture'
const SOMETIMES = 'sometimes'
const UNKNOWN = 'unknown'

const isFrom = (source, name) => source === name || source.startsWith(`${name}/`)

/** What a component imported under this name from this package is: PICTURE, or UNKNOWN. */
function importedKind(source, imported) {
  if (/\.svg$/.test(source)) return PICTURE
  if (IMAGES.get(source)?.has(imported)) return PICTURE
  if (source === 'react-native-svg') return imported === 'default' || SVG_PARTS.has(imported) ? PICTURE : UNKNOWN
  const isComponent = imported === 'default' || /^[A-Z]/.test(imported)
  return isComponent && ICON_PACKAGES.some((name) => isFrom(source, name)) ? PICTURE : UNKNOWN
}

/** Several things next to each other. Two that change may take turns, so together they are unknown. */
function together(kinds) {
  if (kinds.includes(UNKNOWN)) return UNKNOWN
  const changing = kinds.filter((kind) => kind === SOMETIMES).length
  if (changing > 0) return changing === 1 ? SOMETIMES : UNKNOWN
  return kinds.includes(PICTURE) ? PICTURE : EMPTY
}

/** One thing or the other. A picture on either side means there is a state with no words. */
function either(a, b) {
  if (a === b) return a
  if (a === UNKNOWN || b === UNKNOWN) return a === EMPTY || b === EMPTY ? UNKNOWN : SOMETIMES
  return a === SOMETIMES || b === SOMETIMES ? SOMETIMES : PICTURE
}

/** The expression a children function returns, when that is its only way out. */
function returnedValue({ body }) {
  if (body.type !== 'BlockStatement') return body
  const last = body.body.at(-1)
  const straight = body.body.slice(0, -1).every(({ type }) => type === 'VariableDeclaration')
  return straight && last?.type === 'ReturnStatement' ? last.argument : null
}

/** True when a label prop carries a non-empty value (not "", null, false, true, or undefined). */
function hasTextValue(attribute) {
  const value = attribute.value
  if (!value) return false
  if (value.type === 'Literal') return typeof value.value === 'string' && value.value.trim().length > 0
  if (value.type !== 'JSXExpressionContainer') return false
  const expr = value.expression
  if (expr.type === 'JSXEmptyExpression') return false
  if (expr.type === 'Literal') return typeof expr.value === 'string' && expr.value.trim().length > 0
  if (expr.type === 'Identifier' && expr.name === 'undefined') return false
  if (expr.type === 'TemplateLiteral' && expr.expressions.length === 0) {
    return (expr.quasis[0]?.value.cooked ?? '').trim().length > 0
  }
  return true
}

/** True when the attributes give a name, or may give one. */
function mayHaveName({ hasSpread, nodes }, labelProps = LABEL_PROPS) {
  return (
    hasSpread ||
    labelProps.some((prop) => nodes.has(prop) && hasTextValue(nodes.get(prop))) ||
    OTHER_NAME_PROPS.some((prop) => nodes.has(prop))
  )
}

/** A parent with asChild (<Link asChild>) hands its own props to the pressable. */
function mayGetNameFromParent({ parent }) {
  if (parent.type !== 'JSXElement') return false
  const props = readProps(parent)
  return props.values.get('asChild') === true && mayHaveName(props)
}

const hasWordsProp = ({ nodes }, pattern) =>
  [...nodes.keys()].some((prop) => pattern.test(prop) && !STYLE_PROP.test(prop))

const isBlankChild = (child) =>
  (child.type === 'JSXText' && !child.value.trim()) ||
  (child.type === 'JSXExpressionContainer' && child.expression.type === 'JSXEmptyExpression')

const hasChildren = (node) => node.children.some((child) => !isBlankChild(child))

/** Reads what is inside elements, given what this file imports. */
function contentReader(imports, isLayout, unwrap) {
  function isImage(name) {
    const raw = unwrap(name)
    const [root, ...members] = raw.split('.')
    const from = imports.get(root)
    if (from && members.length === 0) return Boolean(IMAGES.get(from.source)?.has(from.imported))
    if (from?.imported === '*' && members.length === 1) return Boolean(IMAGES.get(from.source)?.has(members[0]))
    if (
      members.length === 1 &&
      (members[0] === 'Image' || members[0] === 'ImageBackground') &&
      (!from
        ? root === 'Animated'
        : (from.imported === 'Animated' && from.source === 'react-native') ||
          (from.imported === 'default' && from.source === 'react-native-reanimated'))
    ) {
      return true
    }
    return false
  }

  function componentKind(name, props) {
    if (isImage(name)) return PICTURE
    const raw = unwrap(name)
    const [root, ...members] = raw.split('.')
    const from = imports.get(root)
    if (from && members.length === 0) {
      const kind = importedKind(from.source, from.imported)
      if (kind === PICTURE) return PICTURE
    }
    if (from?.imported === '*' && members.length === 1) return importedKind(from.source, members[0])
    return isIconName(name) && members.length === 0 && !hasWordsProp(props, ICON_WORDS_PROP) ? PICTURE : UNKNOWN
  }

  function elementKind(element) {
    const name = elementName(element.openingElement.name)
    if (!name) return UNKNOWN
    const props = readProps(element)
    const labelProps = isImage(name) ? IMAGE_LABEL_PROPS : LABEL_PROPS
    if (mayHaveName(props, labelProps) || props.nodes.has('children')) return UNKNOWN
    const inside = childrenKind(element)
    if (isLayout(name)) return inside
    return componentKind(name, props) === PICTURE ? together([PICTURE, inside]) : UNKNOWN
  }

  function expressionKind(node) {
    switch (node?.type) {
      case 'JSXElement':
        return elementKind(node)
      case 'JSXFragment':
        return childrenKind(node)
      case 'JSXExpressionContainer':
        return expressionKind(node.expression)
      case 'JSXEmptyExpression':
        return EMPTY
      case 'JSXText':
        return node.value.trim() ? UNKNOWN : EMPTY
      case 'Literal':
        return node.value === null || typeof node.value === 'boolean' ? EMPTY : UNKNOWN
      case 'ConditionalExpression':
        return either(expressionKind(node.consequent), expressionKind(node.alternate))
      case 'LogicalExpression':
        return node.operator === '&&' ? expressionKind(node.right) : UNKNOWN
      default:
        return UNKNOWN
    }
  }

  function childrenKind({ children }) {
    return together(children.map(expressionKind))
  }

  /** The same for a pressable, whose child may also be a function of its pressed state. */
  return function pressableKind(element) {
    const children = element.children.filter((child) => expressionKind(child) !== EMPTY)
    const only = children.length === 1 && children[0].type === 'JSXExpressionContainer' ? children[0].expression : null
    return only?.type === 'ArrowFunctionExpression' ? expressionKind(returnedValue(only)) : childrenKind(element)
  }
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a name on pressables that hold only an icon or image, so screen readers can say what they do',
      url: 'https://github.com/chang-won-choi/eslint-plugin-pressable-a11y/blob/main/docs/rules/pressable-name.md',
    },
    schema: COMPONENTS_SCHEMA,
    messages: {
      iconOnly:
        '{{name}} shows only an icon or image, so a screen reader has no name to say. ' +
        'Add accessibilityLabel (or aria-label) with what it does.',
      empty:
        '{{name}} has nothing inside for a screen reader to say. Add accessibilityLabel (or aria-label) with what it ' +
        'does. If it is a backdrop, not a control, mark it accessible={false}.',
    },
  },
  create(context) {
    const components = context.options[0]?.components ?? []

    /** An app's own wrapper may build its name from its other props, so it needs a closer look. */
    const mayNameItself = (node, props) => !hasChildren(node) || hasWordsProp(props, WORDS_PROP)

    return pressableVisitor(components, (elements, resolve, { imports, isLayout, unwrap }) => {
      const isOwn = (info) => (info.isCustom && !info.isFromRN) || info.isAppOwn
      const pressableKind = contentReader(imports, isLayout, unwrap)
      for (const { node, name } of elements) {
        const info = resolve(name)
        if (!info.isPressable) continue
        const props = readProps(node)
        if (mayHaveName(props) || props.nodes.has('children') || (isOwn(info) && mayNameItself(node, props))) continue
        if (props.values.get('accessible') === false || isHidden(props) || isInsideHidden(node)) continue
        const kind = pressableKind(node)
        if (kind === UNKNOWN || mayGetNameFromParent(node)) continue
        context.report({
          node: node.openingElement,
          messageId: kind === EMPTY ? 'empty' : 'iconOnly',
          data: { name },
        })
      }
    })
  },
}
