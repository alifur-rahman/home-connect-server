export const getBookingNotificationTemplate = (
    bookingDetails: {
        tenantName: string;
        propertyName: string;
        startDate: string;
        endDate: string;
        totalAmount: number;
        currency: string;
    }
) => `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: #f8f9fa; padding: 15px; text-align: center; border-bottom: 1px solid #e0e0e0; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .details-box { background-color: #f9f9f9; padding: 15px; border-radius: 6px; margin: 15px 0; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
        .highlight { color: #007bff; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>New Booking Request! 📅</h2>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p>Great news! You have received a new booking request for your property <span class="highlight">${bookingDetails.propertyName}</span>.</p>
            
            <div class="details-box">
                <p><strong>Tenant:</strong> ${bookingDetails.tenantName}</p>
                <p><strong>Check-in:</strong> ${bookingDetails.startDate}</p>
                <p><strong>Check-out:</strong> ${bookingDetails.endDate}</p>
                <p><strong>Total Amount:</strong> ${bookingDetails.currency} ${bookingDetails.totalAmount.toLocaleString()}</p>
            </div>
            
            <p>Please log in to your dashboard to review and manage this booking.</p>
        </div>
        <div class="footer">
            <p>HomeConnect - Connecting You to Your Perfect Home</p>
        </div>
    </div>
</body>
</html>
`;

export const getInquiryNotificationTemplate = (
    inquiryDetails: {
        buyerName: string;
        propertyName: string;
        offeredPrice?: number;
        message: string;
        currency?: string;
        type?: 'general' | 'offer';
    }
) => {
    const isOffer = inquiryDetails.type === 'offer' || (inquiryDetails.offeredPrice && inquiryDetails.offeredPrice > 0);
    const title = isOffer ? 'New Offer Received! 💰' : 'New Inquiry Received! 📩';
    const headerBg = isOffer ? '#e3f2fd' : '#f3e5f5';
    const headerBorder = isOffer ? '#bbdefb' : '#e1bee7';

    return `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: ${headerBg}; padding: 15px; text-align: center; border-bottom: 1px solid ${headerBorder}; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .quote { font-style: italic; color: #555; border-left: 3px solid #ccc; padding-left: 10px; margin: 10px 0; }
        .amount { font-size: 18px; color: #2e7d32; font-weight: bold; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>${title}</h2>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p><strong>${inquiryDetails.buyerName}</strong> has sent an inquiry regarding your property <strong>${inquiryDetails.propertyName}</strong>.</p>
            
            ${isOffer ? `<p>Offer Amount: <span class="amount">${inquiryDetails.currency || '$'} ${inquiryDetails.offeredPrice?.toLocaleString()}</span></p>` : ''}
            
            <p><strong>Message:</strong></p>
            <div class="quote">"${inquiryDetails.message}"</div>
            
            <p>Log in to your dashboard to respond to this request.</p>
        </div>
        <div class="footer">
            <p>HomeConnect Real Estate</p>
        </div>
    </div>
</body>
</html>
`;
};

export const getTourNotificationTemplate = (
    tourDetails: {
        tenantName: string;
        propertyName: string;
        preferredDate: string;
        notes?: string;
    }
) => `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: #fff3e0; padding: 15px; text-align: center; border-bottom: 1px solid #ffe0b2; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .details-box { background-color: #fffaf0; padding: 15px; border-radius: 6px; margin: 15px 0; border: 1px solid #fff3e0; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
        .highlight { color: #e65100; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>Visit Requested! 🏠📅</h2>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p><strong>${tourDetails.tenantName}</strong> would like to schedule a visit to your property <span class="highlight">${tourDetails.propertyName}</span>.</p>
            
            <div class="details-box">
                <p><strong>Preferred Date:</strong> ${tourDetails.preferredDate}</p>
                ${tourDetails.notes ? `<p><strong>Tenant's Note:</strong> ${tourDetails.notes}</p>` : ''}
            </div>
            
            <p>Please log in to your dashboard to confirm or reschedule this request.</p>
        </div>
        <div class="footer">
            <p>HomeConnect - Making Property Visits Easy</p>
        </div>
    </div>
</body>
</html>
`;

export const getPaymentReceiptTemplate = (
    paymentDetails: {
        propertyName: string;
        amount: number;
        transactionId: string;
        date: string;
    }
) => `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: #d4edda; padding: 15px; text-align: center; border-bottom: 1px solid #c3e6cb; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .receipt-info { margin: 20px 0; border-top: 1px dashed #ccc; border-bottom: 1px dashed #ccc; padding: 10px 0; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>Payment Successful! ✅</h2>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p>This email confirms your payment for the booking at <strong>${paymentDetails.propertyName}</strong>.</p>
            
            <div class="receipt-info">
                <p><strong>Transaction ID:</strong> ${paymentDetails.transactionId}</p>
                <p><strong>Date:</strong> ${paymentDetails.date}</p>
                <p><strong>Amount Paid:</strong> $${paymentDetails.amount.toLocaleString()}</p>
            </div>
            
            <p>Your booking is now confirmed. Enjoy your stay!</p>
        </div>
        <div class="footer">
            <p>Thank you for choosing HomeConnect.</p>
        </div>
    </div>
