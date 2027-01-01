# Upgrade to 1.0

The steps below cover the changes most projects run into. Every detail, with the betas listed one by one, is in the [changelog](/docs/releases).

{% component: "ui:alert", arguments: {"title": "Upgrade both packages together", "text": "The Composer and npm packages share one version. A 1.0 template with a 0.x client fails to hydrate.", "variant": "warning"} %}

## Update the packages

1.0 needs TYPO3 14.1 or newer, PHP 8.3 and `typo3fluid/fluid` 5.2 or newer.

```bash
composer require jramke/fluid-primitives:"^1.0@beta"
npm install fluid-primitives@beta
```

### Move your Fluid namespaces

TYPO3 14.1 deprecated registering global Fluid namespaces in `$GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']`, and Fluid Primitives now registers `ui` and `primitives` in `Configuration/Fluid/Namespaces.php`. Move your own entries there too, as [Getting Started](/docs/getting-started#content-setup) shows. Entries that stay in `TYPO3_CONF_VARS` still load after the library's.

## Templates

### Mark parts with `ui:part`

`ui:ref` is `ui:part`, with the same arguments: replace `ui:ref(` with `ui:part(`. The old name still works and logs a deprecation, it is removed in 2.0.

Part names are camelCase, like everywhere else. The rendered attribute is `data-<component>-<part>` with the root id as its value:

```html
<!-- 0.x -->
<button {ui:ref(name: 'next-trigger')}>Next</button>

<!-- 1.0, renders data-carousel-next-trigger="«rootId»" -->
<button {ui:part(name: 'nextTrigger')}>Next</button>
```

A digit and a capital, or several capitals, are named as Zag.js does it: the part `step2Label` of a `card` renders `data-card-step2label`, not `data-card-step2-label`. The part names in `{context}` follow the same rule. Change your CSS and those expressions if you have such a name.

`ui:part` renders no `data-scope` and `data-part`. Update CSS that selects your own parts by those attributes: `[data-scope=carousel][data-part=container]` becomes `[data-carousel-container]`.

A per-item value goes into its own `value` argument, which also renders `data-value`: `{ui:part(name: 'item', value: item.value, data: refData)}`. See [ui:part](/docs/viewhelpers/part).

### Forward props with `as`

`ui:useProps` binds the imported props to a variable, and `spreadProps` takes that variable:

```html
<!-- 0.x -->
<ui:useProps name="primitives:select.root" />
<primitives:select.root spreadProps="{true}">...</primitives:select.root>

<!-- 1.0 -->
<ui:useProps name="primitives:select.root" as="rootProps" />
<primitives:select.root spreadProps="{rootProps}">...</primitives:select.root>
```

See [ui:useProps](/docs/viewhelpers/useProps).

### Mount a component yourself with `autoMount`

`controlled="{true}"` becomes `autoMount="{false}"`:

```html
<ui:dialog.root autoMount="{false}" rootId="cookie-settings">...</ui:dialog.root>
```

Mount it on the client with `mount()`, see [Mount on the client](#content-mount-on-the-client).

### Offer `asChild` in your own components

A component accepts `asChild` when its template marks the target tag with `{ui:asChild()}`. The primitives do this already. For your own components, add it next to `{ui:attributes()}`:

```html
<button {ui:attributes()} {ui:asChild()}>
    <f:slot />
</button>
```

See [Composition](/docs/core-concepts/composition#content-adding-aschild-to-your-own-component).

### Move constants for entry files to the global context

`ui:hydrationData` is gone. Expose constants like icons or labels with a getter on the [global context](/docs/core-concepts/context#content-global-context) and read them with [`getGlobal()`](/docs/client-utilities/globals). Static markup that only your script uses can also live in the entry file.

### Read the slot into a variable

`ui:slotFilled` is gone. Store the slot and test the variable, which renders the slot once:

```html
<f:variable name="note" value="{f:slot() -> f:spaceless()}" />
<f:if condition="{note}">
    <p class="text-sm">{note}</p>
</f:if>
```

### Pass the namespace to `ui:context`

`name` takes the component as you write its tag: `<ui:context name="ui:dialog" as="dialogContext" />`.

### Update the Select markup

- Wrap the items in the new `select.list` part, the element with `role="listbox"`. Move scroll styles such as `overflow-y-auto` from the content to the list. See [Select](/docs/components/select).
- `defaultValue` takes a string or a list of strings, and an integer throws. Pass a uid as a string, for example from a context getter. The same goes for Combobox.

### Rename the Field parts

- `field.description` is `field.helperText`.
- `field.error` is `field.errorText`.

See [Field](/docs/components/field).

### Mark HTML from `ui:call` as raw

`ui:call` escapes the text it returns. Wrap it in `f:format.raw` where the method returns HTML.

### Name templates `.fluid.html`

Recommended: rename component templates to `*.fluid.html`, like the primitives. `typo3 fluid:analyze` checks only files with that extension, which makes it a quick way to find templates that no longer parse.

## Client

### Mount on the client

| 0.x                                 | 1.0                                   |
| ----------------------------------- | ------------------------------------- |
| `mount('select', callback)`         | `mountAll('ui:select', Select)`       |
| `mountControlled('dialog', id, cb)` | `mount('ui:dialog', id, Dialog, cb)`  |
| `getHydrationData('carousel', id)`  | `getHydrationData('ui:carousel', id)` |

Every lookup takes the namespaced name, as you write the tag. A wrapper like `ui:navigationMenu.root` registers under `ui:navigationMenu`, a primitive you use directly under `primitives:<name>`.

```typescript
import { mountAll } from 'fluid-primitives';
import { Select } from 'fluid-primitives/select';

mountAll('ui:select', Select);
```

The class is enough when you only start the component. Add a callback after it to pass a function such as `onValueChange`. A component without a class takes only the callback: `mountAll('ui:gallery', ({ part }) => ...)`.

See [Mounting](/docs/client-utilities/mounting).

### Read the props as plain data

The `props` of a mount callback are the JSON of the server, and the class converts them in `new Select(props)` and in `updateProps()`. So in the callback:

- The `collection` of a Select or Combobox is plain data. `toListCollection(props.collection)` makes a `ListCollection` of it, `getSourceCollection()` returns the one of a mounted instance.
- The dates of a DatePicker are strings.
- `registerClientPropConverters()` is gone. Convert the prop in the callback or in `transformProps()` of your class, see [Convert a prop on the client](/docs/core-concepts/arguments#content-convert-a-prop-on-the-client).

### Find parts with `part()` and `parts()`

- In a component class, `this.getElement(part)` is `this.optionalPart(part)`, which returns `null` for a missing element. `this.part(part)` throws then. `getElements` is `this.parts(part)`.
- A mount callback gets `part`, `optionalPart` and `parts`: `mountAll('ui:gallery', ({ part }) => part('image'))`.
- Part names are camelCase: `part('nextTrigger')`.
- `ComponentHydrator` is gone. `part()`, `optionalPart()`, `parts()` and `selector()` are on the component and in the mount callback. Instead of `new ComponentHydrator('gallery', rootId)`, use `getComponentInstance('ui:gallery', rootId)?.part('image')`. It finds a mounted component, so a `mountAll` callback that returns none is not found: do the work in that callback.
- A `Template` takes the component itself, or the data of the mount callback: `new Template(combobox, 'itemTemplate', { value })`.
- On a primitive, TypeScript only accepts its own parts. Find a part you added with the `part` of the callback, or with `(this as PartOwner).part('statusText')` in a class that extends the primitive.
- `stamp()` has no replacement. Clone a `Template` for an element you add in the browser, or set the attribute that `ui:part` renders yourself: `data-gallery-image` with the `id` of the instance.

See [Parts](/docs/client-utilities/parts).

### Pass the texts of a state as one entry

A label that depends on a state is one entry of `translations` with a text per state. The ids of the language file stay the same. A single text covers every state, so a Select with only an `itemAnnouncement` text needs a `selected` one too.

| Before                                                                        | After                                                |
| ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| Clipboard `triggerLabelIdle`, `triggerLabelCopied`                            | `triggerLabel: {idle: '...', copied: '...'}`         |
| PasswordInput `visibilityTriggerLabelHidden`, `visibilityTriggerLabelVisible` | `visibilityTrigger: {hidden: '...', visible: '...'}` |
| Select `itemAnnouncement`, `itemAnnouncementSelected`                         | `itemAnnouncement: {other: '...', selected: '...'}`  |

`resolveTranslations()` is gone. Use `translation()` in a component of your own, see [Translations](/docs/client-utilities/translations).

### Call `init()` on every component

The constructor stores the props, `init()` builds the machine and api. Call `init()` before you read `api` or find a part. A class that overrides `init()` returns `this`, so a mount callback can return `new Accordion(props).init()`.

## PHP

- `Jramke\FluidPrimitives\Domain\Model\ListCollection` is `Jramke\FluidPrimitives\Domain\Dto\ListCollection`. The client receives only value, label, disabled and group of each item. Read other keys from `item.original` in templates.
- `BaseContext` is `DefaultContext`, which is final and internal. Extend `AbstractComponentContext` for your own contexts. `globals` is a reserved prop name, and a context class cannot declare `getGlobals()`.
- `AjaxValidationTrait` is `JsonValidationErrorsTrait`. A form posts with [`extbase.post()`](/docs/client-utilities/extbase), and `onSubmit` receives no `post` helper. See [Forms](/docs/core-concepts/forms#content-send-the-values).
- Template errors throw `MissingContextException`, `MissingPropException` and `InvalidPropValueException`. Catch `Jramke\FluidPrimitives\Exception\ExceptionInterface`.

## Generate TypeScript types

The class you pass to `mountAll()` types the props of a primitive. For your own props, run:

```bash
vendor/bin/typo3 ui:types
```

It writes `types.generated/fluid-primitives.d.ts`. Add it to your `tsconfig.json` with a glob. A plain `"types.generated"` entry reads as a file name because of the dot, and TypeScript skips the folder:

```json
{
    "include": ["src", "types.generated/*.d.ts"]
}
```

The command replaces the package `jramke/fluid-types` of the betas. Delete the files that package wrote (`types.d.ts`, `registry.d.ts` and `typescript-transformer-manifest.json`) and remove it with `composer remove --dev jramke/fluid-types`. Types such as `ui.SelectHydrationProps` are `HydrationPropsOf<'ui:select'>` now. If you tagged other PHP classes with `#[TypeScript]`, generate them with [spatie/typescript-transformer](https://github.com/spatie/typescript-transformer) itself. See [TypeScript](/docs/core-concepts/typescript).

## Check the result

- Run `typo3 fluid:analyze` and `tsc --noEmit`.
- Open each page type in the Development context. The console names every part that looked different before its component hydrated, and every `mount()` without hydration data. These messages start with `[html-primitives]`, see [Debug mode](/docs/client-utilities/globals#content-debug-mode).
