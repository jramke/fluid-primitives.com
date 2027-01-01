# Mounting

**Initializes the server-rendered components of a page on the client.**

`mountAll` mounts every instance of a component, `mount` one instance you pick by its `rootId`. Both read the props from the [hydration data](/docs/core-concepts/hydration#content-the-hydration-registry) the server wrote.

## Usage

Call `mountAll` in your entry file. Its first argument is `namespace:name`: the Fluid namespace your component collection is registered under (see [Getting Started](/docs/getting-started)), followed by the component's name:

```typescript
import { mountAll } from 'fluid-primitives';
import { Accordion } from 'fluid-primitives/accordion';

mountAll('primitives:accordion', Accordion);
```

`mountAll` creates and starts an `Accordion` for every accordion on the page, with the props of the server.

The namespace is required because two component collections can register a component with the same name, and `mountAll` and `mount` throw without it.

### Pass what the server cannot

The server sends JSON, so a function has to come from your script. Add a callback after the class. It runs once per instance, creates the component and returns it:

```typescript
mountAll('ui:accordion', Accordion, ({ props }) =>
    new Accordion({
        ...props,
        onValueChange: ({ value }) => {
            sessionStorage.setItem('open-questions', value.join());
        },
    }).init()
);
```

`new Accordion(...)` stores the props. `init()` builds the state machine, renders and starts it, and returns the instance, so the callback can return it directly. Read `instance.machine` and `instance.api` after `init()`, an earlier read throws.

The class also gives `props` their types, see [TypeScript](/docs/core-concepts/typescript).

### Mount a component without a class

A component that needs a few lines of script and no state machine has no class. Pass only the callback:

```typescript
mountAll('ui:storeMap', ({ props, part }) => drawMap(part('canvas'), props.zoom));
```

`props` are what the server sent, as plain JSON. See [Convert a prop on the client](/docs/core-concepts/arguments#content-convert-a-prop-on-the-client) when you need another shape.

### Markup that arrives later

`mountAll` keeps watching the page. When markup with components arrives, for example a row of a FieldArray, a [`Template`](/docs/client-utilities/template) clone, or HTML that Turbo or a `fetch()` swapped in, it mounts them with the same callback, a microtask later. Hydration data blocks in the new HTML are read too. An instance is destroyed once every element it rendered onto has left the page, portaled content included, and stayed away for a task, so an element Turbo keeps with `data-turbo-permanent` keeps its state. Markup with the same `rootId` that arrives while the old markup is out replaces the old instance right away.

To have the instances on your next line, call `mountWithin` on the element that holds the new markup. To destroy instances right away, call `destroyComponentsWithin` on the element you are about to remove.

```typescript
import { mountWithin } from 'fluid-primitives';

list.append(clone);
mountWithin(clone.root);
```

A callback that returns no instance, one that only sets up other components for example, follows its markup too: it runs again when the markup comes back. The template needs at least one [`ui:part`](/docs/viewhelpers/part) for that. Return the instance if your callback creates one, otherwise it starts a second time.

The callback gets a `signal` that aborts when the instance is destroyed or the markup has left the page. Pass it to every listener a callback without an instance adds, otherwise an element that comes back has the listener twice. It also ends what outlives the markup, such as a listener on `window`, a timer or an observer:

```typescript
mountAll('ui:navigation', ({ optionalPart, signal }) => {
    window.addEventListener(
        'scroll',
        () => optionalPart('root')?.toggleAttribute('data-scrolled', window.scrollY > 0),
        {
            signal,
        }
    );
});
```

A component rendered with `autoMount="{false}"` mounts through `mount` only, also when its markup comes back.

A component mounts this way when the `mountAll` of its name already ran on the page and its hydration data is there. Load the entry file of every component the new HTML can contain. A Turbo Drive visit brings the data of the next page in its `<head>`. The server writes the data into the `<head>`, so the components in the HTML of a Turbo Frame or a `fetch()` mount when the page already has their data.

The hydration data of a page stays after its markup leaves, so a page Turbo restores from its cache mounts again. Give a `rootId` you set yourself to one component across all pages, or a restored page mounts with the props of the page that came last.

Two swaps mount nothing on their own. Hydration data that arrives in a later change of the page than its markup: call `mountWithin` once both are in. Markup with the `rootId` of an instance that still has content on the page, such as a portal outside the swapped region: call `destroy()` on the old instance before you swap, it keeps the hydration data.

### Mount one instance yourself

`mountAll` mounts every instance on its own. To mount one yourself, for example to pass callbacks, set `autoMount="{false}"` on the root:

```html
<ui:collapsible.root autoMount="{false}" rootId="shipping-details"> ... </ui:collapsible.root>
```

Then call `mount` with the `rootId`. It mounts that instance whatever its `autoMount` value:

```typescript
import { mount } from 'fluid-primitives';
import { Collapsible } from 'fluid-primitives/collapsible';

const collapsible = mount('ui:collapsible', 'shipping-details', Collapsible, ({ props }) =>
    new Collapsible({
        ...props,
        onOpenChange: ({ open }) => {
            localStorage.setItem('shipping-details-open', String(open));
        },
    }).init()
);
```

Without a callback, `mount('ui:collapsible', 'shipping-details', Collapsible)` starts it with the props of the server.

When the `rootId` is mounted already, `mount` returns that instance and does not call your callback. So you can export the instance from a module, and a second run of that module still gets the one instance. An instance from `mount` is destroyed when its markup leaves the page, too. Call `mount` again when the markup comes back. To mount the `rootId` again, for example with other props, call `destroy()` on the instance first. `getComponentInstance` and `destroyComponentsWithin` find an instance from `mount` like one from `mountAll`.

## mountAll

{% component: "ui:apiReference", arguments: { "symbol": "mountAll" } %}

## mount

{% component: "ui:apiReference", arguments: { "symbol": "mount" } %}

## getComponentInstance

{% component: "ui:apiReference", arguments: { "symbol": "getComponentInstance" } %}

## mountWithin

{% component: "ui:apiReference", arguments: { "symbol": "mountWithin" } %}

## destroyComponentsWithin

{% component: "ui:apiReference", arguments: { "symbol": "destroyComponentsWithin" } %}
