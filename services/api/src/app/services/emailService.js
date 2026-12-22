import sgMail from "@sendgrid/mail";
import {
  accountApprovedTemplate,
  accountApprovedSubject,
  accountRejectedTemplate,
  accountRejectedSubject,
} from "../mails/templates/accountReview.js";
import {
  passwordResetTemplate,
  passwordResetSubject,
} from "../mails/templates/passwordReset.js";
import {
  communityInvitationTemplate,
  communityInvitationSubject,
} from "../mails/templates/communityInvitation.js";
import {
  contactRequestTemplate,
  contactRequestSubject,
} from "../mails/templates/contactRequest.js";
import {
  communityJoinRequestTemplate,
  communityJoinRequestSubject,
} from "../mails/templates/communityJoinRequest.js";
import {
  contactAcceptedTemplate,
  contactAcceptedSubject,
} from "../mails/templates/contactAccepted.js";
import {
  communityRequestAcceptedTemplate,
  communityRequestAcceptedSubject,
} from "../mails/templates/communityRequestAccepted.js";
import {
  moderationNotificationTemplate,
  moderationNotificationSubject,
} from "../mails/templates/moderationNotification.js";
import {
  warningNotificationTemplate,
  warningNotificationSubject,
} from "../mails/templates/warningNotification.js";
import {
  accountBlockedTemplate,
  accountBlockedSubject,
} from "../mails/templates/accountBlocked.js";
import {
  accountDeletedTemplate,
  accountDeletedSubject,
} from "../mails/templates/accountDeleted.js";
import {
  bulkInvitationTemplate,
  bulkInvitationSubject,
} from "../mails/templates/bulkInvitation.js";

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable is required");
}

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

class EmailService {
  async sendPasswordReset(email, token) {
    if (!email || !token) {
      throw new Error("Email and token are required");
    }

    const resetUrl = this._buildResetUrl(token);
    const msg = this._buildEmailMessage(
      email,
      passwordResetSubject,
      passwordResetTemplate(resetUrl),
    );

    await this._sendEmail(msg, "password reset");
  }

  async sendCommunityInvitation(
    email,
    token,
    communityName,
    inviterName,
    communityAvatar = null,
    membersCount = 1,
  ) {
    if (!email || !token || !communityName || !inviterName) {
      throw new Error(
        "Email, token, communityName and inviterName are required",
      );
    }

    const invitationUrl = this._buildInvitationUrl(token);
    const rejectUrl = this._buildRejectUrl(token);
    const subject = communityInvitationSubject(communityName);
    const htmlContent = communityInvitationTemplate(
      inviterName,
      communityName,
      invitationUrl,
      rejectUrl,
      communityAvatar,
      membersCount,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "community invitation");
  }

  async sendContactRequest(
    email,
    senderName,
    senderRole,
    message = null,
    senderAvatar = null,
    senderBanner = null,
  ) {
    if (!email || !senderName || !senderRole) {
      throw new Error("Email, senderName and senderRole are required");
    }

    const subject = contactRequestSubject(senderName);
    const htmlContent = contactRequestTemplate(
      senderName,
      senderRole,
      message,
      senderAvatar,
      senderBanner,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "contact request");
  }

  async sendCommunityJoinRequest(
    email,
    userName,
    userRole,
    communityName,
    message = null,
    userAvatar = null,
    userBanner = null,
  ) {
    if (!email || !userName || !userRole || !communityName) {
      throw new Error(
        "Email, userName, userRole and communityName are required",
      );
    }

    const subject = communityJoinRequestSubject(userName, communityName);
    const htmlContent = communityJoinRequestTemplate(
      userName,
      userRole,
      communityName,
      userAvatar,
      userBanner,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "community join request");
  }

  async sendBulkInvitation(
    email,
    userName,
    communityName,
    communityId,
    inviterName,
    token,
    permanentToken,
    temporaryPassword,
  ) {
    if (
      !email ||
      !userName ||
      !communityName ||
      !inviterName ||
      !token ||
      !permanentToken ||
      !temporaryPassword
    ) {
      throw new Error(
        "Email, userName, communityName, inviterName, token, permanentToken and temporaryPassword are required",
      );
    }

    const verificationUrl = this._buildVerificationUrl(
      token,
      permanentToken,
      communityId,
    );
    const subject = bulkInvitationSubject(communityName);
    const htmlContent = bulkInvitationTemplate(
      userName,
      communityName,
      inviterName,
      verificationUrl,
      email,
      temporaryPassword,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "bulk invitation");
  }

