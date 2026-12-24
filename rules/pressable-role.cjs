'use strict'
/**
 * ESLint 9 rule: every Pressable or Touchable* says what it is to screen readers.
 *
 * Without accessibilityRole (or role) VoiceOver and TalkBack read the text inside but never say
 * "button", so people don't know they can tap it. A backdrop that only closes a sheet is not a control:
 * mark it accessible={false} or hide it (aria-hidden). A spread ({...props}) may carry the role, so it is
 * left alone, and so is a pressable that gets its role from a parent with asChild. Renamed imports and
 * Animated.createAnimatedComponent(Pressable) in the same file count too.
 *
 * Options: [{ components: ['KeyCap'] }] adds an app's own pressable wrappers to the list.
 * Static checks can't see whether a chip's selected state or a busy state is set; tests cover those.
 */

const TOUCHABLES = new Set([
  'TouchableOpacity',
  'TouchableHighlight',
  'TouchableWithoutFeedback',
  'TouchableNativeFeedback',
])
const PRESSABLE_SET = new Set(['Pressable', ...TOUCHABLES])
const ROLE_PROPS = new Set(['accessibilityRole', 'role'])
const ACCESSIBILITY_ROLE_ONLY = new Set(['accessibilityRole'])
/** Where the plain pressables come from. */
const PRESSABLE_PACKAGES = new Set(['react-native', 'react-native-gesture-handler'])

/** The exported name of an ImportSpecifier, whether an identifier or an ES2022 string literal. */
const importName = (node) => (node.type === 'Literal' ? node.value : node.name)

