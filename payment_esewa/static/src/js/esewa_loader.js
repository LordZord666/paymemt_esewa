/**
 * eSewa Loader - Ensures module loads properly
 */

(function() {
    console.log('🚀 eSewa module loader starting...');
    
    // Wait for Odoo to load
    var checkOdoo = setInterval(function() {
        if (typeof odoo !== 'undefined' && odoo.define) {
            clearInterval(checkOdoo);
            console.log('✅ Odoo loaded, defining eSewa module...');
            
            // Define a simple module first
            odoo.define('payment_esewa.loader', function(require) {
                "use strict";
                
                console.log('📦 eSewa loader module defined');
                
                // Pre-load dependencies
                require('web.core');
                require('web.rpc');
                require('payment.payment_form');
                
                console.log('✅ eSewa dependencies loaded');
                
                // Return nothing - just ensure module is defined
                return {};
            });
            
        }
    }, 100);
    
    console.log('🚀 eSewa loader initialized');
})();