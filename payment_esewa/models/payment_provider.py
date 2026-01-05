# -*- coding: utf-8 -*-

from odoo import models, fields, api
from odoo.http import request
import hmac
import hashlib
import base64
import json
import logging

_logger = logging.getLogger(__name__)


class PaymentProvider(models.Model):
    _inherit = 'payment.provider'

    # Add esewa to selection
    code = fields.Selection(
        selection_add=[('esewa', 'eSewa')],
        ondelete={'esewa': 'set default'}
    )

    # Custom fields for eSewa
    esewa_merchant_code = fields.Char(
        string='eSewa Merchant Code',
        required_if_provider='esewa',
        default='EPAYTEST',
        groups='base.group_user'
    )

    esewa_secret_key = fields.Char(
        string='eSewa Secret Key',
        required_if_provider='esewa',
        default='8gBm/:&EnhH.1/g(',
        groups='base.group_user'
    )

    esewa_api_url = fields.Char(
        string='eSewa API URL',
        default='https://rc-epay.esewa.com.np/api/epay/main/v2/form',
        required_if_provider='esewa',
        groups='base.group_user'
    )

    esewa_status_url = fields.Char(
        string='eSewa Status Check URL',
        default='https://rc-esewa.com.np/api/epay/transaction/status/',
        groups='base.group_user'
    )

    # Payment method information - REQUIRED by Odoo
    def _get_payment_method_information(self):
        info = super()._get_payment_method_information()
        info['esewa'] = {
            'type': 'form',
            'display_name': 'eSewa',
            'brand': 'esewa',
            'icons': ['fa fa-credit-card'],
            'countries': ['NP'],
            'currencies': ['NPR'],
        }
        return info

    # CRITICAL: This method is called by Odoo's JavaScript
    def _get_specific_rendering_values(self, processing_values):
        """Return the EXACT structure that Odoo's payment JS expects"""
        self.ensure_one()
        
        if self.code != 'esewa':
            return super()._get_specific_rendering_values(processing_values)

        # Get transaction details
        reference = processing_values.get('reference')
        tx = self.env['payment.transaction'].search([('reference', '=', reference)], limit=1)
        
        if not tx:
            _logger.error("Transaction not found for reference: %s", reference)
            return super()._get_specific_rendering_values(processing_values)
        
        amount = float(tx.amount)
        currency = tx.currency_id
        
        _logger.info("Rendering eSewa form for transaction %s (%.2f %s)", 
                    reference, amount, currency.name)

        # Generate signature as per eSewa documentation
        message = (
            f"total_amount={amount:.2f},"
            f"transaction_uuid={reference},"
            f"product_code={self.esewa_merchant_code}"
        )
        
        try:
            signature = base64.b64encode(
                hmac.new(
                    self.esewa_secret_key.encode('utf-8'),
                    message.encode('utf-8'),
                    hashlib.sha256
                ).digest()
            ).decode('utf-8')
            _logger.debug("Generated eSewa signature: %s", signature)
        except Exception as e:
            _logger.error("Failed to generate eSewa signature: %s", e)
            signature = ""

        # Build callback URLs
        base_url = request.httprequest.host_url.rstrip('/')
        success_url = f"{base_url}/payment/esewa/success"
        failure_url = f"{base_url}/payment/esewa/failure"

        # Create form data - EXACT format expected by Odoo
        form_data = {
            'amount': f"{amount:.2f}",
            'tax_amount': "0",
            'total_amount': f"{amount:.2f}",
            'transaction_uuid': reference,
            'product_code': self.esewa_merchant_code,
            'product_service_charge': "0",
            'product_delivery_charge': "0",
            'signed_field_names': 'total_amount,transaction_uuid,product_code',
            'signature': signature,
            'success_url': success_url,
            'failure_url': failure_url,
        }

        # Build HTML form with auto-submit
        inputs_html = ''.join([
            f'<input type="hidden" name="{key}" value="{value}">'
            for key, value in form_data.items()
        ])
        
        html_form = f'''
        <form id="esewa_payment_form" method="POST" action="{self.esewa_api_url}">
            {inputs_html}
        </form>
        <script type="text/javascript">
            document.getElementById('esewa_payment_form').submit();
        </script>
        '''

        # Return the EXACT structure Odoo's payment.js expects
        return {
            'type': 'form',  # MUST be 'form' for form-based redirects
            'html': html_form,
            'form_data': form_data,
            'action_url': self.esewa_api_url,
            'method': 'POST',
        }

    # Optional: Add a test connection method
    def action_test_esewa_connection(self):
        """Test eSewa API connection"""
        self.ensure_one()
        
        if self.code != 'esewa':
            return {
                'type': 'ir.actions.client',
                'tag': 'display_notification',
                'params': {
                    'title': 'Error',
                    'message': 'This action is only for eSewa provider',
                    'type': 'danger',
                    'sticky': False,
                }
            }
        
        # Implement test logic here
        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': 'Test Connection',
                'message': 'eSewa connection test initiated',
                'type': 'info',
                'sticky': False,
            }
        }