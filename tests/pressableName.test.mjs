import { jsxTester, require } from './helpers.mjs'

const rule = require('../rules/pressable-name.cjs')

const RN = `import { Animated, Image, Pressable, Text, View } from 'react-native';`
const ICONS = `import { Ionicons } from '@expo/vector-icons';`
const LUCIDE = `import { X, Heart as HeartIcon } from 'lucide-react-native';`

const iconOnly = (name = 'Pressable') => [{ messageId: 'iconOnly', data: { name } }]
const empty = (name = 'Pressable') => [{ messageId: 'empty', data: { name } }]

jsxTester().run('pressable-name', rule, {
  valid: [
    { name: "an app's own component whose name says it holds more than an icon", code: '<Pressable><TextWithIcon value={v} /></Pressable>' },
    { name: "an app's own row with an icon", code: '<Pressable><RowWithIcon item={item} /></Pressable>' },
    { name: "an app's own label and icon", code: '<Pressable><LabelAndIcon item={item} /></Pressable>' },
    { name: "an app's own Pressable that is given a title", code: `import { Pressable } from './ui'; <Pressable title="Save" onPress={save} />` },
    { name: "an app's own Pressable with no children, which may name itself", code: `import { Pressable } from './ui'; <Pressable icon="save" onPress={save} />` },
    { name: 'a label', code: `${ICONS} <Pressable accessibilityLabel="Close"><Ionicons name="close" /></Pressable>` },
    { name: 'aria-label', code: `${ICONS} <Pressable aria-label="Close"><Ionicons name="close" /></Pressable>` },
    { name: 'a label from an expression', code: `${ICONS} <Pressable accessibilityLabel={t('close')}><Ionicons name="close" /></Pressable>` },
    { name: 'named by another element', code: `${ICONS} <Pressable accessibilityLabelledBy="title"><Ionicons name="close" /></Pressable>` },
    { name: 'a value that is read aloud', code: `${ICONS} <Pressable accessibilityValue={{ text: size }}><Ionicons name="text" /></Pressable>` },
    { name: 'text inside', code: `${RN} <Pressable><Text>Save</Text></Pressable>` },
    { name: 'text next to an icon', code: `${ICONS} <Pressable><Ionicons name="save" /><Text>Save</Text></Pressable>` },
    { name: 'text deep inside', code: `${ICONS} <Pressable><View><Ionicons name="save" /><View><Text>Save</Text></View></View></Pressable>` },
    { name: 'a spread that may carry the label', code: `${ICONS} <Pressable {...rest}><Ionicons name="close" /></Pressable>` },
    { name: 'children passed in as a prop', code: '<Pressable children={content} onPress={go} />' },
    { name: 'children from a variable', code: '<Pressable onPress={go}>{children}</Pressable>' },
    { name: 'an icon next to children from a variable', code: `${ICONS} <Pressable><Ionicons name="save" />{children}</Pressable>` },
    { name: 'content made by a call', code: '<Pressable onPress={go}>{renderContent()}</Pressable>' },
    { name: 'a list of children', code: `${ICONS} <Pressable>{rows.map((r) => <Ionicons key={r} name={r} />)}</Pressable>` },
    { name: 'a component the rule does not know', code: '<Pressable onPress={go}><Avatar user={user} /></Pressable>' },
    { name: 'a member component the rule does not know', code: '<Pressable onPress={go}><Card.Title /></Pressable>' },
    { name: 'a namespaced child', code: '<Pressable onPress={go}><svg:path /></Pressable>' },
    { name: 'a spinner alone, which says it is in progress', code: `import { ActivityIndicator } from 'react-native'; <Pressable><ActivityIndicator /></Pressable>` },
    { name: 'an image with alt text', code: `${RN} <Pressable><Image source={cat} alt="A cat" /></Pressable>` },
    { name: 'an image with its own label', code: `${RN} <Pressable><Image source={cat} accessibilityLabel={title} /></Pressable>` },
    { name: 'an image with a spread', code: `${RN} <Pressable><Image source={cat} {...a11y} /></Pressable>` },
    { name: 'an Image that is not known to be only a picture', code: `import { Image } from './Image'; <Pressable><Image source={cat} /></Pressable>` },
    { name: 'a labelled icon', code: `${LUCIDE} <Pressable><X aria-label="Close" /></Pressable>` },
    { name: 'a labelled view around the icon', code: `${LUCIDE} <Pressable><View accessibilityLabel="Close"><X /></View></Pressable>` },
    { name: 'a view with a spread around the icon', code: `${LUCIDE} <Pressable><View {...a11y}><X /></View></Pressable>` },
    { name: "an app's own icon that is given words", code: `<Pressable><MenuIcon label="Menu" /></Pressable>` },
    { name: "an app's own icon that is given a title", code: `<Pressable><MenuIcon iconTitle={t('menu')} /></Pressable>` },
    { name: "an app's own icon with children", code: `<Pressable><BadgeIcon>{count}</BadgeIcon></Pressable>` },
    { name: "an app's own icon with children as a prop", code: `<Pressable><BadgeIcon children={count} /></Pressable>` },
    { name: 'an icon set button, which holds text', code: `${ICONS} <Pressable><Ionicons.Button name="x" /></Pressable>` },
    { name: 'a letter used as a component from elsewhere', code: `import { X } from './letters'; <Pressable><X /></Pressable>` },
    { name: 'a type name from an icon package that is not a component', code: `import { icons } from 'lucide-react-native'; <Pressable>{icons}</Pressable>` },
    { name: 'text that shows only sometimes', code: `${LUCIDE} <Pressable><X />{label && <Text>{label}</Text>}</Pressable>` },
    { name: 'text or nothing', code: `${LUCIDE} <Pressable><X />{label ? <Text>{label}</Text> : null}</Pressable>` },
    { name: 'text in both branches', code: `<Pressable>{busy ? <Text>Saving</Text> : <Text>Save</Text>}</Pressable>` },
    { name: 'two switches that may take turns', code: `${LUCIDE} <Pressable>{small ? <X /> : <Text>Close</Text>}{small ? <Text>Close</Text> : <X />}</Pressable>` },
    { name: 'a fallback the rule cannot follow', code: `${LUCIDE} <Pressable>{icon ?? <X />}</Pressable>` },
    { name: 'plain words', code: '<TouchableOpacity>Save</TouchableOpacity>' },
    { name: 'a string in braces', code: `<TouchableOpacity>{'Save'}</TouchableOpacity>` },
    { name: 'a template string', code: '<TouchableOpacity>{`Save ${n}`}</TouchableOpacity>' },
    { name: 'a children function with text', code: `<Pressable>{({ pressed }) => <Text>{pressed ? 'a' : 'b'}</Text>}</Pressable>` },
    { name: 'a children function with more than one way out', code: `${LUCIDE} <Pressable>{() => { if (a) return <Text>Hi</Text>; return <X />; }}</Pressable>` },
    { name: 'a children function that returns nothing the rule can read', code: `<Pressable>{() => { log(); }}</Pressable>` },
    { name: 'a backdrop marked as not a control', code: '<Pressable accessible={false} onPress={close} />' },
    { name: 'hidden from screen readers', code: `${LUCIDE} <Pressable aria-hidden><X /></Pressable>` },
    { name: 'inside something hidden from screen readers', code: `${LUCIDE} <View aria-hidden><View><Pressable><X /></Pressable></View></View>` },
    {
      name: 'inside something hidden with the two older props',
      code: `${LUCIDE} <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Pressable><X /></Pressable></View>`,
    },
    { name: 'a Link that hands its label down', code: `${LUCIDE} <Link asChild accessibilityLabel="Close"><Pressable><X /></Pressable></Link>` },
    { name: 'a Link that may hand its label down', code: `${LUCIDE} <Link asChild {...props}><Pressable><X /></Pressable></Link>` },
    { name: 'a component the rule was not asked to check', code: `${LUCIDE} <IconButton><X /></IconButton>` },
    { name: 'an extra component with no children, which may name itself', code: '<KeyCap value={3} />', options: [{ components: ['KeyCap'] }] },
    { name: 'an extra component that is given words', code: `${LUCIDE} <KeyCap title="Close"><X /></KeyCap>`, options: [{ components: ['KeyCap'] }] },
    { name: 'an animated component that is not a pressable', code: `${LUCIDE} const Fade = Animated.createAnimatedComponent(View); <Fade><X /></Fade>` },
    // (2)(3) animated custom component may name itself when childless
    {
      name: 'an animated custom component with no children may name itself',
      code: `const Fade = Animated.createAnimatedComponent(KeyCap); <Fade value={3} />`,
      options: [{ components: ['KeyCap'] }],
    },
    // (4) alt names ImageBackground
    { name: 'an ImageBackground with alt text', code: `import { ImageBackground, Pressable } from 'react-native'; <Pressable><ImageBackground source={bg} alt="Banner" /></Pressable>` },
    // (6) app-own exemption through createAnimatedComponent
    {
      name: "an animated version of an app's own Pressable with no children",
      code: `import { Pressable } from './ui'; const AnimPressable = Animated.createAnimatedComponent(Pressable); <AnimPressable icon="save" onPress={save} />`,
    },
    // (7) blank text and comments are not children
    {
      name: "an app's own Pressable with only blank text inside",
      code: `import { Pressable } from './ui'; <Pressable icon="save" onPress={save}>\n  </Pressable>`,
    },
    {
      name: "an app's own Pressable with only a comment inside",
      code: `import { Pressable } from './ui'; <Pressable icon="save" onPress={save}>{/* icon */}</Pressable>`,
    },
    {
      name: 'a custom component with only blank text and comments inside',
      code: `<KeyCap value={3}>\n  {/* key */}\n</KeyCap>`,
      options: [{ components: ['KeyCap'] }],
    },
    // (8) app's own View is not an empty layout box
    {
      name: "an app's own View is not assumed to be an empty layout box",
      code: `import { View } from './Themed'; <Pressable onPress={go}><View /></Pressable>`,
    },
    {
      name: 'a locally declared View is not assumed to be an empty layout box',
      code: `function View() { return <Text>Save</Text>; } <Pressable onPress={go}><View /></Pressable>`,
    },
    // (9) alias counts only for its import, and string export names do not crash
    {
      name: 'a member sharing the name of a renamed pressable import',
      code: `import { Pressable as Tap } from 'react-native'; ${LUCIDE} <Foo.Tap><X /></Foo.Tap>`,
    },
    {
      name: 'a non-pressable imported under the name Pressable',
      code: `import { View as Pressable } from 'react-native'; ${LUCIDE} <Pressable><X /></Pressable>`,
    },
    {
      name: 'a string export name import does not crash',
      code: `import { "a-b" as Foo } from './mod'; <Pressable><Foo /></Pressable>`,
    },
    // A component that styles its text has some
    { name: 'an icon component that is given a text style', code: '<Pressable><InitialsIcon user={user} textStyle={s} /></Pressable>' },
    { name: 'a custom component that is given a label style', code: `${LUCIDE} <KeyCap action="close" labelStyle={s}><X /></KeyCap>`, options: [{ components: ['KeyCap'] }] },
    // Only React Native's own Pressable and layout views are known to drop alt
    { name: "alt on an app's own icon", code: '<Pressable><CloseIcon alt="Close" /></Pressable>' },
    { name: "alt on an app's own Pressable", code: `import { Pressable } from './ui'; ${LUCIDE} <Pressable alt="Close"><X /></Pressable>` },
    { name: 'a parent whose asChild is worked out at run time', code: `${LUCIDE} <Link asChild={isNative} accessibilityLabel="Close"><Pressable><X /></Pressable></Link>` },
    { name: 'a conditional child of an asChild parent with a label', code: `${LUCIDE} <Link asChild accessibilityLabel="Close">{ready && <Pressable><X /></Pressable>}</Link>` },
    { name: 'a Pressable made in the same file, which may name itself', code: 'function Pressable({ icon }) { return <Tap label={names[icon]} />; } <Pressable icon="save" />' },
    { name: 'a listed Button from React Native, which says its title', code: `import { Button } from 'react-native'; <Button title="Save" onPress={save} />`, options: [{ components: ['Button'] }] },
    { name: 'a part of another component, with the same name as a listed one', code: `import Table from './Table'; ${LUCIDE} <Table.Row><X /></Table.Row>`, options: [{ components: ['Row'] }] },
  ],
  invalid: [
    { name: "an app's own Pressable that holds only an icon", code: `import { Pressable } from './ui'; ${LUCIDE} <Pressable><X /></Pressable>`, errors: iconOnly() },
    { name: 'nothing inside a gesture handler Pressable', code: `import { Pressable } from 'react-native-gesture-handler'; <Pressable onPress={go} />`, errors: empty() },
    {
      name: 'a drawing with a gradient and a clip path',
      code: `import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
        <Pressable><Svg><G clipPath="url(#a)"><Path d="M0 0" /></G><Defs>
          <ClipPath id="a"><Rect /></ClipPath><LinearGradient id="b"><Stop offset="0" /></LinearGradient>
        </Defs></Svg></Pressable>`,
      errors: iconOnly(),
    },
    { name: 'an icon from an icon set', code: `${ICONS} <Pressable accessibilityRole="button" onPress={close}><Ionicons name="close" size={24} /></Pressable>`, errors: iconOnly() },
    { name: 'a default-imported icon set', code: `import Feather from 'react-native-vector-icons/Feather'; <TouchableOpacity><Feather name="x" /></TouchableOpacity>`, errors: iconOnly('TouchableOpacity') },
    { name: 'an icon component', code: `${LUCIDE} <Pressable><X /></Pressable>`, errors: iconOnly() },
    { name: 'a renamed icon component', code: `import { X as Close } from 'lucide-react-native'; <Pressable><Close /></Pressable>`, errors: iconOnly() },
    { name: 'an icon package imported whole', code: `import * as Lucide from 'lucide-react-native'; <Pressable><Lucide.X /></Pressable>`, errors: iconOnly() },
    { name: "an app's own icon, by its name", code: `import { CloseIcon } from './icons'; <Pressable><CloseIcon size={20} /></Pressable>`, errors: iconOnly() },
    { name: "an app's own Icon component", code: `<Pressable><Icon name={open ? 'up' : 'down'} /></Pressable>`, errors: iconOnly() },
    { name: 'an svg file', code: `import Logo from './logo.svg'; <Pressable><Logo width={20} /></Pressable>`, errors: iconOnly() },
    { name: 'a drawing', code: `import Svg, { Path } from 'react-native-svg'; <Pressable><Svg><Path d="M0 0" /></Svg></Pressable>`, errors: iconOnly() },
    { name: 'an image', code: `${RN} <Pressable><Image source={cat} /></Pressable>`, errors: iconOnly() },
    { name: 'a decorative image, which leaves the button silent', code: `${RN} <Pressable><Image source={cat} alt="" /></Pressable>`, errors: iconOnly() },
    { name: 'an expo image', code: `import { Image } from 'expo-image'; <Pressable><Image source={cat} /></Pressable>`, errors: iconOnly() },
    { name: 'an animated image', code: `${RN} <Pressable><Animated.Image source={cat} /></Pressable>`, errors: iconOnly() },
    { name: 'an icon inside views and fragments', code: `${LUCIDE} <Pressable><View><><X /></></View><Animated.View /></Pressable>`, errors: iconOnly() },
    { name: 'an icon in both branches', code: `${LUCIDE} <Pressable>{on ? <X /> : <HeartIcon />}</Pressable>`, errors: iconOnly() },
    { name: 'an icon that shows only sometimes', code: `${LUCIDE} <Pressable>{on && <X />}</Pressable>`, errors: iconOnly() },
    { name: 'an icon or a spinner', code: `${LUCIDE} <Pressable>{busy ? <ActivityIndicator /> : <X />}</Pressable>`, errors: iconOnly() },
    { name: 'an icon in one state and text in the other', code: `${LUCIDE} <Pressable>{small ? <X /> : <Text>Close</Text>}</Pressable>`, errors: iconOnly() },
    { name: 'a children function', code: `${LUCIDE} <Pressable>{({ pressed }) => <X color={pressed ? 'red' : 'blue'} />}</Pressable>`, errors: iconOnly() },
    { name: 'a children function with a body', code: `${LUCIDE} <Pressable>{({ pressed }) => { const c = pressed ? 1 : 2; return <X color={c} />; }}</Pressable>`, errors: iconOnly() },
    { name: 'an empty label', code: `${LUCIDE} <Pressable accessibilityLabel=""><X /></Pressable>`, errors: iconOnly() },
    { name: 'an undefined label', code: `${LUCIDE} <Pressable accessibilityLabel={undefined}><X /></Pressable>`, errors: iconOnly() },
    { name: 'a hint, which is not a name', code: `${LUCIDE} <Pressable accessibilityHint="Closes the sheet"><X /></Pressable>`, errors: iconOnly() },
    { name: 'a Link with asChild and no label', code: `${LUCIDE} <Link href="/" asChild><Pressable><X /></Pressable></Link>`, errors: iconOnly() },
    { name: 'a parent hidden on iOS only', code: `${LUCIDE} <View accessibilityElementsHidden><Pressable><X /></Pressable></View>`, errors: iconOnly() },
    { name: 'nothing inside', code: '<Pressable accessibilityRole="button" style={styles.dot} onPress={go} />', errors: empty() },
    { name: 'only empty views inside', code: '<Pressable onPress={go}><View style={styles.dot} />{/* dot */}</Pressable>', errors: empty() },
    { name: 'a renamed pressable', code: `import { Pressable as Tap } from 'react-native'; ${LUCIDE} <Tap><X /></Tap>`, errors: iconOnly('Tap') },
    { name: 'a member pressable', code: `${LUCIDE} <RN.Pressable><X /></RN.Pressable>`, errors: iconOnly('RN.Pressable') },
    { name: 'an animated pressable, used above the line that makes it', code: `${LUCIDE} const a = () => <Fade><X /></Fade>; const Fade = Animated.createAnimatedComponent(Pressable);`, errors: iconOnly('Fade') },
    { name: 'an extra component', code: `${LUCIDE} <KeyCap><X /></KeyCap>`, options: [{ components: ['KeyCap'] }], errors: iconOnly('KeyCap') },
    // (1) styling props are not words that name a control
    {
      name: "an app's own Pressable with className is not named by className",
      code: `import { Pressable } from './ui'; ${LUCIDE} <Pressable className="p-2"><X /></Pressable>`,
      errors: iconOnly(),
    },
    // (2)(3) dotted custom component renamed on import and animated
    {
      name: 'a custom component used as a member of an app import',
      code: `import * as UI from './ui'; ${LUCIDE} <UI.KeyCap><X /></UI.KeyCap>`,
      options: [{ components: ['KeyCap'] }],
      errors: iconOnly('UI.KeyCap'),
    },
    {
      name: 'a custom component renamed on import from an app file',
      code: `import { KeyCap as Cap } from './ui'; ${LUCIDE} <Cap><X /></Cap>`,
      options: [{ components: ['KeyCap'] }],
      errors: iconOnly('Cap'),
    },
    {
      name: 'a dotted custom component whose root is renamed on import',
      code: `import { UI as Kit } from './ui'; ${LUCIDE} <Kit.KeyCap><X /></Kit.KeyCap>`,
      options: [{ components: ['UI.KeyCap'] }],
      errors: iconOnly('Kit.KeyCap'),
    },
    {
      name: 'an animated version of a dotted custom component',
      code: `import * as UI from './ui'; ${LUCIDE} const Fade = Animated.createAnimatedComponent(UI.KeyCap); <Fade><X /></Fade>`,
      options: [{ components: ['UI.KeyCap'] }],
      errors: iconOnly('Fade'),
    },
    // (4) alt names only Image/ImageBackground; false/null/empty label is no label
    {
      name: 'alt on a Pressable does not name it',
      code: `${LUCIDE} <Pressable alt="Close"><X /></Pressable>`,
      errors: iconOnly(),
    },
    {
      name: 'alt on a View does not name it',
      code: `${LUCIDE} <Pressable><View alt="Close"><X /></View></Pressable>`,
      errors: iconOnly(),
    },
    {
      name: 'false alt on an Image does not name it',
      code: `${RN} <Pressable><Image source={cat} alt={false} /></Pressable>`,
      errors: iconOnly(),
    },
    {
      name: 'a false label is no label',
      code: `${LUCIDE} <Pressable accessibilityLabel={false}><X /></Pressable>`,
      errors: iconOnly(),
    },
    {
      name: 'a null label is no label',
      code: `${LUCIDE} <Pressable accessibilityLabel={null}><X /></Pressable>`,
      errors: iconOnly(),
    },
    {
      name: 'an empty template literal label is no label',
      code: `${LUCIDE} <Pressable accessibilityLabel={\`\`}><X /></Pressable>`,
      errors: iconOnly(),
    },
    // (8) View from react-native is still an empty layout box
    {
      name: 'a View imported from react-native is an empty layout box',
      code: `${RN} <Pressable onPress={go}><View style={styles.dot} /></Pressable>`,
      errors: empty(),
    },
    // (5) asChild={false} is not asChild
    {
      name: 'a parent with asChild={false} does not hand down its label',
      code: `${LUCIDE} <Link asChild={false} accessibilityLabel="Close"><Pressable><X /></Pressable></Link>`,
      errors: iconOnly(),
    },
    // (9) string export name for a pressable
    {
      name: 'a pressable imported via a string export name',
      code: `import { "Pressable" as Tap } from 'react-native'; ${LUCIDE} <Tap><X /></Tap>`,
      errors: iconOnly('Tap'),
    },
    { name: 'a Tamagui View is a layout box', code: `import { View } from 'tamagui'; ${LUCIDE} <Pressable><View><X /></View></Pressable>`, errors: iconOnly() },
    { name: 'a class name on a part of the wrapper', code: `${LUCIDE} <KeyCap containerClassName="p-2"><X /></KeyCap>`, options: [{ components: ['KeyCap'] }], errors: iconOnly('KeyCap') },
    {
      name: 'a custom component listed by the name this file gives it',
      code: `import { Button as KeyCap } from './ui'; ${LUCIDE} <KeyCap><X /></KeyCap>`,
      options: [{ components: ['KeyCap'] }],
      errors: iconOnly('KeyCap'),
    },
    {
      name: 'an animated custom component listed by its own name',
      code: `${LUCIDE} const AnimatedCard = Animated.createAnimatedComponent(Card); <AnimatedCard><X /></AnimatedCard>`,
      options: [{ components: ['AnimatedCard'] }],
      errors: iconOnly('AnimatedCard'),
    },
    { name: "a listed name for React Native's own Pressable, with nothing inside", code: `import { Pressable as Swatch } from 'react-native'; <Swatch onPress={pick} />`, options: [{ components: ['Swatch'] }], errors: empty('Swatch') },
  ],
})
