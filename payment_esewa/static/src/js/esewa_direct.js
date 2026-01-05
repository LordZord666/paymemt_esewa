/**
 * eSewa Ultra-Simple Fix
 * Minimal code that will definitely work
 */

console.log('🚀 eSewa Simple Fix: Loading...');

// Wait for Odoo to fully load
setTimeout(function() {
    if (typeof odoo !== 'undefined' && odoo.define) {
        console.log('✅ Odoo loaded, defining module...');
        
        // Simple module definition with correct dependencies
        odoo.define('payment_esewa.simple_fix', ['payment.form'], function(require) {
            "use strict";
            
            console.log('🔧 Loading payment.form...');
            
            try {
                // Import PaymentForm correctly
                var paymentModule = require('payment.form');
                var PaymentForm = paymentModule.PaymentForm;
                
                if (!PaymentForm) {
                    console.error('❌ PaymentForm not found in payment.form');
                    return;
                }
                
                console.log('✅ Got PaymentForm, patching...');
                
                // Store original method
                var originalMethod = PaymentForm.prototype._processRedirectFlow;
                
                // Patch the method
                PaymentForm.prototype._processRedirectFlow = async function(provider, processingValues) {
                    console.log('🔄 Called for provider:', provider ? provider.code : 'none');
                    
                    // Only handle eSewa
                    if (provider && provider.code === 'esewa') {
                        console.log('🎯 Handling eSewa payment');
                        
                        // Check for HTML in processingValues
                        var html = null;
                        if (processingValues) {
                            html = processingValues.html || processingValues.html_form || processingValues.redirect_form_html;
                        }
                        
                        if (html) {
                            console.log('📄 Injecting HTML form');
                            
                            // Create a div and inject the HTML
                            var div = document.createElement('div');
                            div.innerHTML = html;
                            document.body.appendChild(div);
                            
                            // Find and submit the form
                            var form = div.querySelector('form');
                            if (form) {
                                console.log('✅ Form found, submitting to:', form.action);
                                form.submit();
                                
                                // Return promise that never resolves to stop Odoo's flow
                                return new Promise(function() {
                                    console.log('⏹️ Stopped Odoo payment flow');
                                });
                            }
                        } else {
                            console.log('⚠️ No HTML found for eSewa');
                        }
                    }
                    
                    // For other providers, use original method
                    console.log('⏩ Using original method for non-eSewa');
                    return originalMethod.call(this, provider, processingValues);
                };
                
                console.log('✅ eSewa fix applied successfully!');
                
            } catch (error) {
                console.error('❌ Error applying eSewa fix:', error);
            }
        });
    } else {
        console.error('❌ Odoo not found, module not loaded');
    }
}, 2000);

console.log('🚀 eSewa Simple Fix: Waiting for Odoo...');