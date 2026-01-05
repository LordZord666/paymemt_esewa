{
    'name': 'eSewa Payment Integration',
    'version': '1.0',
    'category': 'Accounting/Payment Providers',
    'summary': 'Integrate eSewa payment gateway with Odoo 19',
    'description': """
        eSewa Payment Gateway Integration for Odoo 19
        ==============================================
        This module integrates eSewa payment gateway with Odoo.
        Supports both test and live environments.
        
        Test Credentials:
        - Merchant Code: EPAYTEST
        - Secret Key: 8gBm/:&EnhH.1/g(
        - Test OTP: 123456
    """,
    'author': 'Ashutosh',
    'website': 'https://www.yourcompany.com',
    'depends': ['payment', 'account_payment'],
    'data': [
        'views/payment_provider_views.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            # 'payment_esewa/static/src/js/esewa_direct.js',
            # 'payment_esewa/static/src/js/esewa_redirect_fix.js',
            # 'payment_esewa/static/src/js/esewa_emergency.js',
                    # Odoo's payment dependencies (MUST come first)
        # 'web/static/src/js/core/core.js',
        # 'web/static/lib/jquery/jquery.js',
        # 'payment/static/src/js/payment_form_mixin.js',
        # 'payment/static/src/js/payment_form.js',
        
        # Our eSewa modules (load in correct order)
        'payment_esewa/static/src/js/esewa_loader.js',  # First
        'payment_esewa/static/src/js/esewa.js',         # Second
        ],
    },
    'license': 'LGPL-3',
    'installable': True,
    'application': True,
    'auto_install': False,
}