const sgMail = require("@sendgrid/mail");

class Mailer {
    #emailSender = process.env.FROM_EMAIL; // Mail verificado en SendGrid (definir FROM_EMAIL en .env)

    constructor() {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    }

    /**
     * Messages unread
     * 
     * @param {string} to - Email recipient
    */
    // messagesUnread = async (to) => {
    //     const message = {
    //         to,
    //         from: {
    //             email: this.#emailSender,
    //             name: 'hive'
    //         },
    //         subject: `Correo ejemplo - hive`,
    //         html: messagesUnreadHtml(),
    //     };

    //     try {
    //         await sgMail.send(message);
    //     } catch (error) {
    //         throw new Error(
    //             'Error sending unread messages email',
    //             error.message,
    //         );
    //     }
    // }
}

module.exports = Mailer;