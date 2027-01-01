import { mount, mountAll } from 'fluid-primitives';
import { Toaster } from 'fluid-primitives/toaster';

const wishlistToast = mount('ui:toaster', 'stack-toaster', Toaster)!.store;
const products = ['Linen shirt', 'Canvas tote', 'Wool scarf', 'Leather belt'];

mountAll('ui:toastExamples.stack', ({ optionalPart, signal }) => {
    let added = 0;
    optionalPart('actions')?.addEventListener(
        'click',
        () => {
            wishlistToast.create({
                title: `${products[added++ % products.length]} added to your wishlist`,
            });
        },
        { signal }
    );
});
