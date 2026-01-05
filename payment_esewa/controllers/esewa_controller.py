# -*- coding: utf-8 -*-

from odoo import http
from odoo.http import request
import logging

_logger = logging.getLogger(__name__)


class EsewaController(http.Controller):

    def _get_transaction(self, **post):
        """Find transaction by reference from eSewa params"""
        reference = (
            post.get('transaction_uuid') or 
            post.get('oid') or 
            post.get('refId') or 
            post.get('txnId')
        )
        if not reference:
            _logger.warning("eSewa callback without reference: %s", post)
            return request.env['payment.transaction']

        return request.env['payment.transaction'].sudo().search(
            [('reference', '=', reference)], limit=1
        )

    @http.route('/payment/esewa/success', type='http', auth='public', csrf=False, save_session=False)
    def esewa_success(self, **post):
        _logger.info("eSewa SUCCESS callback received: %s", post)

        tx = self._get_transaction(**post)
        if not tx:
            _logger.warning("eSewa success callback: transaction not found")
            return request.redirect('/payment/status')

        tx._set_done()
        return request.redirect('/payment/status')

    @http.route('/payment/esewa/failure', type='http', auth='public', csrf=False, save_session=False)
    def esewa_failure(self, **post):
        _logger.info("eSewa FAILURE callback received: %s", post)

        tx = self._get_transaction(**post)
        if tx:
            tx._set_canceled()

        return request.redirect('/payment/status')

    @http.route('/payment/esewa/status', type='http', auth='public', csrf=False)
    def esewa_status(self, **post):
        """Optional status check endpoint"""
        _logger.info("eSewa STATUS callback: %s", post)
        
        tx = self._get_transaction(**post)
        if tx:
            status = post.get('status')
            if status == 'COMPLETE':
                tx._set_done()
            elif status == 'FAILED':
                tx._set_canceled()
        
        return 'OK'