'use strict'
/**
 * ESLint 9 rule: every Pressable or Touchable* says what it is to screen readers.
 *
 * Without accessibilityRole (or role) VoiceOver and TalkBack read the text inside but never say
 * "button", so people don't know they can tap it. A backdrop that only closes a sheet is not a control:
 * mark it accessible={false}. A spread ({...props}) may carry the role, so it is left alone.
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

/** accessible={false}: the element is deliberately not a control. */
function markedNotAccessible(attribute) {
  const value = attribute.value
  return (
    value?.type === 'JSXExpressionContainer' &&
    value.expression.type === 'Literal' &&
    value.expression.value === false
  )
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
    return {
      JSXOpeningElement(node) {
        const name = elementName(node.name)
        if (!name || (!watched.has(name) && !watched.has(baseName(name)))) return
        for (const attribute of node.attributes) {
          if (attribute.type === 'JSXSpreadAttribute') return
          const prop = attribute.name.name
          if (ROLE_PROPS.has(prop) && hasRoleValue(attribute)) return
          if (prop === 'accessible' && markedNotAccessible(attribute)) return
        }
        context.report({ node, messageId: 'missingRole', data: { name } })
      },
    }
  },
}
