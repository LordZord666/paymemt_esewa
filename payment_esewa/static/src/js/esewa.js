/** 
 * eSewa Payment Integration for Odoo 19
 * @module payment_esewa
 */

odoo.define('payment_esewa.payment_form', function (require) {
    "use strict";
    
    console.log('🔄 eSewa payment module loading...');
    
    // REQUIRED DEPENDENCIES - All must be defined in Odoo
    var PaymentForm = require('payment.payment_form').PaymentForm;
    var rpc = require('web.rpc');
    var core = require('web.core');
    var utils = require('web.utils');
    var ajax = require('web.ajax');
    
    var _t = core._t;
    var QWeb = core.qweb;
    
    // Extend the PaymentForm class
    var EsewaPaymentForm = PaymentForm.include({
        
        /**
         * Initialize eSewa payment form
         */
        init: function (parent, options) {
            this._super.apply(this, arguments);
            console.log('✅ eSewa PaymentForm initialized');
        },
        
        /**
         * Override the redirect flow processing for eSewa
         * This is the method that was causing the "setAttribute" error
         */
        _processRedirectFlow: function (provider, processingValues) {
            console.log('🔧 Processing redirect flow for provider:', provider.code);
            console.log('Processing values:', processingValues);
            
            // Check if this is eSewa
            if (provider.code === 'esewa') {
                console.log('🎯 Handling eSewa redirect');
                return this._processEsewaRedirect(provider, processingValues);
            }
            
            // For other providers, use default behavior
            return this._super.apply(this, arguments);
        },
        
        /**
         * Handle eSewa specific redirect
         */
        _processEsewaRedirect: function (provider, processingValues) {
            var self = this;
            
            console.log('🔄 Starting eSewa redirect process');
            
            // Show loading state
            this._setLoading(true);
            
            return new Promise(function (resolve, reject) {
                try {
                    // Check what data we have
                    if (processingValues.html) {
                        console.log('📄 Found HTML form data');
                        self._injectAndSubmitForm(processingValues.html);
                        // Don't resolve the promise - let the redirect happen
                        return;
                    }
                    
                    if (processingValues.form_data && processingValues.action_url) {
                        console.log('📊 Found form data, building form');
                        self._buildAndSubmitForm(
                            processingValues.action_url,
                            processingValues.form_data,
                            processingValues.method || 'POST'
                        );
                        return;
                    }
                    
                    // If no form data, show error
                    console.error('❌ No form data found for eSewa');
                    self._setLoading(false);
                    self._displayError(
                        _t('Unable to process eSewa payment. Please try again.')
                    );
                    reject(new Error('No form data for eSewa'));
                    
                } catch (error) {
                    console.error('❌ Error processing eSewa redirect:', error);
                    self._setLoading(false);
                    self._displayError(
                        _t('An error occurred while processing your payment.') + ' ' + error.message
                    );
                    reject(error);
                }
            });
        },
        
        /**
         * Inject HTML form and submit it
         */
        _injectAndSubmitForm: function (html) {
            console.log('🔄 Injecting HTML form');
            
            // Create a container for the form
            var container = document.createElement('div');
            container.style.display = 'none';
            container.innerHTML = html;
            
            // Add to document
            document.body.appendChild(container);
            
            // Find and submit the form
            var form = container.querySelector('form');
            if (form) {
                console.log('✅ Form found, submitting to:', form.action);
                form.submit();
            } else {
                console.error('❌ No form found in HTML');
                this._displayError(_t('Payment form could not be loaded.'));
            }
        },
        
        /**
         * Build form from data and submit it
         */
        _buildAndSubmitForm: function (actionUrl, formData, method) {
            console.log('🔨 Building form for URL:', actionUrl);
            
            // Create form element
            var form = document.createElement('form');
            form.method = method || 'POST';
            form.action = actionUrl;
            form.style.display = 'none';
            
            // Add all form fields
            Object.keys(formData).forEach(function (key) {
                var input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = formData[key];
                form.appendChild(input);
            });
            
            // Add form to document and submit
            document.body.appendChild(form);
            console.log('✅ Form built with', Object.keys(formData).length, 'fields');
            form.submit();
        },
        
        /**
         * Display error message
         */
        _displayError: function (message) {
            // Use Odoo's notification system
            this.do_notify(_t('Payment Error'), message, true);
        },
        
        /**
         * Set loading state
         */
        _setLoading: function (isLoading) {
            if (isLoading) {
                // Show loading indicator
                $('.o_payment_submit_btn').prop('disabled', true);
                $('.o_payment_submit_btn').html(
                    '<i class="fa fa-spinner fa-spin"></i> ' + _t('Processing...')
                );
            } else {
                // Restore button
                $('.o_payment_submit_btn').prop('disabled', false);
                $('.o_payment_submit_btn').html(_t('Pay Now'));
            }
        },
        
        /**
         * Override submit to handle eSewa specially
         */
        submitForm: function (ev) {
            var self = this;
            
            // Check if eSewa is selected
            if (this.selectedProvider && this.selectedProvider.code === 'esewa') {
                console.log('🛡️ eSewa form submission intercepted');
                
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                
                // Process eSewa payment
                return this._processEsewaPayment();
            }
            
            // For other providers, use default behavior
            return this._super.apply(this, arguments);
        },
        
        /**
         * Process eSewa payment
         */
        _processEsewaPayment: function () {
            var self = this;
            
            console.log('💰 Processing eSewa payment');
            
            // Show loading
            this._setLoading(true);
            
            // Get processing values via RPC
            return rpc.query({
                route: '/payment/esewa/process',
                params: {
                    provider_id: this.selectedProvider.id,
                    amount: this.amount,
                    currency_id: this.currencyId,
                    partner_id: this.partnerId,
                    reference: this.reference,
                }
            }).then(function (result) {
                console.log('✅ Received processing values:', result);
                
                if (result.error) {
                    throw new Error(result.error);
                }
                
                // Process the redirect
                return self._processEsewaRedirect(self.selectedProvider, result);
                
            }).catch(function (error) {
                console.error('❌ eSewa payment error:', error);
                self._setLoading(false);
                self._displayError(
                    _t('Payment processing failed: ') + error.message
                );
                throw error;
            });
        }
        
    });
    
    console.log('✅ eSewa payment module loaded successfully');
    
    return EsewaPaymentForm;
});