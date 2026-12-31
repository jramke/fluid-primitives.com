# Parts

**Find the parts of one component instance in the DOM.**

The server marks the parts with [`ui:part`](/docs/viewhelpers/part), the client finds them by name with `part()` and `parts()`.

## Usage

The `mountAll` callback hands you `part` and `parts` for the current instance:

```typescript
import { mountAll } from 'fluid-primitives';

mountAll('ui:productGallery', ({ part, parts, signal }) => {
    const thumbnails = parts<HTMLButtonElement>('thumbnail');
    const image = part<HTMLImageElement>('image');
    if (!image) return;

    thumbnails.forEach(thumbnail => {
        thumbnail.addEventListener(
            'click',
            () => {
                image.src = thumbnail.dataset.src ?? image.src;
            },
            { signal }
        );
    });
});
```

`part()` returns the first matching element or `null`, `parts()` every match. Both search the whole document, so content that was portaled elsewhere is found too. Pass an element as the second argument to narrow the search to it.

Every `Component` instance has the same two methods, for example `combobox.part('list')`. On a primitive, TypeScript only accepts the parts of that primitive. Find a part you added to one with the `part` of the callback, which takes any name:

```typescript
mountAll('ui:combobox', ({ props, part }) => {
    const combobox = new Combobox(props).init();
    const status = part('statusText');
    // ...
    return combobox;
});
```

In a class that extends a primitive, use `this.markers.part('statusText')`.

`selector()` returns the CSS selector of a part, for the element around another one: `el.closest(combobox.selector('item'))`. The callback gets it too.

## Change what a part gets

Pass `parts` to a primitive with one function per part. It runs on every render, `next()` returns the props of the part, and what you return lands on the element. A `children` string becomes its text:

```typescript
import { mountAll } from 'fluid-primitives';
import { Tabs } from 'fluid-primitives/tabs';

mountAll('ui:tabs', ({ props }) =>
    new Tabs({
        ...props,
        parts: {
            trigger: ({ args, api, next }) => ({
                ...next(),
                title: args.value === api.value ? 'Current tab' : undefined,
            }),
        },
    }).init()
);
```

A name that is no part of the primitive is an element of your own, marked with [`ui:part`](/docs/viewhelpers/part). `parts` starts when the component hydrates, so write what has to be there before in the template. It reaches the parts the server rendered, your `Template` clones and what a primitive builds in the browser, such as the calendar grid of a DatePicker (`tableHeader` is a weekday, `dayTableCellTrigger`, `monthTableCellTrigger` and `yearTableCellTrigger` what you click in each view) and the files of a FileUpload, whose functions get the `file` in `args`. Pagination, Toaster and the stored files of a FileUpload render outside of it.

## Markers

What goes beyond finding is on `markers`: `this.markers` in a component, `markers` in a `mountAll` callback. Mark an element you create on the client like `ui:part` does with `markers.mark(el, 'part', value?)`, and pass `markers` to a [`Template`](/docs/client-utilities/template).

Outside a `mountAll` callback, create the markers with the component name and the root id. They take the bare component name, without a namespace:

```typescript
import { Markers } from 'fluid-primitives';

const gallery = new Markers('productGallery', 'root-id-123');
gallery.part('image');
```

{% component: "ui:apiReference", arguments: { "symbol": "Markers" } %}
