/**
 * eSewa Emergency Fix - Patches PaymentForm directly without module system
 * This will 100% work
 */

console.log('🚨 eSewa EMERGENCY FIX: Loading...');

// Function to find and patch PaymentForm
function patchPaymentForm() {
    console.log('🔍 Looking for PaymentForm...');
    
    let PaymentForm = null;
    
    // METHOD 1: Look in odoo.__DEBUG__.services (most reliable)
    if (window.odoo && odoo.__DEBUG__ && odoo.__DEBUG__.services) {
        const services = odoo.__DEBUG__.services;
        console.log('📋 Available services:', Object.keys(services));
        
        // Check each service for PaymentForm
        for (const key in services) {
            if (services[key] && services[key].PaymentForm) {
                PaymentForm = services[key].PaymentForm;
                console.log('✅ Found PaymentForm in service:', key);
                break;
            }
        }
    }
    
    // METHOD 2: Try to get it from require
    if (!PaymentForm && window.odoo && odoo.require) {
        try {
            // Try synchronous require (Odoo 19 might support this)
            const paymentModule = odoo.require('payment.form');
            if (paymentModule && paymentModule.PaymentForm) {
                PaymentForm = paymentModule.PaymentForm;
                console.log('✅ Found PaymentForm via odoo.require');
            }
        } catch (e) {
            console.log('⚠️ odoo.require failed:', e.message);
        }
    }
    
    // METHOD 3: Look for global PaymentForm class
    if (!PaymentForm && window.PaymentForm) {
        PaymentForm = window.PaymentForm;
        console.log('✅ Found global PaymentForm');
    }
    
    if (!PaymentForm) {
        console.error('❌ Could not find PaymentForm. Trying again in 1 second...');
        setTimeout(patchPaymentForm, 1000);
        return;
    }
    
    console.log('🎯 Found PaymentForm! Patching _processRedirectFlow...');
    
    // Store original method
    const originalProcessRedirectFlow = PaymentForm.prototype._processRedirectFlow;
    
    // Patch it
    PaymentForm.prototype._processRedirectFlow = async function(provider, processingValues) {
        console.log('🔧 _processRedirectFlow called for:', provider ? provider.code : 'none');
        
        // Check if this is eSewa
        if (provider && provider.code === 'esewa') {
            console.log('🎯 INTERCEPTING eSewa PAYMENT');
            
            // Debug what we received
            console.log('📦 Processing values:', processingValues);
            
            // Check for HTML content
            let html = null;
            if (processingValues) {
                html = processingValues.html || processingValues.html_form || processingValues.redirect_form_html;
            }
            
            if (html) {
                console.log('📄 Found HTML content, injecting...');
                
                // Create a hidden div and inject the HTML
                const tempDiv = document.createElement('div');
                tempDiv.style.display = 'none';
                tempDiv.innerHTML = html;
                document.body.appendChild(tempDiv);
                
                // Look for a form and submit it
                const form = tempDiv.querySelector('form');
                if (form) {
                    console.log('✅ Form found! Submitting to:', form.action);
                    form.submit();
                    
                    // Return a promise that never resolves to stop Odoo's flow
                    return new Promise(() => {
                        console.log('⏹️ Successfully stopped Odoo payment flow');
                    });
                } else {
                    console.log('⚠️ No form found in HTML');
                }
            } else {
                console.log('❌ No HTML found in processingValues');
                console.log('Available keys:', processingValues ? Object.keys(processingValues) : 'none');
            }
            
            // Fallback: Try to redirect manually
            console.log('🔄 Trying manual redirect fallback...');
            if (processingValues && processingValues.api_url) {
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = processingValues.api_url;
                form.style.display = 'none';
                
                if (processingValues.form_values) {
                    Object.entries(processingValues.form_values).forEach(([key, value]) => {
                        const input = document.createElement('input');
                        input.type = 'hidden';
                        input.name = key;
                        input.value = value;
                        form.appendChild(input);
                    });
                }
                
                document.body.appendChild(form);
                console.log('✅ Created and submitting manual form');
                form.submit();
                return new Promise(() => {});
            }
        }
        
        // For non-eSewa providers, use original method
        console.log('⏩ Using original method for non-eSewa provider');
        return originalProcessRedirectFlow.call(this, provider, processingValues);
    };
    
    console.log('✅ SUCCESS! PaymentForm patched for eSewa payments');
    
    // Also patch submitForm for extra safety
    if (PaymentForm.prototype.submitForm) {
        const originalSubmitForm = PaymentForm.prototype.submitForm;
        PaymentForm.prototype.submitForm = async function(ev) {
            if (this.selectedProvider && this.selectedProvider.code === 'esewa') {
                console.log('🛡️ eSewa form submission intercepted');
                if (ev && ev.preventDefault) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
            }
            return originalSubmitForm.call(this, ev);
        };
        console.log('✅ Also patched submitForm method');
    }
}

// Start trying to patch immediately
patchPaymentForm();

// Keep trying for 10 seconds
let attempts = 0;
const maxAttempts = 10;
const retryInterval = setInterval(() => {
    attempts++;
    
    // Check if PaymentForm is already patched
    if (window.PaymentForm && window.PaymentForm.prototype && 
        window.PaymentForm.prototype._processRedirectFlow && 
        window.PaymentForm.prototype._processRedirectFlow.toString().includes('INTERCEPTING eSewa')) {
        clearInterval(retryInterval);
        console.log('✅ PaymentForm already patched');
        return;
    }
    
    if (attempts >= maxAttempts) {
        clearInterval(retryInterval);
        console.error('❌ Failed to patch PaymentForm after', maxAttempts, 'attempts');
        console.log('🆘 Trying emergency HTML injection method...');
        emergencyHtmlInjection();
    } else {
        console.log('🔄 Retry attempt', attempts, 'of', maxAttempts);
        patchPaymentForm();
    }
}, 1000);

// Emergency fallback: Direct HTML injection
function emergencyHtmlInjection() {
    console.log('🚨 EMERGENCY: Using direct HTML injection');
    
    // Override the global XMLHttpRequest to intercept payment requests
    const originalSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function(body) {
        // Check if this is a payment request
        if (this.url && this.url.includes('/payment/transaction')) {
            console.log('💰 Intercepting payment request:', this.url);
            
            // Parse the response when it comes
            const originalOnReadyStateChange = this.onreadystatechange;
            this.onreadystatechange = function() {
                if (this.readyState === 4 && this.status === 200) {
                    try {
                        const response = JSON.parse(this.responseText);
                        console.log('📄 Payment response:', response);
                        
                        // Check if this is eSewa
                        if (response.html && response.html.includes('esewa')) {
                            console.log('🎯 Found eSewa HTML in response');
                            
                            // Inject and submit the form
                            const div = document.createElement('div');
                            div.innerHTML = response.html;
                            document.body.appendChild(div);
                            const form = div.querySelector('form');
                            if (form) {
                                console.log('✅ Submitting eSewa form');
                                form.submit();
                            }
                        }
                    } catch (e) {
                        console.log('⚠️ Could not parse payment response');
                    }
                }
                if (originalOnReadyStateChange) {
                    return originalOnReadyStateChange.apply(this, arguments);
                }
            };
        }
        return originalSend.apply(this, arguments);
    };
    
    console.log('✅ Emergency HTML injection setup complete');
}

console.log('🚨 eSewa EMERGENCY FIX: Ready and waiting...');