import sgMail from '@sendgrid/mail';

class Mailer {
    #emailSender = 'info@grupodelsud.com'; // Mail verificado en Sendgrid (agregar posteriormente el que corresponde)

    constructor() {
        if (!process.env.SENDGRID_API_KEY) {
            throw new Error('SENDGRID_API_KEY environment variable is required');
        }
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
    //             name: 'APIA'
    //         },
    //         subject: `Correo ejemplo - APIA`,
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

export default Mailer;