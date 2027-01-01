import { mount } from 'fluid-primitives';
import { NumberInput } from 'fluid-primitives/number-input';
import { Slider } from 'fluid-primitives/slider';

(() => {
    let currentValue: number | undefined;

    function setValue(next: number) {
        if (next === currentValue) return;
        currentValue = next;
        slider?.api.setValue([next]);
        numberInput?.api.setValue(next);
    }

    const slider = mount('ui:slider', 'synced-slider', Slider, ({ props }) =>
        new Slider({
            ...props,
            onValueChange: ({ value }) => setValue(value[0]),
        }).init()
    );

    const numberInput = mount('ui:numberInput', 'synced-number-input', NumberInput, ({ props }) => {
        // NumberInput's own defaultValue is the shared initial value - unlike Slider's own (always
        // normalized to a float[] client-side, one per thumb), it's a single value, the number this needs.
        currentValue = props.defaultValue;

        return new NumberInput({
            ...props,
            onValueChange: ({ value }) => {
                if (value !== null) setValue(value);
            },
        }).init();
    });
})();
