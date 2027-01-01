# Template

**Clones a `<template>` part and fills it with data that doesn't exist when the server renders the page.**

Use it for anything the client adds after hydration: async search results, previews of uploaded files or the rows of a recurring field. The markup of the item stays in your Fluid template, so it is styled and translated like the rest of the component.

## Usage

Declare the `<template>` with [`ui:template`](/docs/viewhelpers/template) inside the component. It needs exactly one root element, otherwise `Template` throws:

```html
<ui:combobox.list>
    <ui:template name="itemTemplate" context="combobox">
        <ui:combobox.item>
            <ui:combobox.itemText>
                <span {ui:part(name: 'title')}></span>
            </ui:combobox.itemText>
        </ui:combobox.item>
    </ui:template>
</ui:combobox.list>
```

Then pass the component and the name of the template, fill the clone and insert it:

```typescript
import { Template } from 'fluid-primitives';

for (const { value, title } of cities) {
    const instance = new Template(combobox, 'itemTemplate', { value });

    const titleEl = instance.part('title');
    if (titleEl) titleEl.textContent = title;

    listEl.appendChild(instance);
}
```

Without a component of your own, pass the data of the mount callback instead:

```typescript
mountAll('ui:teamList', data => {
    const row = new Template(data, 'rowTemplate');
    // ...
});
```

`instance` is a `DocumentFragment`, so you can append it as it is. `instance.root` keeps pointing at the item after the insertion has emptied the fragment.

Pass `value` when the clone stands for one real item. It sets `data-value` on the clone and on the parts inside that exist once per item, and prepares independent components inside it, such as a `Field` with an `Input`. Each of them gets a root id of its own and keeps it, whatever happens to the position of the item. Once you insert the clone, `mountAll()` mounts them. Call [`mountWithin`](/docs/client-utilities/mounting#content-markup-that-arrives-later) on the clone's `root` to have them on your next line. An `id` in the template gets a copy of its own per clone when it contains the root id of one of these components, as the ids of a `Field` do. Build an id you pass through `ids` from the root id too, such as `contact-{rootId}`, or every clone carries the same one.

## Options

{% component: "ui:apiReference", arguments: { "symbol": "TemplateOptions" } %}

## API

{% component: "ui:apiReference", arguments: { "symbol": "Template" } %}
