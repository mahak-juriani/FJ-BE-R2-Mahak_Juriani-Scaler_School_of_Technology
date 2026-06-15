const sgMail = require('@sendgrid/mail')

sgMail.setApiKey(process.env.SENDGRID_API_KEY)

const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@finance-tracker.com'

// Generic send email function
async function send(to, subject, text, html) {
  try {
    const response = await sgMail.send({
      to,
      from: fromEmail,
      subject,
      text,
      html
    })
    console.log('EMAIL SENT:', response[0].statusCode)
    return true
  } catch (err) {
    console.error('EMAIL ERROR:', err.response?.body || err.message)
    return false
  }
}

// Send budget exceeded email
async function sendBudgetExceededEmail({
  userEmail,
  userName,
  budgetName,
  spent,
  limit,
  overBy,
  percentage
}) {
  const subject = `⚠️ Budget Alert: ${budgetName} Exceeded`

  const textContent = `
Hello ${userName},

Your "${budgetName}" budget has been exceeded this month.

Budget Details:
- Budget Name: ${budgetName}
- Spent: ₹${spent.toLocaleString('en-IN')}
- Limit: ₹${limit.toLocaleString('en-IN')}
- Over by: ₹${overBy.toLocaleString('en-IN')} (${percentage.toFixed(1)}%)

Please review your transactions and consider adjusting your budget limits if needed.

You will receive this notification again in 30 days if the budget remains exceeded.

Best regards,
Finance Tracker Team
  `.trim()

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
    }
    .container {
      background: #f5f5f5;
      padding: 20px;
      border-radius: 8px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 8px 8px 0 0;
      text-align: center;
      margin: -20px -20px 20px -20px;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
    }
    .alert-box {
      background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
      border-left: 4px solid #dc2626;
      padding: 20px;
      border-radius: 6px;
      margin: 20px 0;
    }
    .alert-box h2 {
      color: #dc2626;
      margin-top: 0;
      font-size: 18px;
    }
    .details {
      background: white;
      padding: 20px;
      border-radius: 6px;
      margin: 20px 0;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #eee;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #555;
    }
    .detail-value {
      color: #333;
    }
    .over-amount {
      color: #dc2626;
      font-weight: 700;
    }
    .footer {
      background: #f5f5f5;
      padding: 20px;
      border-radius: 0 0 8px 8px;
      text-align: center;
      font-size: 12px;
      color: #666;
      margin: 20px -20px -20px -20px;
    }
    .cta-button {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 24px;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 600;
      margin: 20px 0;
    }
    .tip-box {
      background: #f0f9ff;
      border-left: 4px solid #0284c7;
      padding: 15px;
      border-radius: 4px;
      margin: 20px 0;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Budget Alert</h1>
      <p style="margin: 10px 0 0 0; font-size: 16px;">Your budget has been exceeded</p>
    </div>

    <div class="alert-box">
      <h2>${budgetName} Budget Exceeded</h2>
      <p style="margin: 0;">You have spent more than your budget limit this month. Review your spending and consider adjusting your budget.</p>
    </div>

    <div class="details">
      <div class="detail-row">
        <span class="detail-label">Budget Name:</span>
        <span class="detail-value">${budgetName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Amount Spent:</span>
        <span class="detail-value">₹${spent.toLocaleString('en-IN')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Budget Limit:</span>
        <span class="detail-value">₹${limit.toLocaleString('en-IN')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Over By:</span>
        <span class="detail-value over-amount">₹${overBy.toLocaleString('en-IN')} (${percentage.toFixed(1)}%)</span>
      </div>
    </div>

    <div class="tip-box">
      <strong>💡 Tip:</strong> You can view and adjust your budgets anytime in the Finance Tracker app. Consider reviewing your transactions in the "${budgetName}" category to identify areas where you can cut back spending.
    </div>

    <div style="text-align: center;">
      <a href="${process.env.APP_URL || 'https://finance-tracker-mahak.onrender.com'}/dashboard.html" class="cta-button">
        Review in Finance Tracker
      </a>
    </div>

    <p style="color: #666; font-size: 14px; margin-top: 30px;">
      <strong>Note:</strong> You will receive this notification again in 30 days if the budget remains exceeded. If you don't want to receive these alerts, you can disable budget notifications in your account settings.
    </p>

    <div class="footer">
      <p style="margin: 0;">Finance Tracker • Personal Finance Management</p>
      <p style="margin: 5px 0 0 0;">This is an automated email. Please do not reply directly to this message.</p>
    </div>
  </div>
</body>
</html>
  `.trim()

  return send(userEmail, subject, textContent, htmlContent)
}

module.exports = {
  send,
  sendBudgetExceededEmail
}
