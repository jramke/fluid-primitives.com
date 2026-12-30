# Parts

**Find the parts of one component instance in the DOM.**

The server marks the parts with [`ui:part`](/docs/viewhelpers/part), the client finds them by name with `part()` and `parts()`.

## Usage

The `mountAll` callback hands you `part` and `parts` for the current instance:

```typescript
import { mountAll } from 'fluid-primitives';

mountAll('ui:productGallery', ({ part, parts }) => {
    const thumbnails = parts<HTMLButtonElement>('thumbnail');
    const image = part<HTMLImageElement>('image');
    if (!image) return;

    thumbnails.forEach(thumbnail => {
        thumbnail.addEventListener('click', () => {
            image.src = thumbnail.dataset.src ?? image.src;
        });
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

## Markers

What goes beyond finding is on `markers`: `this.markers` in a component, `markers` in a `mountAll` callback. Mark an element you create on the client like `ui:part` does with `markers.mark(el, 'part', value?)`, and pass `markers` to a [`Template`](/docs/client-utilities/template).

Outside a `mountAll` callback, create the markers with the component name and the root id. They take the bare component name, without a namespace:

```typescript
import { Markers } from 'fluid-primitives';

const gallery = new Markers('productGallery', 'root-id-123');
gallery.part('image');
```

{% component: "ui:apiReference", arguments: { "symbol": "Markers" } %}
