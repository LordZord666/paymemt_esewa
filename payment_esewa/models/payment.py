# -*- coding: utf-8 -*-
# File: models/payment.py
# This file ensures proper dependencies and integration

from odoo import models, api, fields
import logging

_logger = logging.getLogger(__name__)


class PaymentProviderEsewa(models.Model):
    """Extend payment.provider for eSewa-specific methods"""
    _inherit = 'payment.provider'

    # This method is called by Odoo's payment system
    def _get_validation_values(self):
        """Return validation values for the provider"""
        res = super()._get_validation_values()
        
        if self.code == 'esewa':
            # Add eSewa specific validation
            res.update({
                'esewa_merchant_code': self.esewa_merchant_code,
                'esewa_api_url': self.esewa_api_url,
            })
        
        return res

    def _get_default_payment_method_id(self):
        """Get default payment method for eSewa"""
        if self.code == 'esewa':
            # Return eSewa payment method
            return self.env.ref('payment_esewa.payment_method_esewa', raise_if_not_found=False)
        return super()._get_default_payment_method_id()


class PaymentTransactionEsewa(models.Model):
    """Extend payment.transaction for eSewa processing"""
    _inherit = 'payment.transaction'

    # This method ensures compatibility with Odoo's payment flow
    def _get_tx_from_notification_data(self, provider_code, notification_data):
        """Find transaction from eSewa notification data"""
        if provider_code != 'esewa':
            return super()._get_tx_from_notification_data(provider_code, notification_data)
        
        # eSewa specific lookup
        reference = notification_data.get('transaction_uuid') or notification_data.get('oid')
        if reference:
            return self.search([('reference', '=', reference)], limit=1)
        
        return super()._get_tx_from_notification_data(provider_code, notification_data)