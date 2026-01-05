# -*- coding: utf-8 -*-

from odoo import models, api, fields
import logging

_logger = logging.getLogger(__name__)


class PaymentTransaction(models.Model):
    _inherit = 'payment.transaction'

    # Optional: Add eSewa-specific fields
    esewa_transaction_id = fields.Char(
        string='eSewa Transaction ID',
        readonly=True,
        help='Transaction ID returned by eSewa'
    )
    
    esewa_response = fields.Text(
        string='eSewa Response',
        readonly=True,
        help='Raw response from eSewa API'
    )

    # Override the rendering method to work with eSewa
    def _get_specific_rendering_values(self, processing_values):
        """Get rendering values - delegate to provider for eSewa"""
        self.ensure_one()
        
        if self.provider_code != 'esewa':
            return super()._get_specific_rendering_values(processing_values)
        
        # For eSewa, let the provider handle it
        return self.provider_id._get_specific_rendering_values(processing_values)

    # Process eSewa notifications
    def _process_notification_data(self, notification_data):
        """Process eSewa callback notifications"""
        super()._process_notification_data(notification_data)
        
        if self.provider_code != 'esewa':
            return
            
        _logger.info("Processing eSewa notification for transaction %s: %s", 
                    self.reference, notification_data)
        
        # Store eSewa response
        self.write({
            'esewa_response': str(notification_data),
            'esewa_transaction_id': notification_data.get('transaction_uuid') or 
                                   notification_data.get('refId') or 
                                   notification_data.get('txnId')
        })
        
        # Determine status from eSewa response
        status = notification_data.get('status', '').upper()
        message = notification_data.get('message', '')
        
        if status in ['COMPLETE', 'SUCCESS', 'APPROVED'] or 'success' in message.lower():
            self._set_done()
            _logger.info("eSewa transaction %s completed successfully", self.reference)
        elif status in ['FAILED', 'CANCELLED', 'REJECTED'] or 'fail' in message.lower():
            self._set_canceled()
            _logger.info("eSewa transaction %s failed or was cancelled", self.reference)
        else:
            _logger.warning("Unknown eSewa status for transaction %s: %s", 
                          self.reference, notification_data)
            # If uncertain, mark as pending for manual review
            self._set_pending()

    # Optional: Method to check eSewa transaction status
    def action_check_esewa_status(self):
        """Manually check eSewa transaction status"""
        self.ensure_one()
        
        if self.provider_code != 'esewa':
            return {
                'type': 'ir.actions.client',
                'tag': 'display_notification',
                'params': {
                    'title': 'Error',
                    'message': 'This action is only for eSewa transactions',
                    'type': 'danger',
                }
            }
        
        # Implement status check logic here
        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': 'Status Check',
                'message': f'Checking status for transaction {self.reference}',
                'type': 'info',
            }
        }