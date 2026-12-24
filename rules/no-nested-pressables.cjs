'use strict'
/**
 * No pressable inside another pressable, or inside a view marked accessible.
 *
 * React Native makes every Pressable and Touchable* one accessibility element, and iOS never looks inside one.
 * So VoiceOver users hear the card but can't reach the heart button on it.
 *
 * Left alone: an outer that is accessible={false}, that offers accessibilityActions, that has a spread, or that is an
 * app's own component (it may be a plain view), unless `components` lists it, or that has asChild; an inner that is hidden or
 * accessible={false}; anything in between that may draw its children somewhere else, like Modal; and files that iOS
 * never uses.
 *
 * Options: [{ components: ['Card'] }] adds an app's own pressable wrappers to the list.
 */

const {
  COMPONENTS_SCHEMA,
  elementName,
  isAsChild,
  isHidden,
  isInsideHidden,
  pressableVisitor,
  readProps,
} = require('./lib/pressables.cjs')

/** An outer with one of these may already give screen reader users the inner action. */
const OTHER_WAYS_IN = ['accessibilityActions', 'experimental_accessibilityOrder']

const NOT_IOS_FILE = /\.(android|web)\.[jt]sx?$/
const ANDROID_ONLY = 'TouchableNativeFeedback'

/** The syntax JSX passes through on its way from a parent element to a child. */
const PASS_THROUGH = new Set([
  'JSXFragment',
  'JSXExpressionContainer',
  'ChainExpression',
  'LogicalExpression',
  'ConditionalExpression',
  'ArrowFunctionExpression',
  'BlockStatement',
  'ReturnStatement',
  'IfStatement',
])

const isMapCall = ({ type, callee }) =>
  type === 'CallExpression' && callee.type === 'MemberExpression' && callee.property.name === 'map'

/** This rule is about iOS only, so the prop that hides on iOS is enough. */
const isHiddenOnIos = (props) => isHidden(props) || props.values.get('accessibilityElementsHidden') === true

/** The element this node is drawn inside, or null when it may end up somewhere else. */
function parentElement(node) {
  let parent = node.parent
  while (parent && (PASS_THROUGH.has(parent.type) || isMapCall(parent))) parent = parent.parent
  return parent?.type === 'JSXElement' ? parent : null
}

/** True when iOS surely treats the element, with everything inside it, as one thing. */
function isOneElement(element, info, isOneWhenPlain) {
  const props = readProps(element)
  const { hasSpread, nodes, values } = props
  if (hasSpread || isAsChild(props) || info.nativeName === ANDROID_ONLY) return false
  if (OTHER_WAYS_IN.some((prop) => nodes.has(prop))) return false
  return isOneWhenPlain(info) && !nodes.has('accessible') ? true : values.get('accessible') === true
}

/** The nearest element around this one that iOS does not look inside, or null. */
function outerElement(element, resolve, isLayout, isOneWhenPlain) {
  for (let outer = parentElement(element); outer; outer = parentElement(outer)) {
    const name = elementName(outer.openingElement.name)
    if (!name) return null
    const info = resolve(name)
    if (!(info.isPressable || isLayout(name))) return null
    if (isOneElement(outer, info, isOneWhenPlain)) return name
  }
  return null
}

/** True when the element is surely a control of its own for screen readers. */
function isControl(element) {
  const props = readProps(element)
  if (props.hasSpread || isHiddenOnIos(props)) return false
  return !props.nodes.has('accessible') || props.values.get('accessible') === true
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow a pressable inside another accessible element, where VoiceOver cannot reach it',
      url: 'https://github.com/chang-won-choi/eslint-plugin-pressable-a11y/blob/main/docs/rules/no-nested-pressables.md',
    },
    schema: COMPONENTS_SCHEMA,
    messages: {
      nested:
        'VoiceOver cannot reach this {{name}}: it is inside {{parent}}, which iOS reads as one element. ' +
        'Put them side by side, or add accessibilityActions to {{parent}}. ' +
        'If {{parent}} is not a control, mark it accessible={false}.',
    },
  },
  create(context) {
    if (NOT_IOS_FILE.test(context.filename)) return {}
    const components = context.options[0]?.components ?? []
    return pressableVisitor(components, (elements, resolve, { isLayout }) => {
      const isOneWhenPlain = (info) => info.isPressable && (info.isCustom || !info.isOwn)
      for (const { node, name } of elements) {
        const info = resolve(name)
        if (!info.isPressable || info.nativeName === ANDROID_ONLY || !isControl(node)) continue
        if (isInsideHidden(node, isHiddenOnIos)) continue
        const parent = outerElement(node, resolve, isLayout, isOneWhenPlain)
        if (parent) context.report({ node: node.openingElement, messageId: 'nested', data: { name, parent } })
      }
    })
  },
}
