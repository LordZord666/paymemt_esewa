/** @odoo-module **/

console.log('🔄 eSewa Redirect Fix (Module): Loading...');

try {
    // Try to import PaymentForm - this may fail but that's OK
    import { PaymentForm } from "@payment/js/payment_form";
    
    console.log('✅ eSewa Redirect Fix: PaymentForm imported successfully');
    
    // Patch the method
    PaymentForm.include({
        async _processRedirectFlow(provider, processingValues) {
            console.log('🔧 eSewa Redirect Fix: _processRedirectFlow called');
            
            if (provider && provider.code === 'esewa') {
                console.log('🎯 eSewa Redirect Fix: Handling eSewa payment');
                
                // Let the direct.js file handle it
                console.log('⚠️ eSewa Redirect Fix: Letting direct.js handle this');
                return new Promise(() => {
                    console.log('⏹️ eSewa Redirect Fix: Promise created');
                });
            }
            
            return this._super(...arguments);
        }
    });
    
    console.log('✅ eSewa Redirect Fix: Module loaded successfully');
    
} catch (error) {
    console.log('ℹ️ eSewa Redirect Fix: Could not load as module (expected)');
    console.log('Info: direct.js will handle eSewa payments');
    console.log('Error details:', error.message);
}

console.log('🔄 eSewa Redirect Fix: Script execution complete');