  async sendWelcomeAndVerification(
    email,
    userName,
    userRole,
    token,
    permanentToken,
  ) {
    if (!email || !userName || !userRole || !token || !permanentToken) {
      throw new Error(
        "Email, userName, userRole, token and permanentToken are required",
      );
    }

    const verificationUrl = this._buildVerificationUrl(token, permanentToken);
    const { welcomeAndVerificationSubject, welcomeAndVerificationTemplate } =
      await import("../mails/templates/welcomeAndVerification.js");
    const subject = welcomeAndVerificationSubject(userName);
    const htmlContent = welcomeAndVerificationTemplate(verificationUrl);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "welcome and verification");
  }

  async sendEmailVerification(email, token, permanentToken) {
    if (!email || !token || !permanentToken) {
      throw new Error("Email, token and permanentToken are required");
    }

    const verificationUrl = this._buildVerificationUrl(token, permanentToken);
    const { emailVerificationTemplate, emailVerificationSubject } =
      await import("../mails/templates/emailVerification.js");
    const subject = emailVerificationSubject;
    const htmlContent = emailVerificationTemplate(verificationUrl);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "email verification");
  }

  async sendContactAccepted(
    email,
    accepterName,
    accepterRole,
    accepterAvatar = null,
    accepterBanner = null,
  ) {
    if (!email || !accepterName || !accepterRole) {
      throw new Error("Email, accepterName and accepterRole are required");
    }

    const subject = contactAcceptedSubject(accepterName);
    const htmlContent = contactAcceptedTemplate(
      accepterName,
      accepterRole,
      accepterAvatar,
      accepterBanner,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "contact accepted");
  }

  async sendCommunityRequestAccepted(
    email,
    communityName,
    adminName,
    membersCount,
  ) {
    if (!email || !communityName || !adminName) {
      throw new Error("Email, communityName and adminName are required");
    }

    const subject = communityRequestAcceptedSubject(communityName);
    const htmlContent = communityRequestAcceptedTemplate(
      communityName,
      adminName,
      membersCount,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "community request accepted");
  }

  async sendModerationNotification({ email, firstName, message }) {
    if (!email || !firstName || !message) {
      throw new Error("Email, firstName and message are required");
    }

    const subject = moderationNotificationSubject;
    const htmlContent = moderationNotificationTemplate(firstName, message);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "moderation notification");
  }

  async sendWarningNotification(email, warningData) {
    const { userName, warningType, warningContent, imageUrl, adminName } =
      warningData;

    if (!email || !userName || !warningType || !warningContent) {
      throw new Error(
        "Email, userName, warningType and warningContent are required",
      );
    }

    const subject = warningNotificationSubject(warningType);
    const htmlContent = warningNotificationTemplate(
      userName,
      warningType,
      warningContent,
      imageUrl,
      adminName,
    );
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "warning notification");
  }

  async sendAccountBlocked(email, userName, reason, adminName) {
    if (!email || !userName || !reason || !adminName) {
      throw new Error("Email, userName, reason and adminName are required");
    }

    const subject = accountBlockedSubject;
    const htmlContent = accountBlockedTemplate(userName, reason, adminName);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "account blocked");
  }

  async sendAccountApproved(email, userName) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const htmlContent = accountApprovedTemplate(userName, baseUrl);
    const msg = this._buildEmailMessage(email, accountApprovedSubject, htmlContent);
    await this._sendEmail(msg, "account approved");
  }

  async sendAccountRejected(email, userName, reason) {
    const htmlContent = accountRejectedTemplate(userName, reason);
    const msg = this._buildEmailMessage(email, accountRejectedSubject, htmlContent);
    await this._sendEmail(msg, "account rejected");
  }

  async sendAccountDeleted(email, userName, reason, adminName) {
    if (!email || !userName || !reason || !adminName) {
      throw new Error("Email, userName, reason and adminName are required");
    }

    const subject = accountDeletedSubject;
    const htmlContent = accountDeletedTemplate(userName, reason, adminName);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "account deleted");
  }

  async sendEmailChangeVerification(email, userName, token) {
    if (!email || !userName || !token) {
      throw new Error("Email, userName and token are required");
    }

    const verificationUrl = this._buildEmailChangeUrl(token);
    const { welcomeAndVerificationSubject, welcomeAndVerificationTemplate } =
      await import("../mails/templates/welcomeAndVerification.js");
    const subject = `Verificar cambio de email - ${userName}`;
    const htmlContent = welcomeAndVerificationTemplate(verificationUrl);
    const msg = this._buildEmailMessage(email, subject, htmlContent);

    await this._sendEmail(msg, "email change verification");
  }

  // Métodos helper privados
  _buildVerificationUrl(token, permanentToken, communityId = null) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    let url = `${baseUrl}/verificar-email?token=${token}&permanentToken=${permanentToken}`;
    if (communityId) {
      url += `&communityId=${communityId}`;
    }
    return url;
  }

  _buildResetUrl(token) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return `${baseUrl}/nueva-contrasena?token=${token}`;
  }

  _buildInvitationUrl(token) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return `${baseUrl}/comunidades/invitacion/${token}`;
  }

  _buildRejectUrl(token) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return `${baseUrl}/comunidades/invitacion/${token}/rechazar`;
  }

  _buildEmailChangeUrl(token) {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    // Usar la misma ruta que el registro pero sin permanentToken
    // El frontend detectará que no hay permanentToken y llamará al endpoint correcto
    return `${baseUrl}/verificar-email?token=${token}`;
  }

  _buildEmailMessage(to, subject, html) {
    return {
      to,
      from: process.env.FROM_EMAIL || "noreply@localhost",
      subject,
      html,
    };
  }

  async _sendEmail(msg, type) {
    try {
      await sgMail.send(msg);
    } catch (error) {
      throw new Error(`Failed to send ${type} email: ${error.message}`);
    }
  }
}

export default new EmailService();
