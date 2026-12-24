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

const PRESSABLES = [
  'Pressable',
  'TouchableOpacity',
  'TouchableHighlight',
  'TouchableWithoutFeedback',
  'TouchableNativeFeedback',
]
const ROLE_PROPS = new Set(['accessibilityRole', 'role'])
/** Where the plain pressables come from. */
const PRESSABLE_PACKAGES = new Set(['react-native', 'react-native-gesture-handler'])

/** "Pressable" or "RN.Pressable"; null for names this rule never matches (namespaces like svg:path). */
function elementName(node) {
  if (node.type === 'JSXIdentifier') return node.name
  if (node.type === 'JSXMemberExpression') {
    const object = elementName(node.object)
    return object ? `${object}.${node.property.name}` : null
  }
  return null
}

/** The last part of the name, so <RN.Pressable> counts as a Pressable. */
const baseName = (name) => name.slice(name.lastIndexOf('.') + 1)

/** What a plain attribute says: true for the bare form, the text or literal inside, undefined when it is worked out at run time. */
function staticValue(attribute) {
  const value = attribute.value
  if (value === null) return true
  if (value.type === 'Literal') return value.value
  if (value.type === 'JSXExpressionContainer' && value.expression.type === 'Literal') return value.expression.value
  return undefined
}

/**
 * accessible={false} says the element is deliberately not a control. aria-hidden keeps it from screen readers, and so
 * do the two older props together; one of them alone covers only iOS or only Android.
 */
function isLeftOut(props) {
  return (
    props.get('accessible') === false ||
    props.get('aria-hidden') === true ||
    (props.get('accessibilityElementsHidden') === true &&
      props.get('importantForAccessibility') === 'no-hide-descendants')
  )
}

/** The component in Animated.createAnimatedComponent(Pressable), or null for any other expression. */
function animatedSource(init) {
  if (init?.type !== 'CallExpression') return null
  const { callee } = init
  const called = callee.type === 'MemberExpression' ? callee.property : callee
  if (called.type !== 'Identifier' || called.name !== 'createAnimatedComponent') return null
  const source = init.arguments[0]
  if (source?.type === 'Identifier') return source.name
  return source?.type === 'MemberExpression' && source.property.type === 'Identifier' ? source.property.name : null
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
const carriesRole = ({ attributes }) =>
  attributes.some(
    (attribute) =>
      attribute.type === 'JSXSpreadAttribute' || (ROLE_PROPS.has(attribute.name.name) && hasRoleValue(attribute))
  )

/**
 * A parent with asChild hands its props to the pressable: expo-router's <Link asChild> gives it role="link". The
 * Touchable* components drop role, so for them the parent has to show a role of its own.
 */
function mayGetRoleFromParent({ parent }, name) {
  if (parent.type !== 'JSXElement') return false
  const { openingElement } = parent
  const isAsChild = openingElement.attributes.some((attribute) => attribute.name?.name === 'asChild')
  return isAsChild && (!baseName(name).startsWith('Touchable') || carriesRole(openingElement))
}

/** TouchableWithoutFeedback draws nothing itself: it turns its one child into the control, and that keeps its role. */
function mayGetRoleFromChild({ children }, name) {
  if (baseName(name) !== 'TouchableWithoutFeedback') return false
  return children.some((child) => child.type === 'JSXElement' && carriesRole(child.openingElement))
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
    const watched = new Set([...PRESSABLES, ...(context.options[0]?.components ?? [])])
    const animated = []
    const appParts = new Set()
    const unlabelled = []
    return {
      ImportDeclaration({ source, specifiers }) {
        if (!PRESSABLE_PACKAGES.has(source.value)) for (const { local } of specifiers) appParts.add(local.name)
      },
      ImportSpecifier(node) {
        if (watched.has(node.imported.name)) watched.add(node.local.name)
      },
      VariableDeclarator(node) {
        const source = node.id.type === 'Identifier' ? animatedSource(node.init) : null
        if (source) animated.push({ name: node.id.name, source })
      },
      JSXOpeningElement(node) {
        const name = elementName(node.name)
        if (!name || carriesRole(node)) return
        if (mayGetRoleFromParent(node.parent, name) || mayGetRoleFromChild(node.parent, name)) return
        const props = new Map(node.attributes.map((attribute) => [attribute.name.name, staticValue(attribute)]))
        if (!isLeftOut(props)) unlabelled.push({ node, name })
      },
      // A component is often used above the line that makes it, so names are matched once the file has been read.
      'Program:exit'() {
        const made = animated.filter(({ source }) => watched.has(source)).map(({ name }) => name)
        const checked = new Set([...watched, ...made])
        for (const { node, name } of unlabelled) {
          // <Row.Pressable> from an app's own Row is that app's component, and may set the role itself.
          const isAppPart = name.includes('.') && appParts.has(name.split('.')[0])
          if (checked.has(name) || (checked.has(baseName(name)) && !isAppPart)) {
            context.report({ node, messageId: 'missingRole', data: { name } })
          }
        }
      },
    }
  },
}
