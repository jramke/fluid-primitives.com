import { mount, mountAll } from 'fluid-primitives';
import { Collapsible } from 'fluid-primitives/collapsible';
import { Tabs } from 'fluid-primitives/tabs';

mountAll('ui:componentExample', ({ props, optionalPart, parts }) => {
    const tabActions = parts<HTMLDivElement>('tab-actions');

    tabActions.forEach(el => {
        const value = el.dataset.value;
        if (!value) {
            console.warn('Tab action element is missing data-value attribute', el);
        }
    });

    // Short code renders without a collapsible
    const collapsible = optionalPart('collapsible')
        ? mount('ui:collapsible', `${props.id}-collapsible`, ({ props }) =>
              new Collapsible(props).init()
          )
        : undefined;

    mount('ui:tabs', `${props.id}-tabs`, ({ props }) =>
        new Tabs({
            ...props,
            onValueChange: ({ value }) => {
                if (collapsible && !collapsible.api.open) {
                    collapsible.api.setOpen(true);
                }
                tabActions.forEach(el => {
                    if (el.dataset.value === value) {
                        el.removeAttribute('hidden');
                    } else {
                        el.setAttribute('hidden', 'true');
                    }
                });
            },
        }).init()
    );
});
