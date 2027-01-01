import { mount, mountAll } from 'fluid-primitives';
import { Fieldset } from 'fluid-primitives/fieldset';
import { Switch } from 'fluid-primitives/switch';

mountAll('ui:fieldsetExamples.toggleDisabled', () => {
    const fieldset = mount('ui:fieldset', 'edit-fieldset', Fieldset);

    mount('ui:switch', 'edit-mode', Switch, ({ props }) => {
        const instance = new Switch({
            ...props,
            onCheckedChange: ({ checked }) => fieldset?.updateProps({ disabled: !checked }),
        });
        instance.init();
        return instance;
    });
});