</body>
</html>
`;

export const getVerificationUpdateTemplate = (
    status: 'verified' | 'rejected',
    propertyTitle: string
) => {
    const isApproved = status === 'verified';
    const color = isApproved ? '#28a745' : '#dc3545';
    const title = isApproved ? 'Congratulations! Property Verified 🎉' : 'Verification Update ⚠️';
    const message = isApproved
        ? `We are pleased to inform you that your property <strong>${propertyTitle}</strong> has been successfully verified. It now displays the "Verified" badge to attract more tenants.`
        : `We reviewed your documents for <strong>${propertyTitle}</strong> and unfortunately, we could not verify your property at this time. Please check your dashboard for details or resubmit your documents.`;

    return `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: ${isApproved ? '#d4edda' : '#f8d7da'}; padding: 15px; text-align: center; border-bottom: 1px solid ${isApproved ? '#c3e6cb' : '#f5c6cb'}; border-radius: 8px 8px 0 0; color: ${isApproved ? '#155724' : '#721c24'}; }
        .content { padding: 20px; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>${title}</h2>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p>${message}</p>
            <p>Log in to HomeConnect to view your listing.</p>
        </div>
        <div class="footer">
            <p>HomeConnect Trust & Safety Team</p>
        </div>
    </div>
</body>
</html>
  `;
};
export const getTourConfirmationTemplate = (
    tourDetails: {
        tenantName: string;
        propertyName: string;
        date: string;
        landlordName: string;
    }
) => `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: #e8f5e9; padding: 15px; text-align: center; border-bottom: 1px solid #c8e6c9; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .details-box { background-color: #f1f8e9; padding: 15px; border-radius: 6px; margin: 15px 0; border: 1px solid #c8e6c9; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
        .highlight { color: #2e7d32; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>Visit Confirmed! ✅🏠</h2>
        </div>
        <div class="content">
            <p>Hello ${tourDetails.tenantName},</p>
            <p>Great news! Your request to visit <span class="highlight">${tourDetails.propertyName}</span> has been confirmed by the landlord.</p>
            
            <div class="details-box">
                <p><strong>Confirmed Date:</strong> ${tourDetails.date}</p>
                <p><strong>Landlord:</strong> ${tourDetails.landlordName}</p>
            </div>
            
            <p>We hope you have a great visit! If you need to reschedule, please contact the landlord through the dashboard.</p>
        </div>
        <div class="footer">
            <p>HomeConnect - Making Property Visits Easy</p>
        </div>
    </div>
</body>
</html>
`;
export const getOfferDecisionTemplate = (
    offerDetails: {
        buyerName: string;
        propertyName: string;
        status: 'accepted' | 'rejected';
        offeredPrice?: number;
        currency?: string;
        sellerName: string;
    }
) => {
    const isAccepted = offerDetails.status === 'accepted';
    const color = isAccepted ? '#2e7d32' : '#d32f2f';
    const bgColor = isAccepted ? '#e8f5e9' : '#ffebee';
    const borderColor = isAccepted ? '#c8e6c9' : '#ffcdd2';
    const title = isAccepted ? 'Offer Accepted! 🎉' : 'Offer Update';
    const message = isAccepted
        ? `Congratulations! Your offer of <strong>${offerDetails.currency || '$'} ${offerDetails.offeredPrice?.toLocaleString()}</strong> for <strong>${offerDetails.propertyName}</strong> has been accepted by the seller.`
        : `We regret to inform you that your offer for <strong>${offerDetails.propertyName}</strong> was not accepted by the seller at this time.`;

    return `
<!DOCTYPE html>
<html>
<head>
    <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; }
        .header { background-color: ${bgColor}; padding: 15px; text-align: center; border-bottom: 1px solid ${borderColor}; border-radius: 8px 8px 0 0; color: ${color}; }
        .content { padding: 20px; }
        .footer { margin-top: 20px; font-size: 12px; color: #666; text-align: center; }
        .highlight { color: ${color}; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>${title}</h2>
        </div>
        <div class="content">
            <p>Hello ${offerDetails.buyerName},</p>
            <p>${message}</p>
            
            <p>Seller: <strong>${offerDetails.sellerName}</strong></p>
            
            <p>Log in to your dashboard to view the next steps and contact the seller.</p>
        </div>
        <div class="footer">
            <p>HomeConnect - Real Estate Reimagined</p>
        </div>
    </div>
</body>
</html>
    `;
};