/** "Pressable" or "RN.Pressable"; null for names this rule never matches (namespaces like svg:path). */
function elementName(node) {
  if (node.type === 'JSXIdentifier') return node.name
  if (node.type === 'JSXMemberExpression') {
    const object = elementName(node.object)
    return object ? `${object}.${node.property.name}` : null
  }
  return null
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

/** What a plain attribute says: true for the bare form, the text or literal inside, undefined when it is worked out at run time. */
function staticValue(attribute) {
  const value = attribute.value
  if (value === null) return true
  if (value.type === 'Literal') return value.value
  if (value.type === 'JSXExpressionContainer' && value.expression.type === 'Literal') return value.expression.value
  return undefined
}

/** The plain attributes of an element by name. */
const readValues = ({ attributes }) =>
  new Map(
    attributes
      .filter(({ type }) => type === 'JSXAttribute')
      .map((attribute) => [attribute.name.name, staticValue(attribute)])
  )

/**
 * Hidden from screen readers with everything inside it, by aria-hidden or by the two older props together. One of those
 * two alone covers only iOS or only Android.
 */
const isHidden = (values) =>
  values.get('aria-hidden') === true ||
  (values.get('accessibilityElementsHidden') === true &&
    values.get('importantForAccessibility') === 'no-hide-descendants')

/** Deliberately not a control (accessible={false}), or hidden, by itself or by an element around it. */
function isLeftOut(openingElement) {
  if (readValues(openingElement).get('accessible') === false) return true
  for (let node = openingElement.parent; node; node = node.parent) {
    if (node.type === 'JSXElement' && isHidden(readValues(node.openingElement))) return true
  }
  return false
}

/** The component in Animated.createAnimatedComponent(Pressable), or null for any other expression. */
function animatedSource(init) {
  if (init?.type !== 'CallExpression') return null
  const { callee } = init
  const called = callee.type === 'MemberExpression' ? callee.property : callee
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

/**
 * What a JSX name stands for, seen through createAnimatedComponent and imports. `components` may list a component by
 * the name in the JSX or by the name it is exported under. <Table.Row> is not a listed Row, because it is a part of
 * Table; <UI.Row> is, when UI is everything a file exports (import * as UI).
 */
function resolvePressable(name, custom, imports, animated) {
  const raw = unwrapAnimated(name, animated)
  const [root, ...members] = raw.split('.')
  const from = imports.get(root)
  const exportedRoot = from && from.imported !== 'default' && from.imported !== '*' ? from.imported : root
  const nativeName = members.at(-1) ?? exportedRoot
  const exported = from?.imported === '*' && members.length === 1 ? nativeName : [exportedRoot, ...members].join('.')
  const isCustom = [name, raw, exported].some((known) => custom.has(known))
  // <Row.Pressable> from an app's own Row is that app's component, and may set the role itself.
  const isAppPart = members.length > 0 && Boolean(from) && !PRESSABLE_PACKAGES.has(from.source)
  return { isChecked: isCustom || (PRESSABLE_SET.has(nativeName) && !isAppPart), nativeName }
}

/** True when accessibilityRole / role carries a non-empty value (not "", null, false, or undefined). */
function hasRoleValue(attribute) {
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

/** True when a role is among the attributes, or a spread that may carry one. */
const carriesRole = ({ attributes }, props = ROLE_PROPS) =>
  attributes.some(
    (attribute) =>
      attribute.type === 'JSXSpreadAttribute' || (props.has(attribute.name.name) && hasRoleValue(attribute))
  )

/** The syntax between an element and a child that is drawn on a condition: {ready && <Pressable />}. */
const CONDITIONS = new Set(['JSXExpressionContainer', 'LogicalExpression', 'ConditionalExpression'])

/**
 * A parent with asChild hands its props to the pressable: expo-router's <Link asChild> gives it role="link". The
 * Touchable* components drop role, so for them the parent has to show accessibilityRole (or a spread).
 */
function mayGetRoleFromParent(element, nativeName) {
  let { parent } = element
  while (CONDITIONS.has(parent.type)) parent = parent.parent
  if (parent.type !== 'JSXElement') return false
  const { openingElement } = parent
  const asChild = openingElement.attributes.findLast(
    (attribute) => attribute.type === 'JSXAttribute' && attribute.name.name === 'asChild'
  )
  if (!asChild || staticValue(asChild) === false) return false
  return !TOUCHABLES.has(nativeName) || carriesRole(openingElement, ACCESSIBILITY_ROLE_ONLY)
}

/** The elements a child of an element may draw, seen through conditions. */
function drawnElements(node) {
  if (node.type === 'JSXElement') return [node]
  if (node.type === 'JSXExpressionContainer') return drawnElements(node.expression)
  if (node.type === 'LogicalExpression') return drawnElements(node.right)
  if (node.type === 'ConditionalExpression') return [node.consequent, node.alternate].flatMap(drawnElements)
  return []
}

/** TouchableWithoutFeedback draws nothing itself: it turns its one child into the control, and that keeps its role. */
function mayGetRoleFromChild({ children }, nativeName) {
  if (nativeName !== 'TouchableWithoutFeedback') return false
  return children.flatMap(drawnElements).some(({ openingElement }) => carriesRole(openingElement))
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Require accessibilityRole (or role) on pressable elements so screen readers announce them' },
    schema: [
      {
        type: 'object',
        properties: { components: { type: 'array', items: { type: 'string' }, uniqueItems: true } },
        additionalProperties: false,
      },
    ],
    messages: {
      missingRole:
        '{{name}} needs accessibilityRole (or role) so screen readers say what it is. ' +
        'If it is a backdrop, not a control, mark it accessible={false}.',
    },
  },
  create(context) {
    const custom = new Set(context.options[0]?.components ?? [])
    const animated = new Map()
    const imports = new Map()
    const unlabelled = []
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
      VariableDeclarator(node) {
        const source = node.id.type === 'Identifier' ? animatedSource(node.init) : null
        if (source) animated.set(node.id.name, source)
      },
      JSXOpeningElement(node) {
        const name = elementName(node.name)
        if (!name || carriesRole(node)) return
        if (!isLeftOut(node)) unlabelled.push({ node, name })
      },
      // A component is often used above the line that makes it, so names are matched once the file has been read.
      'Program:exit'() {
        for (const { node, name } of unlabelled) {
          const { isChecked, nativeName } = resolvePressable(name, custom, imports, animated)
          if (!isChecked) continue
          if (mayGetRoleFromParent(node.parent, nativeName) || mayGetRoleFromChild(node.parent, nativeName)) continue
          context.report({ node, messageId: 'missingRole', data: { name } })
        }
      },
    }
  },
}
