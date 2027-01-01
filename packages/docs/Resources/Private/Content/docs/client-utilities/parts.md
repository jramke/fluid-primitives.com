# Parts

**Find the parts of one component instance in the DOM.**

The server marks the parts with [`ui:part`](/docs/viewhelpers/part), the client finds them by name with `part()`, `optionalPart()` and `parts()`.

## Usage

The `mountAll` callback hands you the functions for the current instance:

```typescript
import { mountAll } from 'fluid-primitives';

mountAll('ui:productGallery', ({ part, parts, signal }) => {
    const thumbnails = parts<HTMLButtonElement>('thumbnail');
    const image = part<HTMLImageElement>('image');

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

`part()` returns the first matching element and throws when there is none, so a typo in a name shows right away. `optionalPart()` returns `null` then, for a part a template can leave out. `parts()` returns every match. All three search the whole document, so content that was portaled elsewhere is found too. Pass an element as the second argument to narrow the search to it.

Every `Component` instance has the same methods, for example `combobox.part('list')`. On a primitive, TypeScript only accepts the parts of that primitive. Find a part you added to one with the `part` of the callback, which takes any name:

```typescript
mountAll('ui:combobox', Combobox, ({ props, part }) => {
    const combobox = new Combobox(props).init();
    const status = part('statusText');
    // ...
    return combobox;
});
```

In a class that extends a primitive, find such a part through the type `PartOwner`:

```typescript
import { type PartOwner } from 'fluid-primitives';
import { Combobox } from 'fluid-primitives/combobox';

class SearchCombobox extends Combobox {
    render() {
        super.render();
        const status = (this as PartOwner).optionalPart('statusText');
        if (status) status.textContent = `${this.api.collection.size} results`;
    }
}
```

`selector()` returns the CSS selector of a part, for the element around another one: `el.closest(combobox.selector('item'))`. The callback gets it too.

## Change what a part gets

Pass `parts` to a primitive with one function per part. It runs on every render, `next()` returns the props of the part, and what you return lands on the element. A `children` string becomes its text:

```typescript
import { mountAll } from 'fluid-primitives';
import { Tabs } from 'fluid-primitives/tabs';

mountAll('ui:tabs', Tabs, ({ props }) =>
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

## API

A component after `init()` and the data of a mount callback both have these members, and both work as the owner of a [`Template`](/docs/client-utilities/template):

{% component: "ui:apiReference", arguments: { "symbol": "PartOwner" } %}
